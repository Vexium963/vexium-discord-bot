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

            // Calculate daily reward using USD-based system
            const tokenManager = interaction.client.tokenManager;
            const baseUsdReward = tokenManager.USD_REWARDS.DAILY; // $0.50
            const currentStreak = wallet.dailyStreak || 0;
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
                        { name: '💰 Required', value: `${distribution.netAmount} VXM tokens`, inline: true },
                        { name: '💡 Solution', value: 'Transfer Vexium tokens to the treasury wallet to enable real distributions', inline: false }
                    )
                    .setColor('#ff9900')
                    .setTimestamp();
                
                return await interaction.reply({ embeds: [embed] });
            }

            // Update wallet with daily claim data
            await storage.updateWallet(user.id, {
                lastDailyClaim: now.toISOString(),
                dailyStreak: newStreak
            });

            // Create success embed
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            const embed = new EmbedBuilder()
                .setTitle('🎉 Daily Reward Claimed!')
                .setDescription(`You've successfully claimed your daily Vexium tokens!`)
                .addFields(
                    { name: '💰 Base Reward', value: `$${baseUsdReward.toFixed(2)} (${tokenManager.usdToTokens(baseUsdReward)} VXM)`, inline: true },
                    { name: '🔥 Streak Bonus', value: `$${streakBonusUsd.toFixed(2)} (${tokenManager.usdToTokens(streakBonusUsd)} VXM)`, inline: true },
                    { name: '✨ Total Earned', value: `$${totalUsdReward.toFixed(2)} (${distribution.netAmount} VXM)`, inline: true },
                    { name: '📊 Daily Streak', value: `${newStreak} day${newStreak > 1 ? 's' : ''}`, inline: true },
                    { name: '💼 New Balance', value: `${distribution.newBalance.toFixed(2)} VXM`, inline: true },
                    { name: '⏰ Next Claim', value: `<t:${Math.floor(tomorrow.getTime() / 1000)}:R>`, inline: true },
                    { name: '💱 Current Price', value: `${distribution.priceInfo.formattedPrice}`, inline: true }
                )
                .setColor('#00ff88')
                .setTimestamp()
                .setFooter({ text: 'Come back tomorrow for more rewards!' });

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
            console.error('Error in daily command:', error);
            await interaction.reply({
                content: '❌ An error occurred while claiming your daily reward. Please try again.',
                ephemeral: true
            });
        }
    }
};