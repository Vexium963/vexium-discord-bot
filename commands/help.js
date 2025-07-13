const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const TatsuDesignSystem = require('../utils/tatsuDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Show all available commands organized by category')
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
                    { name: 'NFT', value: 'nft' },
                    { name: 'Utility', value: 'utility' },
                    { name: 'Admin', value: 'admin' }
                )
        ),
    
    async execute(interaction) {
        const category = interaction.options?.getString?.('category') || interaction.args?.[0]?.toLowerCase();
        
        console.log('Help command executed with category:', category);
        console.log('Interaction type:', interaction.isButton && interaction.isButton() ? 'Button' : 'Command');
        
        if (category) {
            console.log('Showing category help for:', category);
            await showCategoryHelp(interaction, category);
        } else {
            console.log('Showing main help');
            await showMainHelp(interaction);
        }
    }
};

async function showMainHelp(interaction) {
    console.log('showMainHelp called for user:', interaction.user.tag);
    
    // Initialize Tatsu design system
    const design = new TatsuDesignSystem();
    
    const helpEmbed = design.createHelpCard('Main Menu', [
        { name: 'Economy', description: 'Daily rewards, work, balance' },
        { name: 'Banking', description: 'Account, deposits, loans, investments' },
        { name: 'Marketplace', description: 'Buy, sell, auction items' },
        { name: 'Profile', description: 'User profiles, customization' },
        { name: 'Risk', description: 'Rob, heist, gambling' },
        { name: 'NFT', description: 'Create, trade, collections' },
        { name: 'Utility', description: 'Wallet, leaderboard, purge' },
        { name: 'Admin', description: 'Server management' }
    ])
    .setTitle(`${design.emojis.help} Vexium Bot Commands`)
    .setDescription('Choose a category below to view available commands\n\n**Command Formats:** `/command` or `,command`')
    .addFields(
        {
            name: `${design.emojis.currency} Economy`,
            value: 'Daily rewards, work, balance',
            inline: true
        },
        {
            name: `${design.emojis.bank} Banking`,
            value: 'Account, deposits, loans, investments',
            inline: true
        },
        {
            name: `${design.emojis.shop} Marketplace`,
            value: 'Buy, sell, auction items',
            inline: true
        },
        {
            name: `${design.emojis.card} Profile`,
            value: 'User profiles, customization',
            inline: true
        },
        {
            name: `${design.emojis.fire} Risk`,
            value: 'Rob, heist, gambling',
            inline: true
        },
        {
            name: `${design.emojis.gem} NFT`,
            value: 'Create, trade, collections',
            inline: true
        },
        {
            name: `${design.emojis.settings} Utility`,
            value: 'Wallet, leaderboard, purge',
            inline: true
        },
        {
            name: `${design.emojis.crown} Admin`,
            value: 'Server management',
            inline: true
        }
    )
    .setFooter({ text: 'Click a category button below to view commands' });

    // Create category buttons using Tatsu design system
    const buttons = [
        { id: 'help_economy', label: '💰 Economy', style: 'secondary' },
        { id: 'help_banking', label: '🏦 Banking', style: 'secondary' },
        { id: 'help_marketplace', label: '🛒 Marketplace', style: 'secondary' },
        { id: 'help_profile', label: '👤 Profile', style: 'secondary' }
    ];
    
    const row1 = design.createButtons(buttons);

    const buttons2 = [
        { id: 'help_risk', label: '🎲 Risk', style: 'secondary' },
        { id: 'help_nft', label: '🎨 NFT', style: 'secondary' },
        { id: 'help_utility', label: '🔧 Utility', style: 'secondary' }
    ];
    
    const row2 = design.createButtons(buttons2);

    console.log('Sending help embed with', [row1, row2].length, 'component rows');
    
    // Apply fade-in animation
    const animationManager = interaction.client && interaction.client.animationManager;
    if (animationManager && animationManager.supportsAnimations && animationManager.supportsAnimations(interaction)) {
        // Show loading animation first
        const loadingEmbed = animationManager.createLoadingEmbed('Loading Commands', 'Preparing help menu...');
        await animationManager.sendMessage(interaction, { embeds: [loadingEmbed] });
        
        // Wait briefly for effect
        await animationManager.sleep(600);
        
        // Show final result with components
        await animationManager.editMessage(interaction, { 
            embeds: [helpEmbed], 
            components: [row1, row2] 
        });
    } else {
        // Fallback for unsupported interaction types
        if (interaction.reply) {
            await interaction.reply({ 
                embeds: [helpEmbed], 
                components: [row1, row2] 
            });
        } else if (interaction.channel) {
            await interaction.channel.send({ 
                embeds: [helpEmbed], 
                components: [row1, row2] 
            });
        }
    }
}

