const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const storage = require('../server/storage');

class OnboardingService {
    constructor(client) {
        this.client = client;
        this.onboardingSteps = [
            {
                id: 'welcome',
                title: 'Welcome to Vexium',
                description: 'Start your journey in the Vexium ecosystem',
                badge: 'newcomer',
                action: 'start',
                nextStep: 'profile_setup'
            },
            {
                id: 'profile_setup',
                title: 'Create Your Profile',
                description: 'Set up your user profile and customize your identity',
                badge: 'profile_creator',
                action: 'profile',
                nextStep: 'first_daily'
            },
            {
                id: 'first_daily',
                title: 'Claim Your First Daily',
                description: 'Learn about daily rewards and claim your first tokens',
                badge: 'daily_claimer',
                action: 'daily',
                nextStep: 'first_work'
            },
            {
                id: 'first_work',
                title: 'Complete Your First Job',
                description: 'Earn tokens by working in the Vexium economy',
                badge: 'first_worker',
                action: 'work',
                nextStep: 'banking_intro'
            },
            {
                id: 'banking_intro',
                title: 'Open Bank Account',
                description: 'Set up your banking profile for advanced features',
                badge: 'banker',
                action: 'acc',
                nextStep: 'first_deposit'
            },
            {
                id: 'first_deposit',
                title: 'Make Your First Deposit',
                description: 'Deposit tokens into your bank account to earn interest',
                badge: 'saver',
                action: 'deposit',
                nextStep: 'wallet_linking'
            },
            {
                id: 'wallet_linking',
                title: 'Link Your Wallet',
                description: 'Connect your Phantom wallet for blockchain features',
                badge: 'blockchain_user',
                action: 'linkwallet',
                nextStep: 'marketplace_visit'
            },
            {
                id: 'marketplace_visit',
                title: 'Explore Marketplace',
                description: 'Discover items and opportunities in the marketplace',
                badge: 'explorer',
                action: 'marketplace',
                nextStep: 'onboarding_complete'
            },
            {
                id: 'onboarding_complete',
                title: 'Onboarding Complete',
                description: 'You\'ve mastered the basics! Enjoy your Vexium journey',
                badge: 'graduate',
                action: 'complete',
                nextStep: null
            }
        ];

        this.badges = {
            newcomer: {
                name: 'Newcomer',
                emoji: '🌟',
                description: 'Welcome to the Vexium ecosystem!',
                color: '#3498db',
                rarity: 'common'
            },
            profile_creator: {
                name: 'Profile Creator',
                emoji: '👤',
                description: 'Created your first profile',
                color: '#9b59b6',
                rarity: 'common'
            },
            daily_claimer: {
                name: 'Daily Claimer',
                emoji: '📅',
                description: 'Claimed your first daily reward',
                color: '#e67e22',
                rarity: 'common'
            },
            first_worker: {
                name: 'First Worker',
                emoji: '💼',
                description: 'Completed your first job',
                color: '#27ae60',
                rarity: 'common'
            },
            banker: {
                name: 'Banker',
                emoji: '🏦',
                description: 'Opened your bank account',
                color: '#2980b9',
                rarity: 'uncommon'
            },
            saver: {
                name: 'Saver',
                emoji: '💰',
                description: 'Made your first deposit',
                color: '#f39c12',
                rarity: 'uncommon'
            },
            blockchain_user: {
                name: 'Blockchain User',
                emoji: '🔗',
                description: 'Connected your wallet to blockchain',
                color: '#8e44ad',
                rarity: 'rare'
            },
            explorer: {
                name: 'Explorer',
                emoji: '🗺️',
                description: 'Explored the marketplace',
                color: '#16a085',
                rarity: 'uncommon'
            },
            graduate: {
                name: 'Graduate',
                emoji: '🎓',
                description: 'Completed the onboarding journey',
                color: '#d35400',
                rarity: 'epic'
            },
            // Additional achievement badges
            high_roller: {
                name: 'High Roller',
                emoji: '🎲',
                description: 'Won big in risk activities',
                color: '#c0392b',
                rarity: 'rare'
            },
            investor: {
                name: 'Investor',
                emoji: '📈',
                description: 'Made your first investment',
                color: '#27ae60',
                rarity: 'uncommon'
            },
            nft_creator: {
                name: 'NFT Creator',
                emoji: '🎨',
                description: 'Created your first NFT',
                color: '#e74c3c',
                rarity: 'rare'
            },
            community_member: {
                name: 'Community Member',
                emoji: '🤝',
                description: 'Active community participation',
                color: '#3498db',
                rarity: 'common'
            },
            streak_master: {
                name: 'Streak Master',
                emoji: '🔥',
                description: 'Maintained a 7-day daily streak',
                color: '#e67e22',
                rarity: 'rare'
            }
        };
    }

