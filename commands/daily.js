const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const NumberFormatter = require('../utils/numberFormatter');
const VisualDesignSystem = require('../utils/visualDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('daily')
        .setDescription('Claim your daily Vexium tokens'),

    async execute(interaction) {
        try {
            // Get user from database
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }

            // Check if user has a linked wallet
            const wallet = await storage.getWallet(user.id);
            if (!wallet || !wallet.isLinked || !wallet.phantomAddress) {
                const cashEmoji = interaction.client.emojiManager?.get('Cash') || '💰';
                const diamondEmoji = interaction.client.emojiManager?.get('diamond') || '💎';
                const sparkleEmoji = interaction.client.emojiManager?.get('SparkleStars') || '🔥';
                
                const noWalletEmbed = new EmbedBuilder()
                    .setTitle('🔗 Wallet Required')
                    .setDescription('Link your Phantom wallet to claim daily rewards!')
                    .addFields(
                        { name: `${diamondEmoji} Daily Rewards`, value: `${NumberFormatter.formatVexium(tokenManager.usdToTokens(0.50), false)} base + streak bonus`, inline: true },
                        { name: `${sparkleEmoji} Streak Bonus`, value: `+${NumberFormatter.formatVexium(tokenManager.usdToTokens(0.05), false)} per day (max ${NumberFormatter.formatVexium(tokenManager.usdToTokens(2.50), false)})`, inline: true },
                        { name: '💡 How to link', value: 'Type `,linkwallet` to get started', inline: false }
                    )
                    .setColor('#ff6b6b')
                    .setTimestamp();
                
                return await interaction.reply({
                    embeds: [noWalletEmbed],
                    ephemeral: true
                });
            }

            // Check if user already claimed today
            const lastClaim = wallet.lastDailyClaim ? new Date(wallet.lastDailyClaim) : null;
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const currentStreak = wallet.dailyStreak || 0;
            
            if (lastClaim && lastClaim >= today) {
                const tomorrow = new Date(today);
                tomorrow.setDate(tomorrow.getDate() + 1);
                const timeUntilReset = tomorrow - now;
                const hours = Math.floor(timeUntilReset / (1000 * 60 * 60));
                const minutes = Math.floor((timeUntilReset % (1000 * 60 * 60)) / (1000 * 60));
                
                const sparkleEmoji = interaction.client.emojiManager?.get('SparkleStars') || '🔥';
                
                const cooldownEmbed = new EmbedBuilder()
                    .setTitle('⏰ Daily Reward Claimed')
                    .setDescription('You\'ve already claimed your daily reward today!')
                    .addFields(
                        { name: '🔄 Next Claim', value: `${hours}h ${minutes}m`, inline: true },
                        { name: `${sparkleEmoji} Current Streak`, value: `${currentStreak} days`, inline: true },
                        { name: '💡 Tip', value: 'Come back tomorrow for more rewards!', inline: true }
                    )
                    .setColor('#ffa500')
                    .setTimestamp();
                
                return await interaction.reply({
                    embeds: [cooldownEmbed],
                    ephemeral: true
                });
            }

            // Calculate daily reward using USD-based system
            const tokenManager = interaction.client.tokenManager;
            const baseUsdReward = tokenManager.USD_REWARDS.DAILY; // $0.50
            const streakBonusUsd = Math.min(currentStreak * 0.05, 2.50); // Max $2.50 bonus
            const totalUsdReward = baseUsdReward + streakBonusUsd;
            
            // Convert USD to tokens based on current price
            const totalReward = tokenManager.usdToTokens(totalUsdReward);
            
            // Calculate new streak
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const newStreak = (lastClaim && lastClaim >= yesterday) ? currentStreak + 1 : 1;

            // Distribute real tokens using token manager with USD amount
            const distribution = await tokenManager.addTokens(
                interaction.user.id,
                totalReward,
                `Daily reward claim - Day ${newStreak}`,
                'daily_reward',
                totalUsdReward
            );
            
            if (!distribution.success) {
                return await interaction.reply({
                    content: `❌ Failed to distribute tokens: ${distribution.error}`,
                    ephemeral: true
                });
            }

            // Check if this was a simulated transaction due to insufficient funds
            const isSimulated = distribution.txHash && distribution.txHash.includes('simulated');
            if (isSimulated && distribution.message.includes('insufficient')) {
                const embed = new EmbedBuilder()
                    .setTitle('⚠️ Treasury Funding Required')
                    .setDescription('The daily reward was simulated because the treasury wallet needs Vexium tokens.')
                    .addFields(
                        { name: '🏦 Treasury Wallet', value: `\`${process.env.TREASURY_WALLET_ADDRESS}\``, inline: false },
                        { name: '💰 Required', value: `${distribution.netAmount} Vexium tokens`, inline: true },
                        { name: '💡 Solution', value: 'Transfer Vexium tokens to the treasury wallet to enable real distributions', inline: false }
                    )
                    .setColor('#ff9900')
                    .setTimestamp();
                
                return await interaction.reply({ embeds: [embed] });
            }

            // Update wallet with daily claim data
            await storage.updateWallet(user.id, {
                lastDailyClaim: now,
                dailyStreak: newStreak
            });

            // Update onboarding progress to step 2 (unlock work)
            const onboardingProgress = await storage.getOnboardingProgress(user.id);
            if (onboardingProgress && onboardingProgress.currentStep === 1) {
                await storage.updateOnboardingProgress(user.id, {
                    currentStep: 2
                });
            }
            
            // Create success embed
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            const celebrationEmoji = interaction.client.emojiManager?.get('Tada_Purple') || '🎉';
            const coinEmoji = interaction.client.emojiManager?.get('GD_SecretCoinSpin') || '💰';
            const streakEmoji = interaction.client.emojiManager?.get('red_fire') || '🔥';
            const sparkleEmoji = interaction.client.emojiManager?.get('Tada_Purple') || '✨';
            const walletEmoji = interaction.client.emojiManager?.get('moneybag') || '💼';
            
            // Initialize enhanced visual design system
            const design = new VisualDesignSystem(interaction.client.emojiManager);
            
            // Create premium daily reward card with enhanced visuals
            const rewardData = {
                baseReward: tokenManager.usdToTokens(baseUsdReward),
                streakBonus: tokenManager.usdToTokens(streakBonusUsd),
                totalEarned: distribution.netAmount,
                streak: newStreak,
                newBalance: distribution.newBalance,
                nextClaim: tomorrow.getTime()
            };

            const embed = design.createDailyRewardCard(interaction.user, rewardData);

            // Add transaction info if real distribution occurred
            if (distribution.txHash && !distribution.txHash.startsWith('simulated_')) {
                embed.addFields({
                    name: '🔗 Transaction', 
                    value: `[View on Solscan](${distribution.explorerUrl})`,
                    inline: false
                });
            }
            
            // Add next command guidance
            embed.addFields({
                name: '🎯 Next Command', 
                value: 'Use `,work` to claim work rewards!',
                inline: false
            });

            // Apply fade-in animation with fallback
            const animationManager = interaction.client && interaction.client.animationManager;
            try {
                if (animationManager && animationManager.supportsAnimations && animationManager.supportsAnimations(interaction)) {
                    // Show loading animation first
                    const loadingEmbed = animationManager.createLoadingEmbed('Claiming Daily Reward', 'Processing your daily claim...');
                    await animationManager.sendMessage(interaction, { embeds: [loadingEmbed] });
                    
                    // Wait for effect
                    await animationManager.sleep(700);
                    
                    // Show final result
                    await animationManager.editMessage(interaction, { embeds: [embed] });
                } else {
                    // Fallback - send directly without animation
                    throw new Error('Animation not supported, using fallback');
                }
            } catch (animationError) {
                // Direct fallback for any animation issues
                console.log('Animation failed, using direct response:', animationError.message);
                if (interaction.reply) {
                    await interaction.reply({ embeds: [embed] });
                } else if (interaction.channel) {
                    await interaction.channel.send({ embeds: [embed] });
                }
            }

            // Complete onboarding step if applicable
            if (interaction.client.onboardingService) {
                const stepResult = await interaction.client.onboardingService.completeStep(interaction.user.id, 'daily_reward');
                
                // Show badge celebration if earned for first time
                if (stepResult && stepResult.success && stepResult.badge) {
                    setTimeout(async () => {
                        // Create confetti celebration for badge achievement
                        if (interaction.client.confettiCannon) {
                            const confettiEmbed = await interaction.client.confettiCannon.createConfettiEffect(
                                '🎉 Badge Earned!',
                                `**${stepResult.badge.emoji} ${stepResult.badge.name}**\n${stepResult.badge.description}`,
                                'premium',
                                1.5,
                                interaction.user,
                                stepResult.badge.emoji
                            );
                            
                            confettiEmbed.addFields(
                                { name: '🎁 Onboarding Reward', value: `+${stepResult.reward} Vexium tokens`, inline: true },
                                { name: '🏆 Progress', value: 'Keep completing steps to earn more badges!', inline: true }
                            );
                            
                            await interaction.followUp({ embeds: [confettiEmbed] });
                        } else {
                            // Fallback to regular badge embed
                            const badgeEmbed = new EmbedBuilder()
                                .setTitle('🎉 Badge Earned!')
                                .setDescription(`**${stepResult.badge.emoji} ${stepResult.badge.name}**\n${stepResult.badge.description}`)
                                .addFields(
                                    { name: '🎁 Onboarding Reward', value: `+${stepResult.reward} Vexium tokens`, inline: true },
                                    { name: '🏆 Progress', value: 'Keep completing steps to earn more badges!', inline: true }
                                )
                                .setColor('#ffd700')
                                .setTimestamp();
                            
                            await interaction.followUp({ embeds: [badgeEmbed] });
                        }
                    }, 2000);
                }
            }
            
            // Trigger sparkle effects for first-time milestones
            if (interaction.client.sparkleEffects) {
                const { storage } = require('../server/storage');
                
                // Check for first daily claim milestone
                const isFirstDaily = await interaction.client.sparkleEffects.checkFirstTimeMilestone(
                    interaction.user.id, 
                    'first_daily', 
                    storage
                );
                
                if (isFirstDaily) {
                    await interaction.client.sparkleEffects.triggerMilestoneSparkle(
                        interaction, 
                        'first_daily', 
                        { reward: `${totalUsdReward.toFixed(2)} USD (${totalReward.toFixed(2)} Vexium)` },
                        storage
                    );
                }
                
                // Check for streak milestones
                if (user.dailyStreak === 7) {
                    await interaction.client.sparkleEffects.triggerMilestoneSparkle(
                        interaction, 
                        'streak_7', 
                        { reward: `7-day streak bonus!` },
                        storage
                    );
                } else if (user.dailyStreak === 30) {
                    await interaction.client.sparkleEffects.triggerMilestoneSparkle(
                        interaction, 
                        'streak_30', 
                        { reward: `30-day streak bonus!` },
                        storage
                    );
                }
            }

        } catch (error) {
            console.error('Error in daily command:', error);
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({
                        content: '❌ An error occurred while claiming your daily reward. Please try again.',
                        ephemeral: true
                    });
                } else {
                    await interaction.reply({
                        content: '❌ An error occurred while claiming your daily reward. Please try again.',
                        ephemeral: true
                    });
                }
            } catch (followUpError) {
                console.error('Error sending error message:', followUpError);
            }
        }
    }
};