async function showCategoryHelp(interaction, category) {
    const categoryHelp = {
        economy: {
            title: '💰 Economy Commands',
            description: 'Basic economy system commands for managing your Vexium currency',
            commands: [
                { name: 'daily', description: 'Claim your daily Vexium reward', usage: '/daily or ,daily' },
                { name: 'work', description: 'Work to earn Vexium tokens', usage: '/work or ,work' },
                { name: 'economy', description: 'Check your balance and stats', usage: '/economy or ,economy' },
                { name: 'walletbalance', description: 'Check your connected wallet balance', usage: '/walletbalance or ,walletbalance' },
                { name: 'leaderboard', description: 'View activity and wealth leaderboards', usage: '/leaderboard or ,leaderboard' }
            ]
        },
        banking: {
            title: '🏦 Banking Commands',
            description: 'Advanced banking features including loans, investments, and credit scores',
            commands: [
                { name: 'acc', description: 'View your banking account details', usage: '/acc or ,acc' },
                { name: 'dep', description: 'Deposit Vexium into your bank account', usage: '/dep [amount] or ,dep [amount]' },
                { name: 'withdraw', description: 'Withdraw Vexium from your bank account', usage: '/withdraw [amount] or ,withdraw [amount]' },
                { name: 'loan', description: 'Apply for a loan', usage: '/loan [amount] [days] or ,loan [amount] [days]' },
                { name: 'repay', description: 'Repay an existing loan', usage: '/repay [loan_id] [amount] or ,repay [loan_id] [amount]' },
                { name: 'invest', description: 'Create an investment', usage: '/invest [type] [amount] or ,invest [type] [amount]' },
                { name: 'investmentsell', description: 'Sell investments after 30 days', usage: '/investmentsell [amount] or ,investmentsell [amount]' },
                { name: 'stake', description: 'Stake Vexium for long-term returns', usage: '/stake [amount] or ,stake [amount]' },
                { name: 'stakesell', description: 'Sell stakes after 365 days', usage: '/stakesell [amount] or ,stakesell [amount]' },
                { name: 'portfolio', description: 'Manage investment portfolios', usage: '/portfolio or ,portfolio' },
                { name: 'interest', description: 'View interest information', usage: '/interest or ,interest' }
            ]
        },
        marketplace: {
            title: '🛒 Marketplace Commands',
            description: 'Buy, sell, and auction items in the community marketplace',
            commands: [
                { name: 'marketplace', description: 'Browse and manage marketplace listings', usage: '/marketplace or ,marketplace' }
            ]
        },
        profile: {
            title: '👤 Profile Commands',
            description: 'Create and manage your user profile with personal information',
            commands: [
                { name: 'profile', description: 'Create, view, and manage your profile', usage: '/profile or ,profile' },
                { name: 'start', description: 'Start your Vexium journey', usage: '/start or ,start' }
            ]
        },
        risk: {
            title: '🎲 Risk Commands',
            description: 'Risk-based activities that can win or lose you Vexium',
            commands: [
                { name: 'rob', description: 'Attempt to rob another user', usage: '/rob @user or ,rob @user' },
                { name: 'heist', description: 'Start a group heist', usage: '/heist or ,heist' },
                { name: 'launder', description: 'Launder money (risky)', usage: '/launder [amount] or ,launder [amount]' },
                { name: 'steal', description: 'Steal from the marketplace', usage: '/steal or ,steal' },
                { name: 'slut', description: 'Risky activity for quick money', usage: '/slut or ,slut' },
                { name: 'jail', description: 'Check jail status and history', usage: '/jail or ,jail' }
            ]
        },
        nft: {
            title: '🎨 NFT Commands',
            description: 'Create, trade, and manage NFT collections',
            commands: [
                { name: 'nft', description: 'Create collections, mint NFTs, and trade', usage: '/nft or ,nft' },
                { name: 'nftmarketplace', description: 'Browse NFT marketplace with analytics', usage: '/nftmarketplace or ,nftmarketplace' }
            ]
        },
        utility: {
            title: '🔧 Utility Commands',
            description: 'Wallet management, leaderboards, and server utilities',
            commands: [
                { name: 'linkwallet', description: 'Link your Phantom wallet', usage: '/linkwallet or ,linkwallet' },
                { name: 'unlinkwallet', description: 'Unlink your wallet', usage: '/unlinkwallet or ,unlinkwallet' },
                { name: 'walletbalance', description: 'Check your wallet balance', usage: '/walletbalance or ,walletbalance' },
                { name: 'leaderboard', description: 'View activity and wealth leaderboards', usage: '/leaderboard or ,leaderboard' },
                { name: 'purge', description: 'Delete messages (Admin only)', usage: '/purge [amount] or ,purge [amount]' },
                { name: 'hexcolor', description: 'Generate hex color codes', usage: '/hexcolor or ,hexcolor' },
                { name: 'estimate', description: 'Get price estimates', usage: '/estimate or ,estimate' }
            ]
        },
        admin: {
            title: '⚙️ Admin Commands',
            description: 'Server management and bot configuration (Admin only)',
            commands: [
                { name: 'admin', description: 'Server administration tools', usage: '/admin or ,admin' },
                { name: 'configure', description: 'Configure bot settings (Bot owner only)', usage: '/configure or ,configure' },
                { name: 'treasury', description: 'Check treasury wallet status', usage: '/treasury or ,treasury' },
                { name: 'testmode', description: 'Toggle test mode', usage: '/testmode or ,testmode' },
                { name: 'createtoken', description: 'Create new tokens', usage: '/createtoken or ,createtoken' }
            ]
        }
    };

    const helpData = categoryHelp[category];
    if (!helpData) {
        return await interaction.reply({
            content: '❌ Invalid category. Use one of: economy, banking, marketplace, profile, risk, admin',
            ephemeral: true
        });
    }

    const embed = new EmbedBuilder()
        .setTitle(helpData.title)
        .setDescription(helpData.description)
        .setColor('#2f3136')
        .setFooter({ text: 'Both /command and ,command formats work' });

    // Add commands as fields
    helpData.commands.forEach(cmd => {
        embed.addFields({
            name: `**${cmd.name}**`,
            value: `${cmd.description}\n\`${cmd.usage}\``,
            inline: false
        });
    });

    // Add back button
    const backButton = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('help_back')
                .setLabel('🏠 Back to Categories')
                .setStyle(ButtonStyle.Primary)
        );

    // Apply fade-in animation for category help
    const animationManager = interaction.client && interaction.client.animationManager;
    if (animationManager && animationManager.supportsAnimations && animationManager.supportsAnimations(interaction) && !interaction.replied && !interaction.deferred) {
        // Show loading animation first
        const loadingEmbed = animationManager.createLoadingEmbed('Loading Category', `Preparing ${helpData.title.toLowerCase()}...`);
        await animationManager.sendMessage(interaction, { embeds: [loadingEmbed] });
        
        // Wait briefly for effect
        await animationManager.sleep(500);
        
        // Show final result with back button
        await animationManager.editMessage(interaction, { embeds: [embed], components: [backButton] });
    } else {
        // Handle different interaction states
        if (interaction.replied || interaction.deferred) {
            await interaction.editReply({ embeds: [embed], components: [backButton] });
        } else if (interaction.reply) {
            await interaction.reply({ embeds: [embed], components: [backButton] });
        } else if (interaction.channel) {
            await interaction.channel.send({ embeds: [embed], components: [backButton] });
        }
    }
}