    async startOnboarding(userId) {
        try {
            const user = await storage.getUserByDiscordId(userId);
            if (!user) {
                throw new Error('User not found');
            }

            // Check if user has already completed onboarding
            const onboardingData = await storage.getOnboardingProgress(userId);
            if (onboardingData && onboardingData.completed) {
                return { alreadyCompleted: true };
            }

            // Create or update onboarding progress
            await storage.createOrUpdateOnboardingProgress(userId, {
                currentStep: 'welcome',
                stepsCompleted: [],
                badgesEarned: [],
                startedAt: new Date(),
                completed: false
            });

            return { success: true, currentStep: 'welcome' };
        } catch (error) {
            console.error('Error starting onboarding:', error);
            throw error;
        }
    }

    async getOnboardingProgress(userId) {
        try {
            const progress = await storage.getOnboardingProgress(userId);
            if (!progress) {
                return null;
            }

            const currentStepData = this.onboardingSteps.find(step => step.id === progress.currentStep);
            return {
                ...progress,
                currentStepData,
                totalSteps: this.onboardingSteps.length,
                completedSteps: progress.stepsCompleted.length
            };
        } catch (error) {
            console.error('Error getting onboarding progress:', error);
            return null;
        }
    }

    async completeStep(userId, stepId) {
        try {
            const progress = await storage.getOnboardingProgress(userId);
            if (!progress) {
                throw new Error('No onboarding progress found');
            }

            const step = this.onboardingSteps.find(s => s.id === stepId);
            if (!step) {
                throw new Error('Invalid step ID');
            }

            // Check if step is already completed
            if (progress.stepsCompleted.includes(stepId)) {
                return { alreadyCompleted: true };
            }

            // Update progress
            const updatedStepsCompleted = [...progress.stepsCompleted, stepId];
            const updatedBadgesEarned = [...progress.badgesEarned];

            // Award badge if not already earned
            if (!updatedBadgesEarned.includes(step.badge)) {
                updatedBadgesEarned.push(step.badge);
                await this.awardBadge(userId, step.badge);
            }

            // Determine next step
            const nextStep = step.nextStep;
            const isComplete = nextStep === null;

            await storage.createOrUpdateOnboardingProgress(userId, {
                ...progress,
                currentStep: nextStep || 'onboarding_complete',
                stepsCompleted: updatedStepsCompleted,
                badgesEarned: updatedBadgesEarned,
                completed: isComplete,
                completedAt: isComplete ? new Date() : null
            });

            return {
                success: true,
                stepCompleted: stepId,
                badgeEarned: step.badge,
                nextStep: nextStep,
                isComplete: isComplete
            };
        } catch (error) {
            console.error('Error completing step:', error);
            throw error;
        }
    }

    async awardBadge(userId, badgeId) {
        try {
            const badge = this.badges[badgeId];
            if (!badge) {
                throw new Error('Invalid badge ID');
            }

            await storage.awardUserBadge(userId, badgeId);
            return { success: true, badge };
        } catch (error) {
            console.error('Error awarding badge:', error);
            throw error;
        }
    }

    async checkAndAwardAchievementBadges(userId, activity) {
        try {
            const user = await storage.getUserByDiscordId(userId);
            if (!user) return;

            const userBadges = await storage.getUserBadges(userId);
            const earnedBadgeIds = userBadges.map(b => b.badgeId);

            switch (activity) {
                case 'daily_streak_7':
                    if (!earnedBadgeIds.includes('streak_master')) {
                        await this.awardBadge(userId, 'streak_master');
                        return { newBadge: 'streak_master' };
                    }
                    break;

                case 'first_investment':
                    if (!earnedBadgeIds.includes('investor')) {
                        await this.awardBadge(userId, 'investor');
                        return { newBadge: 'investor' };
                    }
                    break;

                case 'first_nft_creation':
                    if (!earnedBadgeIds.includes('nft_creator')) {
                        await this.awardBadge(userId, 'nft_creator');
                        return { newBadge: 'nft_creator' };
                    }
                    break;

                case 'risk_activity_win':
                    if (!earnedBadgeIds.includes('high_roller')) {
                        await this.awardBadge(userId, 'high_roller');
                        return { newBadge: 'high_roller' };
                    }
                    break;

                case 'community_interaction':
                    if (!earnedBadgeIds.includes('community_member')) {
                        await this.awardBadge(userId, 'community_member');
                        return { newBadge: 'community_member' };
                    }
                    break;
            }

            return null;
        } catch (error) {
            console.error('Error checking achievement badges:', error);
            return null;
        }
    }

