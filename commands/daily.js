const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const NumberFormatter = require('../utils/numberFormatter');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');
const xpService = require('../services/xpService');
const VitalityService = require('../utils/vitality/VitalityService');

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

            // Calculate daily reward using dynamic scaling system
            const tokenManager = interaction.client.tokenManager;
            const baseUsdReward = tokenManager.BASE_USD_REWARDS.DAILY; // $0.50 base
            const streakBonusUsd = Math.min(currentStreak * 0.05, 2.50); // Max $2.50 bonus
            const totalBaseUsdReward = baseUsdReward + streakBonusUsd;
            
            // Apply dynamic scaling based on token price
            const scaledUsdReward = tokenManager.getScaledReward(totalBaseUsdReward);
            
            // Apply player class benefits
            const playerClassService = interaction.client.playerClassService;
            const currentBalance = parseFloat(wallet.balance || '0');
            const playerClass = playerClassService.getPlayerClass(currentBalance);
            
            // Apply class daily claim bonus
            const classBonusReward = playerClassService.applyClassBenefit(
                scaledUsdReward, 'dailyClaimBonus', currentBalance
            );
            
            // Get scaling and class information for display
            const rewardInfo = tokenManager.getRewardInfo(totalBaseUsdReward);
            const classBonus = ((classBonusReward - scaledUsdReward) / scaledUsdReward) * 100;
            
            // Calculate new streak
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const newStreak = (lastClaim && lastClaim >= yesterday) ? currentStreak + 1 : 1;

            // Distribute real tokens using class bonus amount
            const distribution = await tokenManager.addTokens(
                interaction.user.id,
                classBonusReward,
                `Daily reward claim - Day ${newStreak} (${playerClass.name} ${playerClass.emoji})`,
                'daily_reward'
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

            // After successful daily claim, guide user to next step with scaling info
            const nextStepEmbed = new EmbedBuilder()
                .setTitle('🎯 Next Step: Earn More Tokens!')
                .setDescription('Great job claiming your daily reward! Ready to earn even more?')
                .addFields([
                    {
                        name: '💼 Work Commands Available',
                        value: '• `,work` - Choose from 5 different jobs\n• Earn $0.15-$0.50 per job (scaled by price)\n• Different cooldowns for each activity',
                        inline: false
                    },
                    {
                        name: '⚖️ Smart Economy',
                        value: `Rewards auto-adjust to token price ($${rewardInfo.currentPrice.toFixed(6)}) for balanced economy`,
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
            
            // Send the next step guidance as an immediate follow-up
            try {
                await interaction.followUp({ 
                    embeds: [nextStepEmbed],
                    flags: 64 
                });
            } catch (error) {
                console.log('Next step guidance failed:', error.message);
            }

            // Update wallet with daily claim data
            await storage.updateWallet(user.id, {
                lastDailyClaim: now,
                dailyStreak: newStreak
            });

            // Award XP for daily claim with streak bonus
            let xpResult = null;
            try {
                // Calculate streak tier (0-6 based on streak days)
                const streakTier = Math.min(Math.floor(newStreak / 7), 6);
                const dailyXp = xpService.getDailyXP(streakTier);
                
                // Check for vitality debuffs - if any vital is ≤10%, halve XP
                let vitalDebuffs = 1.0;
                try {
                    const vitals = await VitalityService.get(user.id);
                    if (vitals) {
                        const { hunger = 100, thirst = 100, sleep = 100, hygiene = 100, mental = 100 } = vitals;
                        const hasLowVital = hunger <= 10 || thirst <= 10 || sleep <= 10 || hygiene <= 10 || mental <= 10;
                        if (hasLowVital) {
                            vitalDebuffs = 0.5; // Halve XP if any vital is critically low
                        }
                    }
                } catch (vitalError) {
                    console.error('Failed to check vitals for XP debuff:', vitalError);
                    // Continue with no debuff if vitals can't be checked
                }
                
                xpResult = await xpService.awardXP({
                    userId: user.id,
                    source: 'daily',
                    deltas: {
                        skill: 0,
                        financial: 0,
                        lifestyle: dailyXp,
                        affinity: 0
                    },
                    vitalDebuffs,
                    metadata: {
                        streakDay: newStreak,
                        streakTier,
                        classBonusReward,
                        vitalDebuffsApplied: vitalDebuffs < 1.0
                    }
                });
            } catch (xpError) {
                console.error('Daily XP award failed:', xpError);
                // Continue even if XP fails
            }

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

            // Add reward details with consistent scaling information
            const scalingInfo = rewardInfo.reductionPercent > 0 
                ? ` (${rewardInfo.reductionPercent}% scaling applied)`
                : '';
            
            // Calculate scaled individual components for consistent display
            const scaledBaseReward = tokenManager.getScaledReward(baseUsdReward);
            const scaledStreakBonus = tokenManager.getScaledReward(streakBonusUsd);
            const scaledBaseTokens = tokenManager.usdToTokens(scaledBaseReward);
            const scaledStreakTokens = tokenManager.usdToTokens(scaledStreakBonus);
            
            // Add class bonus info to scaling display
            const classBonusInfo = classBonus > 0 
                ? ` (+${classBonus.toFixed(1)}% class bonus)`
                : '';
            
            embed.addFields(
                { name: `${playerClass.emoji} Player Class`, value: `**${playerClass.name}**\n${playerClass.description}`, inline: true },
                { name: `${design.emojis.token} Base Reward${scalingInfo}`, value: `${design.formatNumber(scaledBaseTokens)} Vexium`, inline: true },
                { name: `${design.emojis.streak} Streak Bonus${scalingInfo}`, value: `${design.formatNumber(scaledStreakTokens)} Vexium`, inline: true },
                { name: `${design.emojis.money} Total Earned${classBonusInfo}`, value: `${design.formatNumber(distribution.netAmount)} Vexium`, inline: true },
                { name: `${design.emojis.streak} Current Streak`, value: `${newStreak} days`, inline: true },
                { name: `${design.emojis.wallet} New Balance`, value: `${design.formatNumber(distribution.newBalance)} Vexium`, inline: true }
            );
            
            // Add XP gains if XP was awarded
            if (xpResult && xpResult.awarded) {
                const totalXpGained = xpResult.awarded.skill + xpResult.awarded.financial + 
                                     xpResult.awarded.lifestyle + xpResult.awarded.affinity;
                
                embed.addFields({
                    name: '⭐ XP Gained',
                    value: `+${totalXpGained} Lifestyle XP`,
                    inline: true
                });

                // Show level up notification if leveled up
                if (xpResult.leveledUp) {
                    embed.addFields({
                        name: '🎉 LEVEL UP!',
                        value: `Level ${xpResult.oldLevel} → **Level ${xpResult.newLevel}**\n${xpResult.perksGranted.map(p => p.description).join('\n')}`,
                        inline: false
                    });
                    embed.setColor('#ffd700'); // Gold for level up
                }
            }
            
            // Add class progression info if close to next tier
            if (playerClass.progressToNext.nextClass && playerClass.progressToNext.progressPercent > 75) {
                const nextClass = playerClass.progressToNext.nextClass;
                embed.addFields({
                    name: '🚀 Class Progression',
                    value: `You're ${(100 - playerClass.progressToNext.progressPercent).toFixed(1)}% away from ${nextClass.emoji} **${nextClass.name}** class!\nNeed ${design.formatNumber(playerClass.progressToNext.tokensNeeded)} more Vexium`,
                    inline: false
                });
            }
            
            // Add class benefits info
            if (playerClass.benefits.dailyClaimBonus > 0) {
                embed.addFields({
                    name: `${playerClass.emoji} Class Benefits Active`,
                    value: `• Daily Bonus: +${(playerClass.benefits.dailyClaimBonus * 100).toFixed(0)}%\n• Work Cooldown: -${(playerClass.benefits.workCooldownReduction * 100).toFixed(0)}%\n• Transaction Fees: -${(playerClass.benefits.transactionFeeDiscount * 100).toFixed(0)}%`,
                    inline: false
                });
            }
            
            // Add scaling explanation if scaling was applied
            if (rewardInfo.reductionPercent > 0) {
                embed.addFields({
                    name: '⚖️ Economic Scaling',
                    value: `Rewards scaled down by ${rewardInfo.reductionPercent}% due to higher token price ($${distribution.capturedPrice.toFixed(6)}). This maintains economic balance as the token value increases.`,
                    inline: false
                });
            }
            
            // Add off-chain accrual notice if applicable
            if (distribution.isOffChain) {
                embed.addFields({
                    name: '🔗 Wallet Linking Required',
                    value: 'Your tokens are stored off-chain. Use `/linkwallet` to link your Phantom wallet and claim them on-chain!',
                    inline: false
                });
            }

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
                        try {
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
                                
                                await interaction.followUp({ embeds: [nextStepEmbed] });
                            }
                        } catch (onboardingError) {
                            console.log('Onboarding guidance failed:', onboardingError.message);
                        }
                        
                        // Show badge if earned
                        if (stepResult.badge) {
                            try {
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
                            } catch (badgeError) {
                                console.log('Badge display failed:', badgeError.message);
                            }
                        }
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