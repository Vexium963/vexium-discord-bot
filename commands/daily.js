const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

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
                return await interaction.reply({
                    content: '❌ You need to link your Phantom wallet first to claim daily rewards. Use `,linkwallet` to get started.',
                    ephemeral: true
                });
            }

            // Check if user already claimed today
            const lastClaim = wallet.lastDailyClaim ? new Date(wallet.lastDailyClaim) : null;
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            
            if (lastClaim && lastClaim >= today) {
                const tomorrow = new Date(today);
                tomorrow.setDate(tomorrow.getDate() + 1);
                const timeUntilReset = tomorrow - now;
                const hours = Math.floor(timeUntilReset / (1000 * 60 * 60));
                const minutes = Math.floor((timeUntilReset % (1000 * 60 * 60)) / (1000 * 60));
                
                return await interaction.reply({
                    content: `❌ You've already claimed your daily reward today! Come back in ${hours}h ${minutes}m.`,
                    ephemeral: true
                });
            }

            // Calculate daily reward (base + streak bonus)
            const baseReward = 100;
            const currentStreak = wallet.dailyStreak || 0;
            const streakBonus = Math.min(currentStreak * 10, 500); // Max 500 bonus
            const totalReward = baseReward + streakBonus;
            
            // Calculate new streak
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            const newStreak = (lastClaim && lastClaim >= yesterday) ? currentStreak + 1 : 1;

            // Distribute real tokens to user's wallet
            const vexiumService = interaction.client.vexiumService;
            const distribution = await vexiumService.distributeTokens(wallet.phantomAddress, totalReward);
            
            if (!distribution.success) {
                return await interaction.reply({
                    content: `❌ Failed to distribute tokens: ${distribution.error}`,
                    ephemeral: true
                });
            }

            // Update wallet with reward
            const newBalance = parseFloat(wallet.balance || '0') + totalReward;
            await storage.updateWallet(user.id, {
                balance: newBalance.toString(),
                lastDailyClaim: now.toISOString(),
                dailyStreak: newStreak
            });

            // Create transaction record
            await storage.createTransaction({
                toUserId: user.id,
                amount: totalReward.toString(),
                type: 'reward',
                status: 'completed',
                description: `Daily reward claim - Day ${newStreak}`,
                reference: distribution.txHash || `daily_${user.id}_${Date.now()}`
            });

            // Create success embed
            const embed = new EmbedBuilder()
                .setTitle('🎉 Daily Reward Claimed!')
                .setDescription(`You've successfully claimed your daily Vexium tokens!`)
                .addFields(
                    { name: '💰 Base Reward', value: `${baseReward} VXM`, inline: true },
                    { name: '🔥 Streak Bonus', value: `${streakBonus} VXM`, inline: true },
                    { name: '✨ Total Earned', value: `${totalReward} VXM`, inline: true },
                    { name: '📊 Daily Streak', value: `${newStreak} day${newStreak > 1 ? 's' : ''}`, inline: true },
                    { name: '💼 New Balance', value: `${newBalance.toFixed(2)} VXM`, inline: true },
                    { name: '⏰ Next Claim', value: `<t:${Math.floor(tomorrow.getTime() / 1000)}:R>`, inline: true }
                )
                .setColor('#00ff88')
                .setTimestamp()
                .setFooter({ text: 'Come back tomorrow for more rewards!' });

            // Add transaction info if real distribution occurred
            if (distribution.txHash && distribution.txHash !== 'simulated_' + Date.now()) {
                embed.addFields({
                    name: '🔗 Transaction', 
                    value: `[View on Solscan](${distribution.explorerUrl || `https://solscan.io/tx/${distribution.txHash}`})`,
                    inline: false
                });
            }

            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in daily command:', error);
            await interaction.reply({
                content: '❌ An error occurred while claiming your daily reward. Please try again.',
                ephemeral: true
            });
        }
    }
};