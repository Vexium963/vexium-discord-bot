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

            let completedSteps = [];
            try {
                completedSteps = JSON.parse(progress.stepsCompleted || '[]');
            } catch (error) {
                console.error('Error parsing completed steps, resetting:', error);
                completedSteps = [];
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

            // Check if user already has this badge
            const userBadges = await this.storage.getUserBadges(userId);
            if (userBadges.some(b => b.badge.id === badgeId)) {
                return { success: false, error: 'Badge already awarded', alreadyEarned: true };
            }

            // Award badge
            const badgeIdNumber = await this.findBadgeIdByName(badge.name);
            if (badgeIdNumber) {
                await this.storage.awardBadge(userId, badgeIdNumber);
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
            const userBadges = await this.storage.getUserBadges(userId);
            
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
     * Create animated onboarding embed
     */
    createOnboardingEmbed(userId, progressData) {
        const { progress } = progressData;
        const currentStep = progress.currentStepData;
        
        // Create animated progress bar
        const progressBar = this.createProgressBar(progress.progressPercentage);
        
        // Create animated title with sparkles
        const animatedTitle = this.createAnimatedTitle(progress.isCompleted);
        
        const embed = new EmbedBuilder()
            .setTitle(animatedTitle)
            .setDescription(this.createAnimatedDescription(progress))
            .setColor(this.getProgressColor(progress.progressPercentage))
            .setTimestamp();

        if (progress.isCompleted) {
            embed.addFields({
                name: '🎉 Congratulations! Onboarding Complete! 🎉',
                value: `${this.createCelebrationAnimation()}\n\n✨ You've mastered all **${progress.totalSteps}** steps and earned your badges!\n🏆 You're now a certified Vexium user!\n\n${this.createCompletionStats(progress)}`,
                inline: false
            });
        } else if (currentStep) {
            embed.addFields(
                {
                    name: `${this.getStepIcon(currentStep)} **${currentStep.title}**`,
                    value: `${currentStep.description}\n\n${this.createStepAnimation(currentStep)}`,
                    inline: false
                },
                {
                    name: '📊 Your Progress',
                    value: `${progressBar}\n**${progress.completedCount}/${progress.totalSteps}** steps completed (**${progress.progressPercentage}%**)\n\n${this.createMilestoneMessage(progress)}`,
                    inline: true
                },
                {
                    name: '🎁 Step Reward',
                    value: `💰 **${currentStep.reward}** Vexium tokens\n🏅 **${this.badges[currentStep.badge]?.name || 'Achievement'}** badge\n\n${this.createRewardAnimation()}`,
                    inline: true
                }
            );
        }

        // Show next steps with animation
        if (!progress.isCompleted && currentStep) {
            embed.addFields({
                name: '🎯 Complete This Step',
                value: `${this.createInstructionAnimation()}\n\n${this.getStepInstructions(currentStep)}\n\n${this.createMotivationalMessage(progress)}`,
                inline: false
            });
        }

        return embed;
    }

    /**
     * Create animated badge display embed
     */
    createBadgeEmbed(userId, badgesData) {
        const { badges, count } = badgesData;
        
        const embed = new EmbedBuilder()
            .setTitle(`${this.createBadgeTitle(count)} Achievement Collection`)
            .setColor('#ffd700')
            .setTimestamp();

        if (count === 0) {
            embed.setDescription(`${this.createEmptyBadgeAnimation()}\n\n🎯 **Ready to earn your first badges?** Complete these exciting challenges:\n\n${this.createBadgeIncentiveMessage()}`);
            embed.addFields({
                name: '🌟 Badge Earning Opportunities',
                value: `${this.createBadgeEarningAnimation()}\n\n🌅 \`/daily\` - **Early Adopter** badge\n💼 \`/work\` - **Hard Worker** badge\n🏦 \`/acc\` - **Banker** badge\n👤 \`/profile\` - **Profile Creator** badge\n\n🚀 Continue onboarding to unlock more exclusive badges!`,
                inline: false
            });
        } else {
            embed.setDescription(`${this.createBadgeCollectionAnimation(count)}\n\n🎉 **Congratulations!** You've earned **${count}** badge${count !== 1 ? 's' : ''}!\n\n${this.createBadgeProgressMessage(count)}`);
            
            // Create animated badge display
            const badgeDisplay = this.createAnimatedBadgeDisplay(badges);
            embed.addFields({
                name: '🏆 Your Earned Badges',
                value: badgeDisplay,
                inline: false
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
            .map(([key, badge]) => `${badge.emoji} **${badge.name}** - ${badge.description}`)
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
        const badge = badges.find(b => b.name === badgeName);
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
     * Create animated badge display
     */
    createAnimatedBadgeDisplay(badges) {
        return badges.map(badge => {
            const rarityEmoji = this.getRarityEmoji(badge.rarity);
            const earnedDate = badge.awardedAt ? new Date(badge.awardedAt).toLocaleDateString() : 'Recently';
            return `${rarityEmoji} **${badge.name}** - ${badge.description}\n✨ *Earned: ${earnedDate}*`;
        }).join('\n\n');
    }


}

module.exports = OnboardingService;