const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const NumberFormatter = require('../utils/numberFormatter');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('daily')
        .setDescription('Claim your daily Vexium tokens'),

    async execute(interaction) {
        try {
            const design = new UnifiedDesignSystem();
            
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

            // Get or create wallet (no longer requires linking for daily rewards)
            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                wallet = await storage.createWallet({
                    userId: user.id,
                    phantomAddress: null,
                    balance: '0',
                    isLinked: false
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
                        { name: `${sparkleEmoji} Current Streak`, value: `${currentStreak} days`, inline: true }
                    )
                    .setColor('#ffa500')
                    .setTimestamp();
                
                return await SafeInteractionHandler.safeReply(interaction, {
                    embeds: [cooldownEmbed],
                    flags: 64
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
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Failed to distribute tokens: ${distribution.error}`,
                    flags: 64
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
                
                return await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
            }

            // After successful daily claim, guide user to next step
            const nextStepEmbed = new EmbedBuilder()
                .setTitle('🎯 Next Step: Earn More Tokens!')
                .setDescription('Great job claiming your daily reward! Ready to earn even more?')
                .addFields([
                    {
                        name: '💼 Work Commands Available',
                        value: '• `,work` - Choose from 5 different jobs\n• Earn $0.15-$0.50 per job\n• Different cooldowns for each activity',
                        inline: false
                    },
                    {
                        name: '🚀 Quick Start',
                        value: 'Type `,work` now to see available jobs!',
                        inline: false
                    }
                ])
                .setColor('#00ff88')
                .setTimestamp();
            
            // Send the next step guidance as a follow-up after a delay
            setTimeout(async () => {
                try {
                    await interaction.followUp({ 
                        embeds: [nextStepEmbed],
                        flags: 64 
                    });
                } catch (error) {
                    // Ignore follow-up errors
                }
            }, 2000);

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
            
            // Create success embed using unified design system
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            const embed = design.createSuccessEmbed(
                'Daily Reward Claimed',
                'Your daily Vexium tokens have been successfully claimed!'
            );

            // Add reward details
            embed.addFields(
                { name: `${design.emojis.token} Base Reward`, value: `${design.formatNumber(tokenManager.usdToTokens(baseUsdReward))} Vexium`, inline: true },
                { name: `${design.emojis.streak} Streak Bonus`, value: `${design.formatNumber(tokenManager.usdToTokens(streakBonusUsd))} Vexium`, inline: true },
                { name: `${design.emojis.money} Total Earned`, value: `${design.formatNumber(distribution.netAmount)} Vexium`, inline: true },
                { name: `${design.emojis.streak} Current Streak`, value: `${newStreak} days`, inline: true },
                { name: `${design.emojis.wallet} New Balance`, value: `${design.formatNumber(distribution.newBalance)} Vexium`, inline: true },
                { name: `${design.emojis.level} Status`, value: design.getTierIndicator(distribution.newBalance), inline: true }
            );

            // Add transaction info if real distribution occurred
            if (distribution.txHash && !distribution.txHash.startsWith('simulated_')) {
                embed.addFields({
                    name: '🔗 Transaction', 
                    value: `[View on Solscan](${distribution.explorerUrl})`,
                    inline: false
                });
            }
            
            // Clean embed without tips

            // Send the daily reward success message directly
            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });

            // Complete onboarding step if applicable (simplified)
            if (interaction.client.onboardingService) {
                try {
                    const stepResult = await interaction.client.onboardingService.completeStep(interaction.user.id, 'daily_reward');
                    
                    // Show onboarding guidance after first daily reward
                    if (stepResult && stepResult.success) {
                        setTimeout(async () => {
                            // Check user's current onboarding step
                            const onboardingProgress = await storage.getOnboardingProgress(user.id);
                            const currentStep = onboardingProgress ? onboardingProgress.currentStep : 0;
                            
                            // Guide user to work command if this was their first daily
                            if (currentStep <= 2) {
                                const nextStepEmbed = new EmbedBuilder()
                                    .setTitle('🎉 Great Start!')
                                    .setDescription('You\'ve claimed your first daily reward! Now let\'s earn even more.')
                                    .addFields(
                                        { 
                                            name: '💼 Next Step: Work Command', 
                                            value: 'Use `/work` to earn additional Vexium tokens through jobs!', 
                                            inline: false 
                                        },
                                        { 
                                            name: '🏦 After That: Banking', 
                                            value: 'Use `/bank` to deposit tokens and earn daily interest!', 
                                            inline: false 
                                        },
                                        { 
                                            name: '📈 Pro Tip', 
                                            value: 'Banking gives you 2-6% daily interest on your deposits!', 
                                            inline: false 
                                        }
                                    )
                                    .setColor('#00ff00')
                                    .setTimestamp();
                                
                                if (interaction.followUp) {
                                    await interaction.followUp({ embeds: [nextStepEmbed] });
                                } else if (interaction.channel) {
                                    await interaction.channel.send({ embeds: [nextStepEmbed] });
                                }
                            }
                            
                            // Show badge if earned
                            if (stepResult.badge) {
                                const badgeEmbed = new EmbedBuilder()
                                    .setTitle('🎉 Badge Earned!')
                                    .setDescription(`**${stepResult.badge.emoji} ${stepResult.badge.name}**\n${stepResult.badge.description}`)
                                    .addFields(
                                        { name: '🎁 Onboarding Reward', value: `+${stepResult.reward} Vexium tokens`, inline: true },
                                        { name: '🏆 Progress', value: 'Keep completing steps to earn more badges!', inline: true }
                                    )
                                    .setColor('#ffd700')
                                    .setTimestamp();
                                
                                setTimeout(async () => {
                                    if (interaction.followUp) {
                                        await interaction.followUp({ embeds: [badgeEmbed] });
                                    } else if (interaction.channel) {
                                        await interaction.channel.send({ embeds: [badgeEmbed] });
                                    }
                                }, 1000);
                            }
                        }, 2000);
                    }
                } catch (onboardingError) {
                    console.log('Onboarding step completion failed:', onboardingError.message);
                }
            }

        } catch (error) {
            console.error('Error in daily command:', error);
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({
                        content: '❌ An error occurred while claiming your daily reward. Please try again.',
                        flags: 64
                    });
                } else {
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ An error occurred while claiming your daily reward. Please try again.',
                        flags: 64
                    });
                }
            } catch (followUpError) {
                console.error('Error sending error message:', followUpError);
            }
        }
    }
};