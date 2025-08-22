const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const NumberFormatter = require('../utils/numberFormatter');
const OnboardingVisualization = require('../utils/onboardingVisualization');

class OnboardingService {
    constructor(client) {
        this.client = client;
        this.storage = require('../server/storage').storage;
        this.tokenManager = client.tokenManager;
        this.soundEffects = client.soundEffects;
        this.visualization = new OnboardingVisualization();
        this.customEmojis = client.customEmojis;
        
        // Onboarding steps configuration
        this.onboardingSteps = [
            {
                id: 'welcome',
                title: '🌟 Welcome to Vexium!',
                description: 'Welcome to the most advanced Discord economy bot! Let\'s get you started.',
                reward: 0,
                badge: 'early_adopter'
            },
            {
                id: 'profile_setup',
                title: '👤 Create Your Profile',
                description: 'Set up your profile to personalize your experience.',
                reward: 0,
                badge: 'profile_creator'
            },
            {
                id: 'wallet_link',
                title: '🔗 Link Your Wallet',
                description: 'Use ,linkwallet to connect your Phantom wallet and unlock token rewards.',
                reward: 120,
                badge: 'blockchain_user'
            },
            {
                id: 'daily_reward',
                title: '📅 Claim Your Daily Reward',
                description: 'Use /daily to claim your first daily reward.',
                reward: 75,
                badge: 'daily_claimer'
            },
            {
                id: 'work_experience',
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
            }
        ];
        
        // Achievement badges configuration with alta drone emojis
        this.badges = {
            early_adopter: {
                name: 'Early Adopter',
                description: 'Joined the Vexium community',
                emoji: 'alta_non_binary_drone',
                rarity: 'common'
            },
            profile_creator: {
                name: 'Profile Creator',
                description: 'Set up your first profile',
                emoji: 'alta_lava_drone',
                rarity: 'common'
            },
            daily_claimer: {
                name: 'Daily Claimer',
                description: 'Claimed your first daily reward',
                emoji: 'alta_electric_drone',
                rarity: 'common'
            },
            hard_worker: {
                name: 'Hard Worker',
                description: 'Complete Your First Work',
                emoji: 'alta_lambda_drone',
                rarity: 'common'
            },
            banker: {
                name: 'Banker',
                description: 'Opened your first bank account',
                emoji: 'alta_trans_drone',
                rarity: 'common'
            },
            saver: {
                name: 'Saver',
                description: 'Made your first bank deposit',
                emoji: 'alta_portal_drone',
                rarity: 'common'
            },
            explorer: {
                name: 'Explorer',
                description: 'Discovered the marketplace',
                emoji: 'alta_companion_drone',
                rarity: 'common'
            },
            blockchain_user: {
                name: 'Blockchain User',
                description: 'Connected your first wallet',
                emoji: 'alta_elin_drone',
                rarity: 'uncommon'
            },
            streak_master: {
                name: 'Streak Master',
                description: 'Maintained a 7-day daily streak',
                emoji: 'alta_non_binary_drone',
                rarity: 'rare'
            },
            high_roller: {
                name: 'High Roller',
                description: 'Accumulated 10,000+ Vexium tokens',
                emoji: 'alta_lava_drone',
                rarity: 'rare'
            },
            risk_taker: {
                name: 'Risk Taker',
                description: 'Completed 10 risk activities',
                emoji: 'alta_electric_drone',
                rarity: 'uncommon'
            },
            nft_collector: {
                name: 'NFT Collector',
                description: 'Collected your first NFT',
                emoji: 'alta_lambda_drone',
                rarity: 'uncommon'
            },
            market_trader: {
                name: 'Market Trader',
                description: 'Completed 5 marketplace transactions',
                emoji: 'alta_trans_drone',
                rarity: 'uncommon'
            },
            community_member: {
                name: 'Community Member',
                description: 'Active member for 30 days',
                emoji: 'alta_portal_drone',
                rarity: 'rare'
            },
            achievement_hunter: {
                name: 'Achievement Hunter',
                description: 'Earned 10 different badges',
                emoji: 'alta_companion_drone',
                rarity: 'epic'
            },
            vexium_master: {
                name: 'Vexium Master',
                description: 'Completed all onboarding steps',
                emoji: 'alta_elin_drone',
                rarity: 'legendary'
            }
        };
    }

