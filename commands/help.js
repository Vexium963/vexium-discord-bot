const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show all available commands'),
    
    async execute(interaction) {
        // Create simple help embed
        const helpEmbed = new EmbedBuilder()
            .setTitle('🎮 Vexium Bot Commands')
            .setDescription('Here are all the available commands organized by category:')
            .setColor('#5865F2')
            .setThumbnail(interaction.client.user.displayAvatarURL())
            .addFields(
                {
                    name: '💰 Economy Commands',
                    value: '`/daily` - Claim daily reward\n`/work` - Work to earn tokens\n`/economy` - Check balance\n`/walletbalance` - Check wallet balance',
                    inline: true
                },
                {
                    name: '🏦 Banking Commands', 
                    value: '`/acc` - View account\n`/deposit` - Deposit funds\n`/withdraw` - Withdraw funds\n`/invest` - Investment options',
                    inline: true
                },
                {
                    name: '🛒 Marketplace Commands',
                    value: '`/marketplace` - Browse items\n`/nft` - NFT marketplace\n`/realestate` - Real estate market',
                    inline: true
                },
                {
                    name: '👤 Profile Commands',
                    value: '`/profile` - View profile\n`/linkwallet` - Link wallet\n`/unlinkwallet` - Unlink wallet',
                    inline: true
                },
                {
                    name: '🎯 Risk Commands',
                    value: '`/rob` - Rob another user\n`/steal` - Steal from user\n`/launder` - Launder money',
                    inline: true
                },
                {
                    name: '🔧 Utility Commands',
                    value: '`/help` - This help menu\n`/configure` - Bot configuration\n`/start` - Get started',
                    inline: true
                }
            )
            .setFooter({ 
                text: 'Use /command or ,command format • Vexium Bot', 
                iconURL: interaction.client.user.displayAvatarURL() 
            })
            .setTimestamp();

        await interaction.reply({ embeds: [helpEmbed] });
    }
};