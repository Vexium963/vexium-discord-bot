const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const { Connection, PublicKey, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const axios = require('axios');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('walletbalance')
        .setDescription('Check your linked wallet balance in USD'),

    async execute(interaction) {
        try {
            console.log('Walletbalance command executed by:', interaction.user.username);
            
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

            // Get user's wallet
            const wallet = await storage.getWallet(user.id);
            if (!wallet || !wallet.isLinked || !wallet.phantomAddress) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ You don\'t have a linked wallet. Use `,linkwallet` to link your Phantom wallet first.',
                    ephemeral: true
                });
            }

            await interaction.deferReply();

            // Get SOL balance from blockchain
            const solBalance = await getSolanaBalance(wallet.phantomAddress);
            
            // Get current SOL price in USD
            const solPrice = await getSolPrice();
            
            // Calculate USD value
            const usdValue = solBalance * solPrice;
            
            // Get VXM balance from database
            const vxmBalance = parseFloat(wallet.balance || '0');

            const embed = new EmbedBuilder()
                .setTitle('💰 Wallet Balance')
                .setDescription(`Balance for wallet: \`${wallet.phantomAddress}\``)
                .addFields(
                    { name: '🔗 Solana Balance', value: `${solBalance.toFixed(4)} SOL`, inline: true },
                    { name: '💵 USD Value', value: `$${usdValue.toFixed(2)}`, inline: true },
                    { name: '🪙 Vexium Balance', value: `${vxmBalance.toFixed(2)} Vexium`, inline: true },
                    { name: '📊 SOL Price', value: `$${solPrice.toFixed(2)}/SOL`, inline: true },
                    { name: '🏦 Wallet Address', value: `\`${wallet.phantomAddress}\``, inline: false }
                )
                .setColor('#00ff88')
                .setTimestamp()
                .setFooter({ text: 'Prices updated in real-time' });

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error('Error in walletbalance command:', error);
            
            if (interaction.deferred) {
                await interaction.editReply({
                    content: '❌ An error occurred while fetching wallet balance. Please try again later.'
                });
            } else {
                await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ An error occurred while fetching wallet balance. Please try again later.',
                    ephemeral: true
                });
            }
        }
    }
};

async function getSolanaBalance(walletAddress) {
    try {
        // Connect to Solana mainnet
        const connection = new Connection('https://api.mainnet-beta.solana.com');
        
        // Get account info
        const publicKey = new PublicKey(walletAddress);
        const balance = await connection.getBalance(publicKey);
        
        // Convert lamports to SOL
        return balance / LAMPORTS_PER_SOL;
    } catch (error) {
        console.error('Error fetching SOL balance:', error);
        return 0;
    }
}

async function getSolPrice() {
    try {
        // Get SOL price from CoinGecko API
        const response = await axios.get('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
        return response.data.solana.usd;
    } catch (error) {
        console.error('Error fetching SOL price:', error);
        
        // Fallback to CoinMarketCap if CoinGecko fails
        try {
            const response = await axios.get('https://api.coinmarketcap.com/v1/ticker/solana/');
            return parseFloat(response.data[0].price_usd);
        } catch (fallbackError) {
            console.error('Error fetching SOL price from fallback:', fallbackError);
            return 0;
        }
    }
}