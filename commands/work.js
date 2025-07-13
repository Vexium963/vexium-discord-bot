const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

// Work activities with different rewards and cooldowns
const workActivities = [
    { name: 'Mining', reward: [50, 150], cooldown: 2 * 60 * 60 * 1000, emoji: '⛏️' }, // 2 hours
    { name: 'Trading', reward: [75, 200], cooldown: 3 * 60 * 60 * 1000, emoji: '📈' }, // 3 hours
    { name: 'Coding', reward: [100, 250], cooldown: 4 * 60 * 60 * 1000, emoji: '💻' }, // 4 hours
    { name: 'Staking', reward: [25, 75], cooldown: 1 * 60 * 60 * 1000, emoji: '🏦' }, // 1 hour
    { name: 'Farming', reward: [40, 120], cooldown: 90 * 60 * 1000, emoji: '🌾' }, // 1.5 hours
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
                const embed = new EmbedBuilder()
                    .setTitle('💼 Work Activities')
                    .setDescription('Choose an activity to start working and earning Vexium tokens!')
                    .setColor('#4a90e2')
                    .setTimestamp();

                workActivities.forEach(activity => {
                    const cooldownHours = activity.cooldown / (1000 * 60 * 60);
                    embed.addFields({
                        name: `${activity.emoji} ${activity.name}`,
                        value: `**Reward:** ${activity.reward[0]}-${activity.reward[1]} VXM\n**Cooldown:** ${cooldownHours}h`,
                        inline: true
                    });
                });

                embed.addFields({
                    name: '📝 How to Work',
                    value: 'Use `/work activity:[activity]` or `,work [activity]` to start working!',
                    inline: false
                });

                return await interaction.reply({ embeds: [embed] });
            }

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

            // Calculate random reward
            const reward = Math.floor(Math.random() * (activity.reward[1] - activity.reward[0] + 1)) + activity.reward[0];
            
            // Distribute real tokens to user's wallet
            const vexiumService = interaction.client.vexiumService;
            const distribution = await vexiumService.distributeTokens(wallet.phantomAddress, reward);
            
            if (!distribution.success) {
                return await interaction.reply({
                    content: `❌ Failed to distribute tokens: ${distribution.error}`,
                    ephemeral: true
                });
            }

            // Update wallet balance
            const newBalance = parseFloat(wallet.balance || '0') + reward;
            
            // Update work times
            lastWork[activityName] = now.toISOString();
            
            await storage.updateWallet(user.id, {
                balance: newBalance.toString(),
                lastWorkTimes: JSON.stringify(lastWork)
            });

            // Create transaction record
            await storage.createTransaction({
                toUserId: user.id,
                amount: reward.toString(),
                type: 'reward',
                status: 'completed',
                description: `Work reward - ${activity.name}`,
                reference: distribution.txHash || `work_${activityName}_${user.id}_${Date.now()}`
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
                    { name: '💰 Earned', value: `${reward} VXM`, inline: true },
                    { name: '💼 New Balance', value: `${newBalance.toFixed(2)} VXM`, inline: true },
                    { name: '⏰ Next Available', value: `<t:${Math.floor(nextAvailable.getTime() / 1000)}:R>`, inline: false }
                )
                .setColor('#00ff88')
                .setTimestamp()
                .setFooter({ text: 'Keep working to build your Vexium fortune!' });

            // Add transaction info if real distribution occurred
            if (distribution.txHash && !distribution.txHash.startsWith('simulated_')) {
                embed.addFields({
                    name: '🔗 Transaction', 
                    value: `[View on Solscan](${distribution.explorerUrl || `https://solscan.io/tx/${distribution.txHash}`})`,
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