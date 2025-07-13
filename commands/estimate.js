const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('estimate')
        .setDescription('Calculate how many tokens needed for different usage scenarios')
        .addIntegerOption(option =>
            option.setName('days')
                .setDescription('Number of days to estimate for')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(365))
        .addIntegerOption(option =>
            option.setName('users')
                .setDescription('Estimated active users per day')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(10000)),

    async execute(interaction) {
        await interaction.deferReply();

        try {
            const tokenManager = interaction.client.tokenManager;
            const days = interaction.options.getInteger('days') || 30;
            const users = interaction.options.getInteger('users') || 10;
            
            if (!tokenManager) {
                return await interaction.editReply({
                    content: 'Token manager not available.',
                    ephemeral: true
                });
            }

            const priceInfo = tokenManager.getPriceInfo();
            
            // Calculate daily costs per user
            const dailyRewardTokens = tokenManager.usdToTokens(tokenManager.USD_REWARDS.DAILY);
            const avgWorkReward = tokenManager.usdToTokens(0.35); // Average between $0.25-$0.50
            const avgRiskReward = tokenManager.usdToTokens(0.40); // Average risk activity
            
            // Estimate daily usage per user
            const dailyPerUser = dailyRewardTokens + (avgWorkReward * 2) + (avgRiskReward * 0.5); // 2 work activities, 0.5 risk activities on average
            
            // Calculate totals
            const totalTokensNeeded = Math.ceil(dailyPerUser * users * days);
            const totalUsdValue = tokenManager.tokensToUsd(totalTokensNeeded);
            
            // Different scenarios
            const scenarios = [
                { name: 'Light Usage', multiplier: 0.5, desc: 'Basic daily/work commands' },
                { name: 'Moderate Usage', multiplier: 1.0, desc: 'All economy features' },
                { name: 'Heavy Usage', multiplier: 2.0, desc: 'Active marketplace, risk activities' }
            ];

            const embed = new EmbedBuilder()
                .setTitle('📊 Token Usage Estimation')
                .setDescription(`Estimated token requirements for **${users} users** over **${days} days**`)
                .addFields(
                    { name: '💰 Current Token Price', value: priceInfo.formattedPrice, inline: true },
                    { name: '📈 Price Source', value: priceInfo.source, inline: true },
                    { name: '⏱️ Updated', value: priceInfo.lastUpdated, inline: true }
                )
                .setColor('#0099ff')
                .setTimestamp();

            scenarios.forEach(scenario => {
                const tokens = Math.ceil(totalTokensNeeded * scenario.multiplier);
                const usdValue = totalUsdValue * scenario.multiplier;
                
                embed.addFields({
                    name: `${scenario.name} (${scenario.desc})`,
                    value: `${tokens.toLocaleString()} VXM tokens\n$${usdValue.toFixed(2)} USD value`,
                    inline: true
                });
            });

            embed.addFields(
                { name: '💡 Budget Tips', value: 'Start small and scale up. Even 100K tokens can run a small community for weeks.', inline: false },
                { name: '🔄 Scaling', value: 'You can always mint more tokens to your treasury as your community grows.', inline: false }
            );

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in estimate command:', error);
            await interaction.editReply({
                content: 'An error occurred while calculating estimates.',
                ephemeral: true
            });
        }
    }
};