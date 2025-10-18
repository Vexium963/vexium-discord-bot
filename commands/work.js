const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');
const xpService = require('../services/xpService');
const VitalityService = require('../utils/vitality/VitalityService');

// Work activities with USD-based rewards and cooldowns
const getWorkActivities = (tokenManager, emojiManager) => [
    { 
        name: 'Mining', 
        usdReward: [0.20, 0.30], 
        cooldown: 2 * 60 * 60 * 1000, 
        emoji: '⛏️',
        description: 'Mine digital gold in the blockchain',
        getTokenReward: () => {
            const usdAmount = 0.20 + Math.random() * 0.10;
            return { usdAmount, tokenAmount: tokenManager.usdToTokens(usdAmount) };
        }
    },
    { 
        name: 'Trading', 
        usdReward: [0.25, 0.40], 
        cooldown: 3 * 60 * 60 * 1000, 
        emoji: '📈',
        description: 'Make profitable trades in the market',
        getTokenReward: () => {
            const usdAmount = 0.25 + Math.random() * 0.15;
            return { usdAmount, tokenAmount: tokenManager.usdToTokens(usdAmount) };
        }
    },
    { 
        name: 'Coding', 
        usdReward: [0.35, 0.50], 
        cooldown: 4 * 60 * 60 * 1000, 
        emoji: '💻',
        description: 'Write code and build applications',
        getTokenReward: () => {
            const usdAmount = 0.35 + Math.random() * 0.15;
            return { usdAmount, tokenAmount: tokenManager.usdToTokens(usdAmount) };
        }
    },
    { 
        name: 'Staking', 
        usdReward: [0.15, 0.25], 
        cooldown: 1 * 60 * 60 * 1000, 
        emoji: '🏦',
        description: 'Validate transactions and earn rewards',
        getTokenReward: () => {
            const usdAmount = 0.15 + Math.random() * 0.10;
            return { usdAmount, tokenAmount: tokenManager.usdToTokens(usdAmount) };
        }
    },
    { 
        name: 'Farming', 
        usdReward: [0.20, 0.35], 
        cooldown: 90 * 60 * 1000, 
        emoji: '🌾',
        description: 'Harvest tokens from DeFi protocols',
        getTokenReward: () => {
            const usdAmount = 0.20 + Math.random() * 0.15;
            return { usdAmount, tokenAmount: tokenManager.usdToTokens(usdAmount) };
        }
    }
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('work')
        .setDescription('💼 Work to earn Vexium - Choose from various jobs!'),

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
                const design = new UnifiedDesignSystem();
                const noWalletEmbed = design.createWarningEmbed(
                    'Wallet Required',
                    'You need to link your Phantom wallet to start working!'
                );
                
                noWalletEmbed.addFields(
                    { name: `${design.emojis.link} How to link`, value: 'Type `,linkwallet` to get started', inline: false }
                );
                
                return await SafeInteractionHandler.safeReply(interaction, {
                    embeds: [noWalletEmbed],
                    flags: 64
                });
            }

            const tokenManager = interaction.client.tokenManager;
            const workActivities = getWorkActivities(tokenManager, interaction.client.emojiManager);
            
            // Show interactive job selection
            const currentPage = 0;
            const currentJob = workActivities[currentPage];
            
            const workEmoji = interaction.client.emojiManager?.get('MoneySoaring') || '💼';
            const starEmoji = interaction.client.emojiManager?.get('SparkleStars') || '🌟';
            const coinEmoji = interaction.client.emojiManager?.get('Cash') || '💰';
            const chartEmoji = interaction.client.emojiManager?.get('StocksPepe') || '📊';
            
            const embed = new EmbedBuilder()
                .setTitle(`${workEmoji} Choose Your Work`)
                .setDescription(`${starEmoji} **${currentJob.name}** ${currentJob.emoji}\n\n${currentJob.description}`)
                .addFields(
                    { name: `${coinEmoji} Reward`, value: `${tokenManager.usdToTokens(currentJob.usdReward[0]).toFixed(0)} - ${tokenManager.usdToTokens(currentJob.usdReward[1]).toFixed(0)} Vexium`, inline: true },
                    { name: '⏰ Cooldown', value: `${Math.round(currentJob.cooldown / (60 * 60 * 1000))}h`, inline: true },
                    { name: `${chartEmoji} Page`, value: `${currentPage + 1} / ${workActivities.length}`, inline: true }
                )
                .setColor('#4a90e2')
                .setFooter({ text: 'Use buttons to browse jobs and select one!' })
                .setTimestamp();

            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`work_prev_${currentPage}`)
                        .setLabel('◀️ Previous')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(currentPage === 0),
                    new ButtonBuilder()
                        .setCustomId(`work_select_${currentJob.name.toLowerCase()}_${currentPage}`)
                        .setLabel(`${currentJob.emoji} Work Here!`)
                        .setStyle(ButtonStyle.Success),
                    new ButtonBuilder()
                        .setCustomId(`work_next_${currentPage}`)
                        .setLabel('Next ▶️')
                        .setStyle(ButtonStyle.Secondary)
                        .setDisabled(currentPage === workActivities.length - 1)
                );

            // Send response only if not already replied
            if (!interaction.replied && !interaction.deferred) {
                await SafeInteractionHandler.safeReply(interaction, {
                    embeds: [embed],
                    components: [buttons]
                });
            }

        } catch (error) {
            console.error('Error in work command:', error);
            
            // Only send error response if interaction hasn't been handled
            if (!interaction.replied && !interaction.deferred) {
                try {
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ An error occurred while processing your work request.',
                        flags: 64
                    });
                } catch (replyError) {
                    console.error('Failed to send error reply:', replyError);
                }
            }
        }
    },

    async handleWorkButton(interaction) {
        const [action, param1, param2] = interaction.customId.split('_').slice(1);
        
        try {
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }

            const tokenManager = interaction.client.tokenManager;
            const workActivities = getWorkActivities(tokenManager, interaction.client.emojiManager);
            
            if (action === 'prev' || action === 'next') {
                const currentPage = parseInt(param1);
                const newPage = action === 'prev' ? currentPage - 1 : currentPage + 1;
                
                if (newPage < 0 || newPage >= workActivities.length) return;
                
                const currentJob = workActivities[newPage];
                
                const workEmoji = interaction.client.emojiManager?.get('MoneySoaring') || '💼';
                const starEmoji = interaction.client.emojiManager?.get('SparkleStars') || '🌟';
                const rewardEmoji = interaction.client.emojiManager?.get('GD_UserCoinSpin') || '💰';
                const chartEmoji = interaction.client.emojiManager?.get('StocksPepe') || '📊';
                
                const embed = new EmbedBuilder()
                    .setTitle(`${workEmoji} Choose Your Work`)
                    .setDescription(`${starEmoji} **${currentJob.name}** ${currentJob.emoji}\n\n${currentJob.description}`)
                    .addFields(
                        { name: `${rewardEmoji} Reward`, value: `${tokenManager.usdToTokens(currentJob.usdReward[0]).toFixed(0)} - ${tokenManager.usdToTokens(currentJob.usdReward[1]).toFixed(0)} Vexium`, inline: true },
                        { name: '⏰ Cooldown', value: `${Math.round(currentJob.cooldown / (60 * 60 * 1000))}h`, inline: true },
                        { name: `${chartEmoji} Page`, value: `${newPage + 1} / ${workActivities.length}`, inline: true }
                    )
                    .setColor('#4a90e2')
                    .setFooter({ text: 'Use buttons to browse jobs and select one!' })
                    .setTimestamp();

                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId(`work_prev_${newPage}`)
                            .setLabel('◀️ Previous')
                            .setStyle(ButtonStyle.Secondary)
                            .setDisabled(newPage === 0),
                        new ButtonBuilder()
                            .setCustomId(`work_select_${currentJob.name.toLowerCase()}_${newPage}`)
                            .setLabel(`${currentJob.emoji} Work Here!`)
                            .setStyle(ButtonStyle.Success),
                        new ButtonBuilder()
                            .setCustomId(`work_next_${newPage}`)
                            .setLabel('Next ▶️')
                            .setStyle(ButtonStyle.Secondary)
                            .setDisabled(newPage === workActivities.length - 1)
                    );

                await interaction.update({
                    embeds: [embed],
                    components: [buttons]
                });
                
            } else if (action === 'select') {
                const activityName = param1;
                const activity = workActivities.find(a => a.name.toLowerCase() === activityName);
                
                if (!activity) {
                    if (!interaction.replied && !interaction.deferred) {
                        return await SafeInteractionHandler.safeReply(interaction, {
                            content: '❌ Invalid activity selected.',
                            flags: 64
                        });
                    }
                    return;
                }

                // Check if user has a linked wallet
                const wallet = await storage.getWallet(user.id);
                if (!wallet || !wallet.isLinked || !wallet.phantomAddress) {
                    const noWalletEmbed = new EmbedBuilder()
                        .setTitle('🔗 Wallet Required')
                        .setDescription('You need to link your Phantom wallet to start working!')
                        .addFields(
                            { name: '💡 How to link', value: 'Type `,linkwallet` to get started', inline: false }
                        )
                        .setColor('#ff6b6b');
                    
                    if (!interaction.replied && !interaction.deferred) {
                        return await SafeInteractionHandler.safeReply(interaction, {
                            embeds: [noWalletEmbed],
                            flags: 64
                        });
                    }
                    return;
                }

                // Check cooldown
                const lastWork = wallet.lastWorkTimes ? JSON.parse(wallet.lastWorkTimes) : {};
                const lastWorkTime = lastWork[activityName] ? new Date(lastWork[activityName]) : null;
                const now = new Date();
                
                if (lastWorkTime && (now - lastWorkTime) < activity.cooldown) {
                    const timeLeft = activity.cooldown - (now - lastWorkTime);
                    const hours = Math.floor(timeLeft / (1000 * 60 * 60));
                    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
                    
                    const cooldownEmbed = new EmbedBuilder()
                        .setTitle('⏰ Still On Cooldown')
                        .setDescription(`You're still recovering from ${activity.name}!`)
                        .addFields(
                            { name: '⏱️ Time Left', value: `${hours}h ${minutes}m`, inline: true }
                        )
                        .setColor('#ffa500');
                    
                    if (!interaction.replied && !interaction.deferred) {
                        return await SafeInteractionHandler.safeReply(interaction, {
                            embeds: [cooldownEmbed],
                            flags: 64
                        });
                    }
                    return;
                }

                // Calculate reward
                const rewardData = activity.getTokenReward();
                let { usdAmount, tokenAmount } = rewardData;
                
                // Apply jewelry work bonus
                const JewelryBonusService = require('../utils/jewelryBonuses');
                const jewelryBonuses = await JewelryBonusService.getJewelryBonuses(user.id);
                if (jewelryBonuses.work > 0) {
                    const workMultiplier = 1 + (jewelryBonuses.work / 100);
                    usdAmount = usdAmount * workMultiplier;
                    tokenAmount = tokenAmount * workMultiplier;
                }
                
                // Distribute real tokens using scaled USD amount only
                const scaledUsdAmount = tokenManager.getScaledReward(usdAmount);
                const distribution = await tokenManager.addTokens(
                    interaction.user.id,
                    scaledUsdAmount,
                    `Work reward - ${activity.name}`,
                    'work_reward'
                );
                
                if (!distribution.success) {
                    if (!interaction.replied && !interaction.deferred) {
                        return await SafeInteractionHandler.safeReply(interaction, {
                            content: `❌ Failed to distribute tokens: ${distribution.error}`,
                            flags: 64
                        });
                    }
                    return;
                }

                // Update work times
                lastWork[activityName] = now.toISOString();
                await storage.updateWallet(user.id, {
                    lastWorkTimes: JSON.stringify(lastWork)
                });
                
                // Update onboarding progress to step 3 (unlock banking)
                const onboardingProgress = await storage.getOnboardingProgress(user.id);
                if (onboardingProgress && onboardingProgress.currentStep === 2) {
                    await storage.updateOnboardingProgress(user.id, {
                        currentStep: 3
                    });
                }

                // Create transaction record
                await storage.createTransaction({
                    fromUserId: null,
                    toUserId: user.id,
                    amount: tokenAmount.toString(),
                    type: 'work_reward',
                    description: `Work reward - ${activity.name}`,
                    status: 'completed'
                });

                // Award XP for work (with vital debuffs if applicable)
                let xpResult = null;
                try {
                    const profile = await xpService.getProfile(user.id);
                    const workXp = xpService.getWorkXP(profile.level);
                    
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
                        source: 'work',
                        deltas: {
                            skill: workXp,
                            financial: 0,
                            lifestyle: 0,
                            affinity: 0
                        },
                        vitalDebuffs,
                        metadata: {
                            jobType: activityName,
                            usdAmount,
                            tokenAmount,
                            vitalDebuffsApplied: vitalDebuffs < 1.0
                        }
                    });
                } catch (xpError) {
                    console.error('XP award failed:', xpError);
                    // Continue even if XP fails
                }

                // Success messages
                const workMessages = {
                    mining: ['🎯 You struck digital gold!', '💎 Found precious tokens in the blockchain!', '⚡ The mining rig was profitable today!'],
                    trading: ['📊 Your trades were profitable!', '🎯 Perfect market timing!', '💹 Smart trading decisions paid off!'],
                    coding: ['🚀 Your code deployed successfully!', '✅ Bug-free implementation achieved!', '💻 The client loved your work!'],
                    staking: ['🏦 Validation rewards earned!', '💰 Passive income generated!', '🔐 Your stake secured the network!'],
                    farming: ['🌾 Harvest was bountiful!', '🚜 DeFi protocols yielded well!', '🌱 Your farming strategy worked!']
                };

                const randomMessage = workMessages[activityName.toLowerCase()][Math.floor(Math.random() * workMessages[activityName.toLowerCase()].length)];

                // Success embed
                const successEmbed = new EmbedBuilder()
                    .setTitle(`${activity.emoji} Work Complete!`)
                    .setDescription(randomMessage)
                    .addFields(
                        { name: '💰 Earned', value: `${tokenAmount.toFixed(2)} Vexium`, inline: true },
                        { name: '💳 New Balance', value: `${distribution.newBalance.toFixed(2)} Vexium`, inline: true }
                    )
                    .setColor('#00ff00')
                    .setTimestamp();

                // Add XP gains if XP was awarded
                if (xpResult && xpResult.awarded) {
                    const totalXpGained = xpResult.awarded.skill + xpResult.awarded.financial + 
                                         xpResult.awarded.lifestyle + xpResult.awarded.affinity;
                    
                    successEmbed.addFields({
                        name: '⭐ XP Gained',
                        value: `+${totalXpGained} Skill XP`,
                        inline: true
                    });

                    // Show level up notification if leveled up
                    if (xpResult.leveledUp) {
                        successEmbed.addFields({
                            name: '🎉 LEVEL UP!',
                            value: `Level ${xpResult.oldLevel} → **Level ${xpResult.newLevel}**\n${xpResult.perksGranted.map(p => p.description).join('\n')}`,
                            inline: false
                        });
                        successEmbed.setColor('#ffd700'); // Gold for level up
                    }
                }

                // Add jewelry bonus indicator if active
                if (jewelryBonuses.work > 0) {
                    successEmbed.addFields({
                        name: '✨ Jewelry Bonus Active',
                        value: `+${jewelryBonuses.work}% work payout boost applied!`,
                        inline: false
                    });
                }

                if (!interaction.replied && !interaction.deferred) {
                    await SafeInteractionHandler.safeReply(interaction, {
                        embeds: [successEmbed],
                        components: []
                    });
                } else {
                    await interaction.update({
                        embeds: [successEmbed],
                        components: []
                    });
                }

                // Complete onboarding step if applicable
                if (interaction.client.onboardingService) {
                    try {
                        const stepResult = await interaction.client.onboardingService.completeStep(interaction.user.id, 'work_experience');
                        
                        // Show badge celebration if earned for first time
                        if (stepResult && stepResult.success && stepResult.badge) {
                            setTimeout(async () => {
                                try {
                                    // Simple badge notification without confetti
                                    const badgeEmbed = new EmbedBuilder()
                                        .setTitle('🎉 Badge Earned!')
                                        .setDescription(`**${stepResult.badge.emoji} ${stepResult.badge.name}**\n${stepResult.badge.description}`)
                                        .addFields(
                                            { name: '🎁 Onboarding Reward', value: `+${stepResult.reward} Vexium tokens`, inline: true },
                                            { name: '🏆 Progress', value: 'Keep completing steps to earn more badges!', inline: true }
                                        )
                                        .setColor('#ffd700')
                                        .setTimestamp();
                                    
                                    // Send badge notification to channel instead of followUp
                                    if (interaction.channel) {
                                        await interaction.channel.send({ embeds: [badgeEmbed] });
                                    }
                                } catch (badgeError) {
                                    console.log('Badge notification failed:', badgeError.message);
                                }
                            }, 2000);
                        }
                    } catch (onboardingError) {
                        console.log('Onboarding step completion failed:', onboardingError.message);
                    }
                }
                
                // Remove sparkle effects to prevent duplicate interactions
            }
            
        } catch (error) {
            console.error('Error handling work button:', error);
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({
                        content: '❌ An error occurred while processing your work.',
                        flags: 64
                    });
                } else {
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ An error occurred while processing your work.',
                        flags: 64
                    });
                }
            } catch (followUpError) {
                console.error('Error sending error message:', followUpError);
            }
        }
    }
};