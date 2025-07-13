const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const NumberFormatter = require('../utils/numberFormatter');

class OnboardingService {
    constructor(client) {
        this.client = client;
        this.storage = require('../server/storage').storage;
        this.tokenManager = client.tokenManager;
        this.soundEffects = client.soundEffects;
        
        // Onboarding steps configuration
        this.onboardingSteps = [
            {
                id: 'welcome',
                title: '🌟 Welcome to Vexium!',
                description: 'Welcome to the most advanced Discord economy bot! Let\'s get you started.',
                reward: 100,
                badge: 'early_adopter'
            },
            {
                id: 'profile_setup',
                title: '👤 Create Your Profile',
                description: 'Set up your profile to personalize your experience.',
                reward: 50,
                badge: 'profile_creator'
            },
            {
                id: 'first_daily',
                title: '📅 Claim Your Daily Reward',
                description: 'Use /daily to claim your first daily reward.',
                reward: 75,
                badge: 'daily_claimer'
            },
            {
                id: 'work_activity',
                title: '💼 Complete Your First Work',
                description: 'Use /work to earn your first work reward.',
                reward: 60,
                badge: 'hard_worker'
            },
            {
                id: 'bank_account',
                title: '🏦 Open Bank Account',
                description: 'Use /acc to open your first bank account.',
                reward: 80,
                badge: 'banker'
            },
            {
                id: 'first_deposit',
                title: '💰 Make Your First Deposit',
                description: 'Use /deposit to save your tokens securely.',
                reward: 90,
                badge: 'saver'
            },
            {
                id: 'marketplace_visit',
                title: '🛒 Explore the Marketplace',
                description: 'Use /marketplace to discover items and opportunities.',
                reward: 70,
                badge: 'explorer'
            },
            {
                id: 'wallet_link',
                title: '🔗 Link Your Wallet',
                description: 'Use /linkwallet to connect your Phantom wallet.',
                reward: 120,
                badge: 'blockchain_user'
            }
        ];
        
        // Achievement badges configuration
        this.badges = {
            early_adopter: {
                name: 'Early Adopter',
                description: 'Joined the Vexium community',
                emoji: '🌟',
                rarity: 'common'
            },
            profile_creator: {
                name: 'Profile Creator',
                description: 'Set up your first profile',
                emoji: '👤',
                rarity: 'common'
            },
            daily_claimer: {
                name: 'Daily Claimer',
                description: 'Claimed your first daily reward',
                emoji: '📅',
                rarity: 'common'
            },
            hard_worker: {
                name: 'Hard Worker',
                description: 'Completed your first work activity',
                emoji: '💼',
                rarity: 'common'
            },
            banker: {
                name: 'Banker',
                description: 'Opened your first bank account',
                emoji: '🏦',
                rarity: 'common'
            },
            saver: {
                name: 'Saver',
                description: 'Made your first bank deposit',
                emoji: '💰',
                rarity: 'common'
            },
            explorer: {
                name: 'Explorer',
                description: 'Discovered the marketplace',
                emoji: '🛒',
                rarity: 'common'
            },
            blockchain_user: {
                name: 'Blockchain User',
                description: 'Connected your first wallet',
                emoji: '🔗',
                rarity: 'uncommon'
            },
            streak_master: {
                name: 'Streak Master',
                description: 'Maintained a 7-day daily streak',
                emoji: '🔥',
                rarity: 'rare'
            },
            high_roller: {
                name: 'High Roller',
                description: 'Accumulated 10,000+ Vexium tokens',
                emoji: '💎',
                rarity: 'rare'
            },
            risk_taker: {
                name: 'Risk Taker',
                description: 'Completed 10 risk activities',
                emoji: '🎲',
                rarity: 'uncommon'
            },
            nft_collector: {
                name: 'NFT Collector',
                description: 'Collected your first NFT',
                emoji: '🎨',
                rarity: 'uncommon'
            },
            market_trader: {
                name: 'Market Trader',
                description: 'Completed 5 marketplace transactions',
                emoji: '📈',
                rarity: 'uncommon'
            },
            community_member: {
                name: 'Community Member',
                description: 'Active member for 30 days',
                emoji: '👥',
                rarity: 'rare'
            },
            achievement_hunter: {
                name: 'Achievement Hunter',
                description: 'Earned 10 different badges',
                emoji: '🏆',
                rarity: 'epic'
            },
            vexium_master: {
                name: 'Vexium Master',
                description: 'Completed all onboarding steps',
                emoji: '👑',
                rarity: 'legendary'
            }
        };
    }

