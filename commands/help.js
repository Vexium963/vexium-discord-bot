const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show all available commands')
        .addStringOption(option =>
            option.setName('category')
                .setDescription('Show commands for a specific category')
                .setRequired(false)
                .addChoices(
                    { name: 'Economy', value: 'economy' },
                    { name: 'Banking', value: 'banking' },
                    { name: 'Marketplace', value: 'marketplace' },
                    { name: 'Profile', value: 'profile' },
                    { name: 'Risk', value: 'risk' },
                    { name: 'Utility', value: 'utility' }
                )
        ),
    
    async execute(interaction) {
        const category = interaction.options?.getString?.('category') || interaction.args?.[0]?.toLowerCase();
        
        if (category) {
            await showCategoryHelp(interaction, category);
        } else {
            await showMainHelp(interaction);
        }
    }
};

async function showMainHelp(interaction) {
    const design = new UnifiedDesignSystem();
    
    // Create professional help overview
    const helpEmbed = new EmbedBuilder()
        .setTitle('⚡ VEXIUM COMMAND CENTER')
        .setDescription('**Professional Discord Bot for Economy & Trading**\n\n📊 **Quick Stats:** 57 Commands | 6 Categories | Real Token Economy\n\nSelect a category below to explore detailed commands.')
        .setColor('#1a1a2e')
        .setThumbnail(interaction.client.user.displayAvatarURL({ dynamic: true }))
        .addFields(
            {
                name: '💰 **ECONOMY SUITE**',
                value: '**Daily Rewards:** /daily\n**Work Activities:** /work\n**Balance Check:** /economy\n**Wallet Balance:** /walletbalance',
                inline: false
            },
            {
                name: '\u200b',
                value: '\u200b',
                inline: false
            },
            {
                name: '🏦 **BANKING SUITE**',
                value: '**Account View:** /acc\n**Deposits:** /deposit\n**Withdrawals:** /withdraw\n**Investments:** /invest',
                inline: false
            },
            {
                name: '\u200b',
                value: '\u200b',
                inline: false
            },
            {
                name: '🛒 **MARKETPLACE**',
                value: '**Item Trading:** /marketplace\n**NFT Market:** /nft\n**Real Estate:** /realestate\n**Auctions:** Available',
                inline: false
            },
            {
                name: '\u200b',
                value: '\u200b',
                inline: false
            },
            {
                name: '👤 **PROFILE SYSTEM**',
                value: '**Profile View:** /profile\n**Wallet Link:** /linkwallet\n**Customization:** Available\n**Badges:** Earned',
                inline: false
            },
            {
                name: '\u200b',
                value: '\u200b',
                inline: false
            },
            {
                name: '🎯 **RISK ACTIVITIES**',
                value: '**Rob Users:** /rob\n**Steal Items:** /steal\n**Money Laundering:** /launder\n**Heists:** /heist',
                inline: false
            },
            {
                name: '\u200b',
                value: '\u200b',
                inline: false
            },
            {
                name: '🔧 **UTILITIES**',
                value: '**Help System:** /help\n**Configuration:** /configure\n**Getting Started:** /start\n**Admin Tools:** Available',
                inline: false
            }
        )
        .setFooter({ 
            text: 'Vexium Bot • Professional Economy System • Both /slash and ,prefix commands supported', 
            iconURL: interaction.client.user.displayAvatarURL() 
        })
        .setTimestamp();

    // Create category navigation buttons
    const row1 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('help_economy')
                .setLabel('💰 Economy')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('help_banking')
                .setLabel('🏦 Banking')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('help_marketplace')
                .setLabel('🛒 Marketplace')
                .setStyle(ButtonStyle.Secondary)
        );

    const row2 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('help_profile')
                .setLabel('👤 Profile')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('help_risk')
                .setLabel('🎯 Risk')
                .setStyle(ButtonStyle.Danger),
            new ButtonBuilder()
                .setCustomId('help_utility')
                .setLabel('🔧 Utility')
                .setStyle(ButtonStyle.Secondary)
        );

    await interaction.reply({ 
        embeds: [helpEmbed], 
        components: [row1, row2] 
    });
}

