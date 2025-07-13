const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

// Work activities with USD-based rewards and cooldowns
const getWorkActivities = (tokenManager) => [
    { 
        name: 'Mining', 
        usdReward: [0.20, 0.30], 
        cooldown: 2 * 60 * 60 * 1000, 
        emoji: '⛏️',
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
        getTokenReward: () => {
            const usdAmount = 0.20 + Math.random() * 0.15;
            return { usdAmount, tokenAmount: tokenManager.usdToTokens(usdAmount) };
        }
    }
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('work')
        .setDescription('Work to earn Vexium tokens')
        .addStringOption(option =>
            option.setName('activity')
                .setDescription('Choose your work activity')
                .setRequired(false)
                .addChoices(
                    { name: '⛏️ Mining (50-150 VXM, 2h cooldown)', value: 'mining' },
                    { name: '📈 Trading (75-200 VXM, 3h cooldown)', value: 'trading' },
                    { name: '💻 Coding (100-250 VXM, 4h cooldown)', value: 'coding' },
                    { name: '🏦 Staking (25-75 VXM, 1h cooldown)', value: 'staking' },
                    { name: '🌾 Farming (40-120 VXM, 1.5h cooldown)', value: 'farming' }
                )
        ),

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
                return await interaction.reply({
                    content: '❌ You need to link your Phantom wallet first to work and earn tokens. Use `,linkwallet` to get started.',
                    ephemeral: true
                });
            }

            const activityName = interaction.options.getString('activity');
            
            // If no activity specified, show available activities
            if (!activityName) {
                const tokenManager = interaction.client.tokenManager;
                const workActivities = getWorkActivities(tokenManager);
                
                const embed = new EmbedBuilder()
                    .setTitle('💼 Work Activities')
                    .setDescription('Choose an activity to start working and earning Vexium tokens!')
                    .setColor('#4a90e2')
                    .setTimestamp();

                workActivities.forEach(activity => {
                    const cooldownHours = activity.cooldown / (1000 * 60 * 60);
                    const minTokens = tokenManager.usdToTokens(activity.usdReward[0]);
                    const maxTokens = tokenManager.usdToTokens(activity.usdReward[1]);
                    
                    embed.addFields({
                        name: `${activity.emoji} ${activity.name}`,
                        value: `**Reward:** $${activity.usdReward[0].toFixed(2)}-$${activity.usdReward[1].toFixed(2)} (${minTokens}-${maxTokens} VXM)\n**Cooldown:** ${cooldownHours}h`,
                        inline: true
                    });
                });

                const priceInfo = tokenManager.getPriceInfo();
                embed.addFields({
                    name: '📝 How to Work',
                    value: 'Use `/work activity:[activity]` or `,work [activity]` to start working!',
                    inline: false
                }, {
                    name: '💱 Current Price',
                    value: `${priceInfo.formattedPrice}`,
                    inline: false
                });

                return await interaction.reply({ embeds: [embed] });
            }

            // Get token manager and work activities
            const tokenManager = interaction.client.tokenManager;
            const workActivities = getWorkActivities(tokenManager);
            
            // Find the selected activity
            const activity = workActivities.find(a => a.name.toLowerCase() === activityName.toLowerCase());
            if (!activity) {
                return await interaction.reply({
                    content: '❌ Invalid activity. Use `/work` to see available activities.',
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
                
                return await interaction.reply({
                    content: `❌ You're still recovering from ${activity.name}! Try again in ${hours}h ${minutes}m.`,
                    ephemeral: true
                });
            }

            // Calculate random USD reward and convert to tokens
            const rewardData = activity.getTokenReward();
            const { usdAmount, tokenAmount } = rewardData;
            
            // Distribute real tokens using token manager with USD amount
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

            // Work completion messages
            const workMessages = {
                mining: ['You struck digital gold!', 'Your pickaxe found precious tokens!', 'The mines were generous today!'],
                trading: ['Your trades were profitable!', 'Market timing was perfect!', 'You made some smart moves!'],
                coding: ['Your code compiled successfully!', 'Bug-free deployment achieved!', 'The client loved your work!'],
                staking: ['Your stake rewards came in!', 'Passive income generated!', 'Your tokens worked for you!'],
                farming: ['Your crops yielded well!', 'The harvest was bountiful!', 'Nature provided generously!']
            };

            const message = workMessages[activityName][Math.floor(Math.random() * workMessages[activityName].length)];
            const nextAvailable = new Date(now.getTime() + activity.cooldown);

            const embed = new EmbedBuilder()
                .setTitle(`${activity.emoji} Work Complete!`)
                .setDescription(message)
                .addFields(
                    { name: '💼 Activity', value: activity.name, inline: true },
                    { name: '💰 Earned', value: `$${usdAmount.toFixed(4)} (${distribution.netAmount} VXM)`, inline: true },
                    { name: '💼 New Balance', value: `${distribution.newBalance.toFixed(2)} VXM`, inline: true },
                    { name: '⏰ Next Available', value: `<t:${Math.floor(nextAvailable.getTime() / 1000)}:R>`, inline: false },
                    { name: '💱 Current Price', value: `${distribution.priceInfo.formattedPrice}`, inline: false }
                )
                .setColor('#00ff88')
                .setTimestamp()
                .setFooter({ text: 'Keep working to build your Vexium fortune!' });

            // Add transaction info if real distribution occurred
            if (distribution.txHash && !distribution.txHash.startsWith('simulated_')) {
                embed.addFields({
                    name: '🔗 Transaction', 
                    value: `[View on Solscan](${distribution.explorerUrl})`,
                    inline: false
                });
            }

            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in work command:', error);
            await interaction.reply({
                content: '❌ An error occurred while working. Please try again.',
                ephemeral: true
            });
        }
    }
};