    /**
     * Start onboarding for a new user
     */
    async startOnboarding(userId) {
        try {
            // Check if user already has onboarding progress
            const existingProgress = await this.storage.getOnboardingProgress(userId);
            if (existingProgress) {
                return {
                    success: true,
                    message: 'Onboarding already started',
                    progress: existingProgress
                };
            }

            // Get or create user in database
            let user = await this.storage.getUserByDiscordId(userId);
            if (!user) {
                user = await this.storage.createUser({
                    discordId: userId,
                    username: 'Unknown',
                    discriminator: '0000',
                    isVerified: false
                });
            }

            // Create initial onboarding progress
            const progress = await this.storage.createOnboardingProgress({
                userId: user.id,
                currentStep: 0,
                isCompleted: false,
                stepsCompleted: '[]',
                badgesEarned: '[]'
            });

            // Award welcome badge and reward
            await this.completeStep(userId, 0);

            return {
                success: true,
                message: 'Onboarding started successfully',
                progress
            };
        } catch (error) {
            console.error('Error starting onboarding:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Complete an onboarding step
     */
    async completeStep(userId, stepId) {
        try {
            const progress = await this.storage.getOnboardingProgress(userId);
            if (!progress) {
                return { success: false, error: 'Onboarding not started' };
            }

            const step = this.onboardingSteps.find(s => s.id === stepId);
            if (!step) {
                return { success: false, error: 'Invalid step' };
            }

            const completedSteps = progress.completedSteps || [];
            if (completedSteps.includes(stepId)) {
                return { success: false, error: 'Step already completed' };
            }

            // Mark step as completed
            completedSteps.push(stepId);
            
            // Determine next step
            const currentIndex = this.onboardingSteps.findIndex(s => s.id === stepId);
            const nextStepIndex = currentIndex < this.onboardingSteps.length - 1 ? 
                currentIndex + 1 : this.onboardingSteps.length;

            // Update progress
            await this.storage.updateOnboardingProgress(userId, {
                currentStep: nextStepIndex,
                isCompleted: nextStepIndex >= this.onboardingSteps.length,
                stepsCompleted: JSON.stringify(completedSteps)
            });

            // Award step reward
            if (this.tokenManager) {
                await this.tokenManager.addTokens(
                    userId,
                    step.reward,
                    `Onboarding step: ${step.title}`,
                    'onboarding_reward'
                );
            }

            // Award badge
            await this.awardBadge(userId, step.badge, step.title);

            // Play sound effect
            if (this.soundEffects) {
                await this.soundEffects.playMilestoneSound(null, 'achievement', {
                    title: 'Step Completed!',
                    description: step.title
                });
            }

            // Check if all steps completed
            if (nextStep === 'completed') {
                await this.awardBadge(userId, 'vexium_master', 'Completed all onboarding steps');
                
                // Bonus completion reward
                if (this.tokenManager) {
                    await this.tokenManager.addTokens(
                        userId,
                        500,
                        'Onboarding completion bonus',
                        'onboarding_bonus'
                    );
                }
            }

            return {
                success: true,
                step,
                nextStep,
                reward: step.reward,
                badge: this.badges[step.badge],
                completed: nextStep === 'completed'
            };
        } catch (error) {
            console.error('Error completing step:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Award a badge to a user
     */
    async awardBadge(userId, badgeId, reason) {
        try {
            const badge = this.badges[badgeId];
            if (!badge) {
                return { success: false, error: 'Badge not found' };
            }

            // Check if user already has this badge
            const userBadges = await this.storage.getUserBadges(userId);
            if (userBadges.some(b => b.badge.id === badgeId)) {
                return { success: false, error: 'Badge already awarded' };
            }

            // Award badge
            const badgeIdNumber = await this.findBadgeIdByName(badge.name);
            if (badgeIdNumber) {
                await this.storage.awardBadge(userId, badgeIdNumber);
            }

            return {
                success: true,
                badge,
                reason
            };
        } catch (error) {
            console.error('Error awarding badge:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get user's onboarding progress
     */
    async getProgress(userId) {
        try {
            const progress = await this.storage.getOnboardingProgress(userId);
            if (!progress) {
                return {
                    success: false,
                    error: 'Onboarding not started'
                };
            }

            const currentStepData = this.onboardingSteps.find(s => s.id === progress.currentStep);
            const completedCount = progress.completedSteps?.length || 0;
            const totalSteps = this.onboardingSteps.length;
            const progressPercentage = Math.round((completedCount / totalSteps) * 100);

            return {
                success: true,
                progress: {
                    ...progress,
                    currentStepData,
                    completedCount,
                    totalSteps,
                    progressPercentage
                }
            };
        } catch (error) {
            console.error('Error getting progress:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get user's badges
     */
    async getUserBadges(userId) {
        try {
            const userBadges = await this.storage.getUserBadges(userId);
            
            const badges = userBadges.map(userBadge => ({
                ...this.badges[userBadge.badgeId],
                awardedAt: userBadge.awardedAt,
                reason: userBadge.reason
            }));

            return {
                success: true,
                badges,
                count: badges.length
            };
        } catch (error) {
            console.error('Error getting user badges:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Skip onboarding (for experienced users)
     */
    async skipOnboarding(userId) {
        try {
            const progress = await this.storage.getOnboardingProgress(userId);
            if (!progress) {
                return { success: false, error: 'Onboarding not started' };
            }

            // Mark as completed
            await this.storage.updateOnboardingProgress(userId, {
                currentStep: this.onboardingSteps.length,
                isCompleted: true,
                stepsCompleted: JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7])
            });

            // Award basic badge
            await this.awardBadge(userId, 'early_adopter', 'Skipped onboarding');

            return {
                success: true,
                message: 'Onboarding skipped successfully'
            };
        } catch (error) {
            console.error('Error skipping onboarding:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Create onboarding embed
     */
    createOnboardingEmbed(userId, progressData) {
        const { progress } = progressData;
        const currentStep = progress.currentStepData;
        
        const embed = new EmbedBuilder()
            .setTitle('🚀 Vexium Onboarding')
            .setDescription('Welcome to your personalized onboarding experience!')
            .setColor('#4a90e2')
            .setTimestamp();

        if (progress.currentStep === 'completed') {
            embed.setTitle('🎉 Onboarding Complete!')
                .setDescription('Congratulations! You\'ve completed all onboarding steps.')
                .setColor('#00ff88')
                .addFields(
                    { name: '✅ Steps Completed', value: `${progress.totalSteps}/${progress.totalSteps}`, inline: true },
                    { name: '🏆 Badges Earned', value: `${progress.badges?.length || 0}`, inline: true },
                    { name: '💰 Total Rewards', value: `${NumberFormatter.formatVexium(this.onboardingSteps.reduce((sum, step) => sum + step.reward, 0) + 500)}`, inline: true }
                );
        } else {
            embed.addFields(
                { name: '📍 Current Step', value: currentStep ? currentStep.title : 'Unknown', inline: true },
                { name: '📊 Progress', value: `${progress.completedCount}/${progress.totalSteps} (${progress.progressPercentage}%)`, inline: true },
                { name: '🎯 Next Reward', value: `${NumberFormatter.formatVexium(currentStep?.reward || 0)}`, inline: true }
            );

            if (currentStep) {
                embed.addFields({ name: '📝 Instructions', value: currentStep.description, inline: false });
            }
        }

        return embed;
    }

    /**
     * Create badge display embed
     */
    createBadgeEmbed(userId, badgesData) {
        const { badges } = badgesData;
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 Achievement Badges')
            .setDescription(`You have earned ${badges.length} badge${badges.length !== 1 ? 's' : ''}!`)
            .setColor('#ffd700')
            .setTimestamp();

        if (badges.length === 0) {
            embed.setDescription('You haven\'t earned any badges yet. Complete onboarding steps to start earning!')
                .setColor('#6c757d');
        } else {
            // Group badges by rarity
            const rarityGroups = {
                common: badges.filter(b => b.rarity === 'common'),
                uncommon: badges.filter(b => b.rarity === 'uncommon'),
                rare: badges.filter(b => b.rarity === 'rare'),
                epic: badges.filter(b => b.rarity === 'epic'),
                legendary: badges.filter(b => b.rarity === 'legendary')
            };

            Object.entries(rarityGroups).forEach(([rarity, badgeGroup]) => {
                if (badgeGroup.length > 0) {
                    const rarityEmoji = {
                        common: '⚪',
                        uncommon: '🟢',
                        rare: '🔵',
                        epic: '🟣',
                        legendary: '🟡'
                    };
                    
                    const badgeList = badgeGroup.map(badge => 
                        `${badge.emoji} **${badge.name}** - ${badge.description}`
                    ).join('\n');
                    
                    embed.addFields({
                        name: `${rarityEmoji[rarity]} ${rarity.charAt(0).toUpperCase() + rarity.slice(1)} Badges (${badgeGroup.length})`,
                        value: badgeList,
                        inline: false
                    });
                }
            });
        }

        return embed;
    }

    /**
     * Create action buttons for onboarding
     */
    createOnboardingButtons(progress) {
        const row = new ActionRowBuilder();

        if (progress.currentStep === 'completed') {
            row.addComponents(
                new ButtonBuilder()
                    .setCustomId('onboarding_badges')
                    .setLabel('View Badges')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🏆')
            );
        } else {
            row.addComponents(
                new ButtonBuilder()
                    .setCustomId('onboarding_progress')
                    .setLabel('Check Progress')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('📊'),
                new ButtonBuilder()
                    .setCustomId('onboarding_skip')
                    .setLabel('Skip Onboarding')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⏭️')
            );
        }

        return row;
    }
}

module.exports = OnboardingService;