    createOnboardingEmbed(stepData, progress) {
        const completedSteps = progress ? progress.stepsCompleted.length : 0;
        const totalSteps = this.onboardingSteps.length;
        const progressPercentage = Math.round((completedSteps / totalSteps) * 100);

        const embed = new EmbedBuilder()
            .setTitle(`🎯 ${stepData.title}`)
            .setDescription(`${stepData.description}\n\n**Progress:** ${completedSteps}/${totalSteps} steps (${progressPercentage}%)`)
            .setColor(stepData.badge ? this.badges[stepData.badge].color : '#3498db')
            .setTimestamp();

        if (stepData.badge) {
            const badge = this.badges[stepData.badge];
            embed.addFields({
                name: `${badge.emoji} Badge Reward`,
                value: `**${badge.name}** - ${badge.description}`,
                inline: false
            });
        }

        return embed;
    }

    createOnboardingButtons(stepData) {
        const buttons = new ActionRowBuilder();

        if (stepData.action && stepData.action !== 'complete') {
            buttons.addComponents(
                new ButtonBuilder()
                    .setCustomId(`onboarding_action_${stepData.action}`)
                    .setLabel(`📋 Try /${stepData.action}`)
                    .setStyle(ButtonStyle.Primary)
            );
        }

        if (stepData.nextStep) {
            buttons.addComponents(
                new ButtonBuilder()
                    .setCustomId(`onboarding_next_${stepData.id}`)
                    .setLabel('✅ Mark Complete')
                    .setStyle(ButtonStyle.Success)
            );
        }

        buttons.addComponents(
            new ButtonBuilder()
                .setCustomId('onboarding_skip')
                .setLabel('⏭️ Skip Onboarding')
                .setStyle(ButtonStyle.Secondary)
        );

        return buttons;
    }

    createBadgeDisplayEmbed(badges) {
        const embed = new EmbedBuilder()
            .setTitle('🏆 Your Achievement Badges')
            .setColor('#f39c12')
            .setTimestamp();

        if (badges.length === 0) {
            embed.setDescription('No badges earned yet. Complete onboarding and activities to earn badges!');
            return embed;
        }

        const badgesByRarity = {
            common: [],
            uncommon: [],
            rare: [],
            epic: [],
            legendary: []
        };

        badges.forEach(userBadge => {
            const badge = this.badges[userBadge.badgeId];
            if (badge) {
                badgesByRarity[badge.rarity].push(`${badge.emoji} **${badge.name}**\n${badge.description}`);
            }
        });

        Object.entries(badgesByRarity).forEach(([rarity, badgeList]) => {
            if (badgeList.length > 0) {
                embed.addFields({
                    name: `${rarity.charAt(0).toUpperCase() + rarity.slice(1)} Badges`,
                    value: badgeList.join('\n\n'),
                    inline: false
                });
            }
        });

        embed.setFooter({ text: `Total Badges: ${badges.length}` });
        return embed;
    }

    async createCompletionEmbed(userId) {
        const userBadges = await storage.getUserBadges(userId);
        const onboardingBadges = userBadges.filter(b => 
            ['newcomer', 'profile_creator', 'daily_claimer', 'first_worker', 
             'banker', 'saver', 'blockchain_user', 'explorer', 'graduate'].includes(b.badgeId)
        );

        const embed = new EmbedBuilder()
            .setTitle('🎉 Onboarding Complete!')
            .setDescription('Congratulations! You\'ve successfully completed the Vexium onboarding experience.')
            .setColor('#27ae60')
            .addFields(
                {
                    name: '🏆 Badges Earned',
                    value: `You earned ${onboardingBadges.length} badges during onboarding!`,
                    inline: false
                },
                {
                    name: '🚀 What\'s Next?',
                    value: 'Explore all features, earn more badges, and build your Vexium empire!',
                    inline: false
                }
            )
            .setTimestamp();

        return embed;
    }

    async skipOnboarding(userId) {
        try {
            await storage.createOrUpdateOnboardingProgress(userId, {
                currentStep: 'onboarding_complete',
                stepsCompleted: [],
                badgesEarned: [],
                completed: true,
                skipped: true,
                completedAt: new Date()
            });

            return { success: true, skipped: true };
        } catch (error) {
            console.error('Error skipping onboarding:', error);
            throw error;
        }
    }
}

module.exports = OnboardingService;