    /**
     * Start onboarding for a new user
     */
    async startOnboarding(userId) {
        try {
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

            // Check if user already has onboarding progress
            const existingProgress = await this.storage.getOnboardingProgress(userId);
            
            if (existingProgress && !existingProgress.isCompleted) {
                return {
                    success: true,
                    message: 'Onboarding already in progress',
                    progress: existingProgress
                };
            }
            
            // If user completed onboarding, reset it to start fresh
            if (existingProgress && existingProgress.isCompleted) {
                await this.storage.updateOnboardingProgress(userId, {
                    currentStep: 0,
                    isCompleted: false,
                    stepsCompleted: JSON.stringify([]),
                    badgesEarned: JSON.stringify([])
                });
                
                return {
                    success: true,
                    message: 'Onboarding restarted successfully',
                    isRestart: true
                };
            }

            // Create initial onboarding progress for new user
            const progress = await this.storage.createOnboardingProgress({
                userId: user.id,
                currentStep: 0,
                isCompleted: false,
                stepsCompleted: '[]',
                badgesEarned: '[]'
            });

            return {
                success: true,
                message: 'Onboarding started successfully',
                progress,
                isNewStart: true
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

            let completedSteps = [];
            try {
                const stepsData = progress.stepsCompleted;
                if (stepsData && typeof stepsData === 'string' && stepsData.trim() !== '') {
                    completedSteps = JSON.parse(stepsData);
                } else if (Array.isArray(stepsData)) {
                    completedSteps = stepsData;
                } else {
                    completedSteps = [];
                }
            } catch (error) {
                console.error('Error parsing completed steps, resetting:', error);
                completedSteps = [];
                // Reset the steps in database
                await this.storage.updateOnboardingProgress(userId, {
                    stepsCompleted: JSON.stringify([])
                });
            }
            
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

            // Award badge with celebration
            const badgeResult = await this.awardBadge(userId, step.badge, step.title);
            console.log(`🎉 Badge earned: ${step.badge} for ${step.title}`);
            
            // Show badge celebration animation if first time earning
            if (badgeResult && badgeResult.success && !badgeResult.alreadyEarned) {
                await this.showBadgeCelebration(userId, step.badge, step.title);
            }

            // Play sound effect
            if (this.soundEffects) {
                await this.soundEffects.playMilestoneSound(null, 'achievement', {
                    title: 'Step Completed!',
                    description: step.title
                });
            }

            // Check if all steps completed
            if (nextStepIndex >= this.onboardingSteps.length) {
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
                nextStep: nextStepIndex < this.onboardingSteps.length ? this.onboardingSteps[nextStepIndex].id : 'completed',
                reward: step.reward,
                badge: this.badges[step.badge],
                completed: nextStepIndex >= this.onboardingSteps.length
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

            // Check if user already has this badge by database ID
            const badgeIdNumber = await this.findBadgeIdByName(badge.name);
            if (badgeIdNumber) {
                const userBadges = await this.storage.getUserBadges(userId);
                const alreadyHasBadge = userBadges.some(b => b.badgeId === badgeIdNumber);
                
                if (alreadyHasBadge) {
                    return { success: false, error: 'Badge already awarded', alreadyEarned: true };
                }
            }

            // Award badge using the ID we already found
            if (badgeIdNumber) {
                await this.storage.awardBadge(userId, badgeIdNumber);
                console.log(`✅ Badge awarded: ${badge.name} (ID: ${badgeIdNumber}) to user ${userId}`);
            } else {
                console.error(`❌ Badge not found in database: ${badge.name}`);
                return { success: false, error: 'Badge not found in database' };
            }

            return {
                success: true,
                badge,
                reason,
                alreadyEarned: false
            };
        } catch (error) {
            console.error('Error awarding badge:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get emoji for badge using emojiManager
     */
    getBadgeEmoji(badgeKey) {
        const badge = this.badges[badgeKey];
        if (!badge) return '🏆';
        
        // Use emoji manager to get custom emoji or fallback
        if (this.client.emojiManager) {
            return this.client.emojiManager.get(badge.emoji);
        }
        
        return badge.emoji;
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

            const currentStepData = this.onboardingSteps[progress.currentStep] || this.onboardingSteps[0];
            
            // Handle both JSON and non-JSON data safely
            let completedSteps = [];
            try {
                if (typeof progress.stepsCompleted === 'string') {
                    completedSteps = JSON.parse(progress.stepsCompleted);
                } else if (Array.isArray(progress.stepsCompleted)) {
                    completedSteps = progress.stepsCompleted;
                }
            } catch (error) {
                console.log('Invalid JSON in stepsCompleted, defaulting to empty array');
                completedSteps = [];
            }
            
            const completedCount = completedSteps.length;
            const totalSteps = this.onboardingSteps.length;
            const progressPercentage = Math.round((completedCount / totalSteps) * 100);

            return {
                success: true,
                progress: {
                    ...progress,
                    currentStepData,
                    completedSteps,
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
            // Use the storage method that already handles Discord ID conversion
            const userBadges = await this.storage.getUserBadges(userId);
            console.log('Raw user achievement badges data:', userBadges);
            
            const badges = userBadges.map(userBadge => ({
                id: userBadge.badge.id,
                name: userBadge.badge.name,
                description: userBadge.badge.description,
                emoji: userBadge.badge.emoji,
                rarity: userBadge.badge.rarity,
                category: userBadge.badge.category,
                requirements: userBadge.badge.requirements,
                reward: userBadge.badge.reward,
                awardedAt: userBadge.earnedAt
            }));
            
            console.log('Processed badges:', badges);
            console.log('Badge count:', badges.length);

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
     * Auto-track task completion when users perform actions
     */
    async trackTaskCompletion(userId, action) {
        try {
            // Get current progress
            const progressResult = await this.getProgress(userId);
            if (!progressResult.success) {
                // User hasn't started onboarding yet - auto-start it
                await this.startOnboarding(userId);
                const newProgressResult = await this.getProgress(userId);
                if (!newProgressResult.success) {
                    return { success: false, reason: 'Could not initialize onboarding' };
                }
            }
            
            const finalProgressResult = await this.getProgress(userId);
            if (!finalProgressResult.success) return finalProgressResult;
            
            const progress = finalProgressResult.progress;
            if (progress.isCompleted) {
                return { success: false, reason: 'Onboarding already completed' };
            }
            
            // Map actions to onboarding step IDs
            const actionStepMapping = {
                'profile_created': 'profile_setup',
                'wallet_linked': 'wallet_link', 
                'daily_claimed': 'daily_reward',
                'work_completed': 'work_experience',
                'bank_opened': 'bank_account',
                'deposit_made': 'first_deposit',
                'marketplace_visited': 'marketplace_visit'
            };
            
            const stepId = actionStepMapping[action];
            if (!stepId) {
                return { success: false, reason: 'Unknown action' };
            }
            
            // Check if step is already completed
            const completedSteps = progress.completedSteps || [];
            if (completedSteps.includes(stepId)) {
                return { success: false, reason: 'Step already completed' };
            }
            
            // Complete the step
            const result = await this.completeStep(userId, stepId);
            if (result.success) {
                console.log(`✅ Auto-tracked onboarding completion: ${action} -> ${stepId} for user ${userId}`);
                return {
                    success: true,
                    stepCompleted: stepId,
                    action: action,
                    rewards: result.rewards || {}
                };
            }
            
            return result;
        } catch (error) {
            console.error('Error tracking task completion:', error);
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
     * Create professional onboarding embed
     */
    async createOnboardingEmbed(userId, progressData) {
        const { progress } = progressData;
        const currentStep = progress.currentStepData;
        
        // Get user's earned badges
        console.log('Looking up badges for userId:', userId);
        const badgesResult = await this.getUserBadges(userId);
        const earnedBadges = badgesResult.success ? badgesResult.badges : [];
        console.log('Onboarding embed - earned badges:', earnedBadges);
        
        // Create progress bar
        const progressBar = this.createProgressBar(progress.progressPercentage);
        
        const embed = new EmbedBuilder()
            .setTitle('🚀 Vexium Onboarding Progress')
            .setDescription(this.createProfessionalDescription(progress, earnedBadges))
            .setColor(this.getProgressColor(progress.progressPercentage))
            .setTimestamp();

        if (progress.isCompleted) {
            const completionEmoji = this.customEmojis?.getAnimatedEmoji('celebration_burst') || '✅';
            const badgeEmoji = this.customEmojis?.getAnimatedEmoji('badge_shine') || '🏆';
            
            embed.addFields({
                name: `${completionEmoji} Onboarding Steps Complete`,
                value: `You've successfully completed all **${progress.totalSteps}** onboarding steps.\n\n**Achievements Earned:** ${earnedBadges.length} badges\n${this.formatEarnedBadges(earnedBadges)}\n\n**Status:** Certified Vexium User`,
                inline: false
            });
            
            // Show remaining badge opportunities
            const remainingBadges = this.getRemainingBadgeOpportunities(earnedBadges);
            if (remainingBadges.length > 0) {
                const targetEmoji = this.customEmojis?.getAnimatedEmoji('milestone_reach') || '🎯';
                embed.addFields({
                    name: `${targetEmoji} More Badges Available`,
                    value: remainingBadges.join('\n'),
                    inline: false
                });
            }
        } else if (currentStep) {
            embed.addFields(
                {
                    name: `${this.getStepIcon(currentStep)} Current Step: ${currentStep.title}`,
                    value: `${currentStep.description}\n\n**Action Required:** ${this.getStepInstructions(currentStep)}`,
                    inline: false
                },
                {
                    name: '📊 Progress Overview',
                    value: `${progressBar}\n**${progress.completedCount}/${progress.totalSteps}** steps completed\n\n**Badges Earned:** ${earnedBadges.length}\n**Status:** ${this.getProgressStatus(progress.progressPercentage)}`,
                    inline: true
                },
                {
                    name: '🎁 Step Rewards',
                    value: `**Tokens:** ${currentStep.reward} Vexium\n**Badge:** ${this.badges[currentStep.badge]?.name || 'Achievement'}\n\n**Total Value:** ${this.calculateTotalRewards(progress)}`,
                    inline: true
                }
            );
        }

        // Show earned badges if any
        if (earnedBadges.length > 0) {
            embed.addFields({
                name: '🏆 Your Achievements',
                value: this.formatEarnedBadges(earnedBadges),
                inline: false
            });
        }

        return embed;
    }

    /**
     * Create professional badge display embed
     */
    createBadgeEmbed(userId, badgesData) {
        const { badges, count } = badgesData;
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 Achievement Portfolio')
            .setColor('#ffd700')
            .setTimestamp();

        if (count === 0) {
            embed.setDescription('You haven\'t earned any achievement badges yet. Complete onboarding steps and use bot commands to earn your first badges.');
            embed.addFields({
                name: '🎯 How to Earn Badges',
                value: '**Daily Commands:**\n• `/daily` - Early Adopter badge\n• `/work` - Hard Worker badge\n\n**Account Setup:**\n• `/acc` - Banker badge\n• `/profile` - Profile Creator badge\n\n**Onboarding:**\n• Complete all 8 steps - Vexium Master badge\n\n**Tip:** Each badge comes with token rewards!',
                inline: false
            });
        } else {
            embed.setDescription(`**Portfolio Summary**\nYou have earned **${count}** achievement badge${count !== 1 ? 's' : ''} through your Vexium activities.`);
            
            // Group badges by rarity
            const groupedBadges = this.groupBadgesByRarity(badges);
            
            Object.entries(groupedBadges).forEach(([rarity, rarityBadges]) => {
                if (rarityBadges.length > 0) {
                    const badgeList = rarityBadges.map(badge => {
                        const earnedDate = badge.awardedAt ? new Date(badge.awardedAt).toLocaleDateString() : 'Recently';
                        const badgeKey = Object.keys(this.badges).find(key => this.badges[key].name === badge.name);
                        const emoji = badgeKey ? this.getBadgeEmoji(badgeKey) : badge.emoji;
                        return `${emoji} **${badge.name}** - ${badge.description}\n*Earned: ${earnedDate}*`;
                    }).join('\n\n');
                    
                    embed.addFields({
                        name: `${this.getRarityEmoji(rarity)} ${rarity.charAt(0).toUpperCase() + rarity.slice(1)} Badges (${rarityBadges.length})`,
                        value: badgeList,
                        inline: false
                    });
                }
            });
        }

        return embed;
    }

    /**
     * Get step instructions for current step
     */
    getStepInstructions(step) {
        const instructions = {
            'welcome': 'You\'re here! Just started the onboarding process.',
            'profile': 'Use `/profile` to view and customize your profile.',
            'daily': 'Use `/daily` to claim your daily Vexium tokens.',
            'work': 'Use `/work` to complete jobs and earn tokens.',
            'banking': 'Use `/acc` to view your bank account details.',
            'marketplace': 'Use `/marketplace` to browse available items.',
            'risk': 'Try `/rob` to attempt a risky money-making activity.',
            'completion': 'You\'ve completed all steps! Claim your final reward.'
        };
        
        return instructions[step.id] || 'Complete the associated command to progress.';
    }

    /**
     * Get available badges information
     */
    getAvailableBadgesInfo() {
        if (!this.badges) {
            return 'Complete onboarding steps to discover badges!';
        }
        
        const badgeList = Object.entries(this.badges)
            .map(([key, badge]) => `${this.getBadgeEmoji(key)} **${badge.name}** - ${badge.description}`)
            .join('\n');
        
        return badgeList || 'Complete onboarding steps to discover badges!';
    }

    /**
     * Show badge celebration animation
     */
    async showBadgeCelebration(userId, badgeId, stepTitle) {
        // This will be called when a user earns their first badge
        // The animation will be shown in the command that triggered the badge
        console.log(`🎉 Badge earned: ${badgeId} for ${stepTitle}`);
    }

    /**
     * Create badge hover embed with detailed information
     */
    createBadgeHoverEmbed(badgeId, badge) {
        const rarityColors = {
            common: '#95a5a6',
            uncommon: '#2ecc71',
            rare: '#3498db',
            epic: '#9b59b6',
            legendary: '#f39c12'
        };

        const rarityEmojis = {
            common: '⚪',
            uncommon: '🟢',
            rare: '🔵',
            epic: '🟣',
            legendary: '🟡'
        };

        const embed = new EmbedBuilder()
            .setTitle(`${badge.emoji} ${badge.name}`)
            .setDescription(badge.description)
            .setColor(rarityColors[badge.rarity] || '#95a5a6')
            .addFields(
                { name: `${rarityEmojis[badge.rarity]} Rarity`, value: badge.rarity.charAt(0).toUpperCase() + badge.rarity.slice(1), inline: true },
                { name: '🎯 How to Earn', value: badge.howToEarn || 'Complete onboarding steps', inline: true },
                { name: '🏆 Category', value: badge.category || 'Achievement', inline: true }
            )
            .setTimestamp()
            .setFooter({ text: 'Interactive Badge System • Hover for details' });

        // Add requirements if available
        if (badge.requirements) {
            embed.addFields({
                name: '📋 Requirements',
                value: badge.requirements,
                inline: false
            });
        }

        // Add reward information if available
        if (badge.reward) {
            embed.addFields({
                name: '🎁 Reward',
                value: `+${badge.reward} Vexium tokens`,
                inline: false
            });
        }

        return embed;
    }

    /**
     * Get rarity emoji for badge display
     */
    getRarityEmoji(rarity) {
        const rarityEmojis = {
            'common': '🥉',
            'uncommon': '🥈', 
            'rare': '🥇',
            'epic': '💎',
            'legendary': '👑'
        };
        
        return rarityEmojis[rarity] || '🏅';
    }

    /**
     * Find badge ID by name in database
     */
    async findBadgeIdByName(badgeName) {
        const badges = await this.storage.getAllBadges();
        
        // Map onboarding service badge names to database badge names
        const badgeNameMapping = {
            'Early Adopter': 'Early Adopter',
            'Profile Creator': 'Welcome Explorer',
            'Daily Claimer': 'First Steps',
            'Hard Worker': 'Worker Bee',
            'Banker': 'Banker',
            'Saver': 'Market Explorer',
            'Explorer': 'Market Explorer',
            'Blockchain User': 'Security Conscious',
            'Vexium Master': 'Onboarding Complete'
        };
        
        const mappedName = badgeNameMapping[badgeName] || badgeName;
        const badge = badges.find(b => b.name === mappedName);
        
        console.log(`🔍 Looking for badge: ${badgeName} -> ${mappedName}, found: ${badge ? badge.id : 'not found'}`);
        return badge ? badge.id : null;
    }

    /**
     * Create animated progress bar
     */
    createProgressBar(percentage) {
        const filledBlocks = Math.round(percentage / 10);
        const emptyBlocks = 10 - filledBlocks;
        
        const filled = '🟩'.repeat(filledBlocks);
        const empty = '⬜'.repeat(emptyBlocks);
        
        return `${filled}${empty} ${percentage}%`;
    }

    /**
     * Create animated title based on completion status
     */
    createAnimatedTitle(isCompleted) {
        if (isCompleted) {
            return '🎉 ✨ Vexium Onboarding Complete! ✨ 🎉';
        }
        return '🚀 ✨ Vexium Onboarding Journey ✨ 🚀';
    }

    /**
     * Create animated description
     */
    createAnimatedDescription(progress) {
        if (progress.isCompleted) {
            return '🌟 **Welcome to the Vexium family!** 🌟\n\n🎊 You\'ve successfully completed your onboarding journey and are now ready to explore all the amazing features Vexium has to offer!';
        }
        return `🌟 **Welcome to your personalized onboarding experience!** 🌟\n\n🎯 You're making great progress on your Vexium journey. Let's continue building your skills and earning rewards!`;
    }

    /**
     * Get progress color based on percentage
     */
    getProgressColor(percentage) {
        if (percentage >= 100) return '#00ff00'; // Green
        if (percentage >= 75) return '#32cd32';  // Lime green
        if (percentage >= 50) return '#ffd700';  // Gold
        if (percentage >= 25) return '#ff8c00';  // Orange
        return '#ff6b6b'; // Red
    }

    /**
     * Get step icon based on step type
     */
    getStepIcon(step) {
        const icons = {
            'welcome': '👋',
            'profile': '👤',
            'daily': '🌅',
            'work': '💼',
            'banking': '🏦',
            'marketplace': '🛒',
            'risk': '🎲',
            'completion': '🎉'
        };
        return icons[step.id] || '📍';
    }

    /**
     * Create step animation
     */
    createStepAnimation(step) {
        const animations = {
            'welcome': '👋 ➡️ 🎯 ➡️ 🚀',
            'profile': '👤 ➡️ ✨ ➡️ 🌟',
            'daily': '🌅 ➡️ 💰 ➡️ 🎁',
            'work': '💼 ➡️ 🔨 ➡️ 💸',
            'banking': '🏦 ➡️ 💳 ➡️ 📈',
            'marketplace': '🛒 ➡️ 🛍️ ➡️ 💎',
            'risk': '🎲 ➡️ 🎯 ➡️ 💥',
            'completion': '🎉 ➡️ 🏆 ➡️ 👑'
        };
        return animations[step.id] || '✨ ➡️ 🎯 ➡️ 🏆';
    }

    /**
     * Create milestone message
     */
    createMilestoneMessage(progress) {
        if (progress.progressPercentage >= 75) {
            return '🔥 **Almost there!** You\'re on fire! 🔥';
        } else if (progress.progressPercentage >= 50) {
            return '💪 **Halfway champion!** Keep going! 💪';
        } else if (progress.progressPercentage >= 25) {
            return '🌟 **Great start!** You\'re doing amazing! 🌟';
        }
        return '🚀 **Let\'s go!** Your journey begins now! 🚀';
    }

    /**
     * Create reward animation
     */
    createRewardAnimation() {
        return '💰 ➡️ 🎁 ➡️ 🏅';
    }

    /**
     * Create instruction animation
     */
    createInstructionAnimation() {
        return '📋 ➡️ 🎯 ➡️ ✅';
    }

    /**
     * Create motivational message
     */
    createMotivationalMessage(progress) {
        const messages = [
            '💪 **You\'ve got this!** Each step makes you stronger!',
            '🌟 **Keep shining!** Your progress is inspiring!',
            '🚀 **Blast off!** You\'re reaching for the stars!',
            '🎯 **Stay focused!** Victory is within reach!',
            '⚡ **Unstoppable!** You\'re building momentum!'
        ];
        return messages[progress.completedCount % messages.length];
    }

    /**
     * Create celebration animation
     */
    createCelebrationAnimation() {
        return '🎊 🎉 🎈 🎁 🏆 🌟 ✨ 💫 🎇 🎆';
    }

    /**
     * Create completion stats
     */
    createCompletionStats(progress) {
        return `🏅 **Badges Earned:** ${progress.completedCount}\n⚡ **Steps Completed:** ${progress.totalSteps}/${progress.totalSteps}\n🎯 **Success Rate:** 100%\n🌟 **Status:** Vexium Master`;
    }

    /**
     * Create badge title animation
     */
    createBadgeTitle(count) {
        if (count === 0) {
            return '🎯 Start Your';
        } else if (count < 3) {
            return '🌟 Growing';
        } else if (count < 6) {
            return '🏆 Impressive';
        } else {
            return '👑 Legendary';
        }
    }

    /**
     * Create empty badge animation
     */
    createEmptyBadgeAnimation() {
        return '🎁 ➡️ 🎯 ➡️ 🏆 ➡️ 🌟';
    }

    /**
     * Create badge incentive message
     */
    createBadgeIncentiveMessage() {
        return '🎮 **Your adventure awaits!** Complete challenges, earn badges, and become a Vexium legend!';
    }

    /**
     * Create badge earning animation
     */
    createBadgeEarningAnimation() {
        return '⚡ ➡️ 🎯 ➡️ 🏅 ➡️ 🎉';
    }

    /**
     * Create badge collection animation
     */
    createBadgeCollectionAnimation(count) {
        if (count >= 6) {
            return '👑 ✨ 🏆 ✨ 👑';
        } else if (count >= 3) {
            return '🌟 🏆 🌟 🏆 🌟';
        } else {
            return '🎉 🏅 🎉 🏅 🎉';
        }
    }

    /**
     * Create badge progress message
     */
    createBadgeProgressMessage(count) {
        if (count >= 6) {
            return '👑 **Badge Master!** You\'re a true collector!';
        } else if (count >= 3) {
            return '🌟 **Badge Collector!** You\'re building an impressive collection!';
        } else {
            return '🏅 **Badge Earner!** Great start to your collection!';
        }
    }

    /**
     * Create professional description
     */
    createProfessionalDescription(progress, earnedBadges) {
        if (progress.isCompleted) {
            return `**Welcome to Vexium!** You've successfully completed your onboarding journey and earned **${earnedBadges.length}** achievement badges. You're now ready to explore all platform features.`;
        }
        return `**Welcome to Vexium!** You're currently progressing through your onboarding journey. Complete the remaining steps to unlock all features and earn achievement badges.`;
    }

    /**
     * Format earned badges for display
     */
    formatEarnedBadges(badges) {
        if (badges.length === 0) {
            return 'No badges earned yet';
        }
        
        return badges.map(badge => {
            const rarityEmoji = this.getRarityEmoji(badge.rarity);
            return `${rarityEmoji} **${badge.name}**`;
        }).join(', ');
    }

    /**
     * Get progress status
     */
    getProgressStatus(percentage) {
        if (percentage >= 100) return 'Complete';
        if (percentage >= 75) return 'Nearly Complete';
        if (percentage >= 50) return 'In Progress';
        if (percentage >= 25) return 'Getting Started';
        return 'Just Started';
    }

    /**
     * Calculate total rewards
     */
    calculateTotalRewards(progress) {
        const currentReward = progress.currentStepData?.reward || 0;
        const totalPossible = this.onboardingSteps.reduce((sum, step) => sum + step.reward, 0);
        const earned = totalPossible - (this.onboardingSteps.length - progress.completedCount) * (currentReward || 0);
        return `${earned}/${totalPossible} tokens`;
    }

    /**
     * Group badges by rarity
     */
    groupBadgesByRarity(badges) {
        const grouped = {
            legendary: [],
            epic: [],
            rare: [],
            uncommon: [],
            common: []
        };
        
        badges.forEach(badge => {
            const rarity = badge.rarity || 'common';
            if (grouped[rarity]) {
                grouped[rarity].push(badge);
            }
        });
        
        return grouped;
    }

    /**
     * Get remaining badge opportunities
     */
    getRemainingBadgeOpportunities(earnedBadges) {
        const earnedBadgeNames = earnedBadges.map(badge => badge.name);
        const opportunities = [];
        
        // Define all available badges and how to earn them
        const allBadges = [
            { name: 'Early Adopter', command: '/daily', description: 'Claim daily rewards' },
            { name: 'Hard Worker', command: '/work', description: 'Complete work tasks' },
            { name: 'Banker', command: '/acc', description: 'Open bank account' },
            { name: 'Profile Creator', command: '/profile', description: 'Customize your profile' },
            { name: 'Investor', command: '/invest', description: 'Make investments' },
            { name: 'Risk Taker', command: '/rob', description: 'Take risks for rewards' },
            { name: 'Marketplace User', command: '/marketplace', description: 'Buy items from marketplace' },
            { name: 'Vexium Master', command: 'Complete onboarding', description: 'Finish all onboarding steps' }
        ];
        
        allBadges.forEach(badge => {
            if (!earnedBadgeNames.includes(badge.name)) {
                const giftEmoji = this.customEmojis?.getAnimatedEmoji('sparkle_trail') || '🎁';
                opportunities.push(`${giftEmoji} **${badge.name}** - Use \`${badge.command}\` to ${badge.description}`);
            }
        });
        
        return opportunities;
    }


}

module.exports = OnboardingService;