async function showCategoryHelp(interaction, category) {
    const design = new UnifiedDesignSystem();
    
    const categoryData = {
        economy: {
            title: '💰 Economy Commands',
            description: 'Essential commands for earning and managing your Vexium currency',
            color: '#00ff00',
            commands: [
                { name: '/daily', description: 'Claim your daily Vexium reward (streak bonuses available)', usage: '/daily or ,daily' },
                { name: '/work', description: 'Choose from 5 different work activities to earn tokens', usage: '/work or ,work' },
                { name: '/economy', description: 'Check your balance, stats, and financial overview', usage: '/economy or ,economy' },
                { name: '/walletbalance', description: 'Check your connected Solana wallet balance in real-time', usage: '/walletbalance or ,walletbalance' }
            ]
        },
        banking: {
            title: '🏦 Banking Commands',
            description: 'Advanced banking features with real token integration',
            color: '#0099ff',
            commands: [
                { name: '/acc', description: 'View comprehensive banking account with credit score', usage: '/acc or ,acc' },
                { name: '/deposit', description: 'Deposit Vexium into your bank account for interest', usage: '/deposit [amount] or ,dep [amount]' },
                { name: '/withdraw', description: 'Withdraw funds from your bank account', usage: '/withdraw [amount] or ,withdraw [amount]' },
                { name: '/invest', description: 'Create investments with 1.5% monthly returns', usage: '/invest [amount] or ,invest [amount]' },
                { name: '/loan', description: 'Apply for loans based on your credit score', usage: '/loan [amount] [days] or ,loan [amount] [days]' },
                { name: '/portfolio', description: 'Manage diversified investment portfolios', usage: '/portfolio or ,portfolio' }
            ]
        },
        marketplace: {
            title: '🛒 Marketplace Commands',
            description: 'Trade items, NFTs, and real estate with security features',
            color: '#ff6b6b',
            commands: [
                { name: '/marketplace', description: 'Browse and manage marketplace listings with escrow', usage: '/marketplace or ,marketplace' },
                { name: '/nft', description: 'Create collections, mint NFTs, and trade', usage: '/nft or ,nft' },
                { name: '/realestate', description: 'Invest in properties with monthly returns', usage: '/realestate or ,realestate' },
                { name: '/nftmarketplace', description: 'Advanced NFT marketplace with analytics', usage: '/nftmarketplace or ,nftmarketplace' }
            ]
        },
        profile: {
            title: '👤 Profile Commands',
            description: 'Manage your identity and wallet connections',
            color: '#9945ff',
            commands: [
                { name: '/profile', description: 'View and customize your profile with themes', usage: '/profile or ,profile' },
                { name: '/linkwallet', description: 'Connect your Phantom wallet for real transactions', usage: '/linkwallet or ,linkwallet' },
                { name: '/unlinkwallet', description: 'Safely disconnect your wallet', usage: '/unlinkwallet or ,unlinkwallet' },
                { name: '/start', description: 'Begin your Vexium journey with guided setup', usage: '/start or ,start' }
            ]
        },
        risk: {
            title: '🎯 Risk Commands',
            description: 'High-risk, high-reward activities with real consequences',
            color: '#ff4444',
            commands: [
                { name: '/rob', description: 'Attempt to rob another user (risk jail time)', usage: '/rob @user or ,rob @user' },
                { name: '/steal', description: 'Steal from the marketplace (detection possible)', usage: '/steal or ,steal' },
                { name: '/launder', description: 'Launder money through risky channels', usage: '/launder [amount] or ,launder [amount]' },
                { name: '/heist', description: 'Organize group heists for bigger rewards', usage: '/heist or ,heist' },
                { name: '/jail', description: 'Check jail status and bail options', usage: '/jail or ,jail' }
            ]
        },
        utility: {
            title: '🔧 Utility Commands',
            description: 'Configuration, help, and administrative tools',
            color: '#666666',
            commands: [
                { name: '/help', description: 'This comprehensive help system', usage: '/help or ,help' },
                { name: '/configure', description: 'Bot configuration (owner only)', usage: '/configure or ,configure' },
                { name: '/treasury', description: 'Check treasury wallet status', usage: '/treasury or ,treasury' },
                { name: '/leaderboard', description: 'View wealth and activity rankings', usage: '/leaderboard or ,leaderboard' },
                { name: '/purge', description: 'Delete messages (admin only)', usage: '/purge [amount] or ,purge [amount]' }
            ]
        }
    };

    const data = categoryData[category];
    if (!data) {
        return await interaction.reply({
            content: '❌ Invalid category. Please use the buttons or specify: economy, banking, marketplace, profile, risk, utility',
            ephemeral: true
        });
    }

    const embed = new EmbedBuilder()
        .setTitle(data.title)
        .setDescription(`${data.description}\n\n**Available Commands:**`)
        .setColor(data.color)
        .setThumbnail(interaction.client.user.displayAvatarURL({ dynamic: true }))
        .setFooter({ 
            text: `${data.commands.length} commands available • Use buttons to navigate categories`, 
            iconURL: interaction.client.user.displayAvatarURL() 
        })
        .setTimestamp();

    // Add commands as individual fields
    data.commands.forEach(cmd => {
        embed.addFields({
            name: `${cmd.name}`,
            value: `${cmd.description}\n\`${cmd.usage}\``,
            inline: false
        });
    });

    // Create navigation buttons
    const backButton = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('help_back')
                .setLabel('🏠 Back to Overview')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('help_economy')
                .setLabel('💰')
                .setStyle(category === 'economy' ? ButtonStyle.Success : ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('help_banking')
                .setLabel('🏦')
                .setStyle(category === 'banking' ? ButtonStyle.Success : ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('help_marketplace')
                .setLabel('🛒')
                .setStyle(category === 'marketplace' ? ButtonStyle.Success : ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('help_profile')
                .setLabel('👤')
                .setStyle(category === 'profile' ? ButtonStyle.Success : ButtonStyle.Secondary)
        );

    const row2 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('help_risk')
                .setLabel('🎯 Risk')
                .setStyle(category === 'risk' ? ButtonStyle.Danger : ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('help_utility')
                .setLabel('🔧 Utility')
                .setStyle(category === 'utility' ? ButtonStyle.Success : ButtonStyle.Secondary)
        );

    if (interaction.replied || interaction.deferred) {
        await interaction.editReply({ embeds: [embed], components: [backButton, row2] });
    } else {
        await interaction.reply({ embeds: [embed], components: [backButton, row2] });
    }
}