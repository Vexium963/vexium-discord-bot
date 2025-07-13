const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('treasury')
        .setDescription('Check treasury wallet status and balance')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        await interaction.deferReply();

        try {
            const vexiumService = interaction.client.vexiumService;
            const tokenManager = interaction.client.tokenManager;
            
            if (!vexiumService) {
                return await interaction.editReply({
                    content: '❌ Vexium service not initialized.',
                    ephemeral: true
                });
            }

            // Get treasury information
            const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
            const tokenMintAddress = process.env.VEXIUM_MINT_ADDRESS;
            
            let treasuryBalance = 0;
            if (treasuryWallet && tokenMintAddress) {
                treasuryBalance = await vexiumService.getTokenBalance(treasuryWallet);
            }
            
            const priceInfo = tokenManager.getPriceInfo();

            const embed = new EmbedBuilder()
                .setTitle('🏦 Treasury Status')
                .setDescription('Current treasury wallet information and balance')
                .addFields(
                    { name: '💳 Treasury Wallet', value: treasuryWallet || 'Not configured', inline: false },
                    { name: '🪙 Token Mint', value: tokenMintAddress || 'Not configured', inline: false },
                    { name: '💰 Current Balance', value: `${treasuryBalance.toFixed(2)} VXM`, inline: true },
                    { name: '💵 USD Value', value: `$${tokenManager.tokensToUsd(treasuryBalance).toFixed(4)}`, inline: true },
                    { name: '💱 Current Price', value: priceInfo.formattedPrice, inline: true }
                )
                .setColor(treasuryBalance > 0 ? '#00ff00' : '#ff0000')
                .setTimestamp();

            if (treasuryBalance === 0) {
                embed.addFields(
                    {
                        name: '⚠️ No Tokens Found',
                        value: 'Treasury wallet has no Vexium tokens or no token account exists.',
                        inline: false
                    },
                    {
                        name: '🔧 Setup Steps',
                        value: '1. Create/mint Vexium tokens to your treasury wallet\n2. Set up liquidity pool (typically 40% of supply)\n3. Keep 60% in treasury for bot distributions\n4. Transfer distribution tokens to treasury wallet',
                        inline: false
                    },
                    {
                        name: '💡 Token Creation',
                        value: 'When creating a token, you control the initial mint. You don\'t automatically get 100% - you need to mint tokens to your treasury wallet first.',
                        inline: false
                    }
                );
            } else {
                const dailyReward = tokenManager.usdToTokens(tokenManager.USD_REWARDS.DAILY);
                const estimatedDays = Math.floor(treasuryBalance / dailyReward);
                
                embed.addFields(
                    {
                        name: '📊 Estimated Usage',
                        value: `Approximately ${estimatedDays} daily rewards remaining`,
                        inline: false
                    },
                    {
                        name: '🚀 Status',
                        value: 'Treasury is funded and ready for real token distributions!',
                        inline: false
                    }
                );
            }

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in treasury command:', error);
            await interaction.editReply({
                content: '❌ An error occurred while checking treasury status.',
                ephemeral: true
            });
        }
    }
};