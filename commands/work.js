const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');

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
                const noWalletEmbed = new EmbedBuilder()
                    .setTitle('🔗 Wallet Required')
                    .setDescription('You need to link your Phantom wallet to start working!')
                    .addFields(
                        { name: '💡 How to link', value: 'Type `,linkwallet` to get started', inline: false }
                    )
                    .setColor('#ff6b6b');
                
                return await interaction.reply({
                    embeds: [noWalletEmbed],
                    ephemeral: true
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

            // Apply fade-in animation with fallback
            const animationManager = interaction.client && interaction.client.animationManager;
            try {
                if (animationManager && animationManager.supportsAnimations && animationManager.supportsAnimations(interaction)) {
                    // Show loading animation first
                    const loadingEmbed = animationManager.createLoadingEmbed('Finding Work', 'Searching for available jobs...');
                    await animationManager.sendMessage(interaction, { embeds: [loadingEmbed] });
                    
                    // Wait for effect
                    await animationManager.sleep(800);
                    
                    // Show final result with buttons
                    await animationManager.editMessage(interaction, {
                        embeds: [embed],
                        components: [buttons]
                    });
                } else {
                    // Fallback - send directly without animation
                    throw new Error('Animation not supported, using fallback');
                }
            } catch (animationError) {
                // Direct fallback for any animation issues
                console.log('Animation failed, using direct response:', animationError.message);
                if (interaction.reply) {
                    await interaction.reply({
                        embeds: [embed],
                        components: [buttons]
                    });
                } else if (interaction.channel) {
                    await interaction.channel.send({
                        embeds: [embed],
                        components: [buttons]
                    });
                }
            }

        } catch (error) {
            console.error('Error in work command:', error);
            const errorMessage = {
                content: '❌ An error occurred while processing your work request.',
                ephemeral: true
            };
            
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(errorMessage);
            } else {
                await interaction.reply(errorMessage);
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
                    return await interaction.reply({
                        content: '❌ Invalid activity selected.',
                        ephemeral: true
                    });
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
                    
                    return await interaction.reply({
                        embeds: [noWalletEmbed],
                        ephemeral: true
                    });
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
                            { name: '⏱️ Time Left', value: `${hours}h ${minutes}m`, inline: true },
                            { name: '💡 Tip', value: 'Try a different job or come back later!', inline: true }
                        )
                        .setColor('#ffa500');
                    
                    return await interaction.reply({
                        embeds: [cooldownEmbed],
                        ephemeral: true
                    });
                }

                // Calculate reward
                const rewardData = activity.getTokenReward();
                const { usdAmount, tokenAmount } = rewardData;
                
                // Distribute real tokens
                const distribution = await tokenManager.addTokens(
                    interaction.user.id,
                    tokenAmount,
                    `Work reward - ${activity.name}`,
                    'work_reward',
                    usdAmount
                );
                
                if (!distribution.success) {
                    return await interaction.reply({
                        content: `❌ Failed to distribute tokens: ${distribution.error}`,
                        ephemeral: true
                    });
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
                        { name: '💳 New Balance', value: `${distribution.newBalance.toFixed(2)} Vexium`, inline: true },
                        { name: '🎯 Next Command', value: 'Use `,acc` to open bank account!', inline: true }
                    )
                    .setColor('#00ff00')
                    .setFooter({ text: 'Keep grinding! 💪' })
                    .setTimestamp();

                await interaction.update({
                    embeds: [successEmbed],
                    components: []
                });

                // Complete onboarding step if applicable
                if (interaction.client.onboardingService) {
                    const stepResult = await interaction.client.onboardingService.completeStep(interaction.user.id, 'work_experience');
                    
                    // Show badge celebration if earned for first time
                    if (stepResult && stepResult.success && stepResult.badge) {
                        setTimeout(async () => {
                            // Create confetti celebration for badge achievement
                            if (interaction.client.confettiCannon) {
                                const confettiEmbed = await interaction.client.confettiCannon.createConfettiEffect(
                                    '🎉 Badge Earned!',
                                    `**${stepResult.badge.emoji} ${stepResult.badge.name}**\n${stepResult.badge.description}`,
                                    'sparkle',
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
                
                // Trigger sparkle effects for first-time work milestone (only once ever)
                if (interaction.client.sparkleEffects) {
                    const { storage } = require('../server/storage');
                    
                    // Check if this is the user's first work command ever
                    const wallet = await storage.getWallet(user.id);
                    const hasWorkedBefore = wallet && wallet.lastWorkTimes && wallet.lastWorkTimes !== '{}';
                    
                    if (!hasWorkedBefore) {
                        await interaction.client.sparkleEffects.triggerMilestoneSparkle(
                            interaction, 
                            'first_work', 
                            { reward: `${usdAmount.toFixed(2)} USD (${tokenAmount.toFixed(2)} Vexium)` },
                            storage
                        );
                    }
                }
            }
            
        } catch (error) {
            console.error('Error handling work button:', error);
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({
                        content: '❌ An error occurred while processing your work.',
                        ephemeral: true
                    });
                } else {
                    await interaction.reply({
                        content: '❌ An error occurred while processing your work.',
                        ephemeral: true
                    });
                }
            } catch (followUpError) {
                console.error('Error sending error message:', followUpError);
            }
        }
    }
};