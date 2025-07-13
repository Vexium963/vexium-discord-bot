const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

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
        const category = interaction.options?.getSubcommand?.() || interaction.options?.getString?.('category') || interaction.args?.[0]?.toLowerCase();
        
        if (category) {
            await showCategoryHelp(interaction, category);
        } else {
            await showMainHelp(interaction);
        }
    }
};

async function showMainHelp(interaction) {
    const helpEmbed = new EmbedBuilder()
        .setTitle('Vexium Bot Commands')
        .setDescription('Choose a category to view available commands\n\n**Command Formats:** `/command` or `,command`')
        .addFields(
            {
                name: '💰 Economy',
                value: '`/help economy`\nDaily rewards, work, balance',
                inline: true
            },
            {
                name: '🏦 Banking',
                value: '`/help banking`\nAccount, deposits, loans, investments',
                inline: true
            },
            {
                name: '🛒 Marketplace',
                value: '`/help marketplace`\nBuy, sell, auction items',
                inline: true
            },
            {
                name: '👤 Profile',
                value: '`/help profile`\nUser profiles, customization',
                inline: true
            },
            {
                name: '🎲 Risk',
                value: '`/help risk`\nRob, heist, gambling',
                inline: true
            },
            {
                name: '🎨 NFT',
                value: '`/help nft`\nCreate, trade, collections',
                inline: true
            },
            {
                name: '🔧 Utility',
                value: '`/help utility`\nWallet, leaderboard, purge',
                inline: true
            },
            {
                name: '⚙️ Admin',
                value: '`/help admin`\nServer management',
                inline: true
            }
        )
        .setColor('#2f3136')
        .setFooter({ text: 'Use /help [category] for detailed commands' });

    await interaction.reply({ embeds: [helpEmbed] });
}

async function showCategoryHelp(interaction, category) {
    const categoryHelp = {
        economy: {
            title: '💰 Economy Commands',
            description: 'Basic economy system commands for managing your Vexium currency',
            commands: [
                { name: 'balance', description: 'Check your current Vexium balance', usage: '/economy balance or ,economy balance' },
                { name: 'daily', description: 'Claim your daily Vexium reward', usage: '/economy daily or ,economy daily' },
                { name: 'transfer', description: 'Send Vexium to another user', usage: '/economy transfer @user [amount] or ,economy transfer @user [amount]' },
                { name: 'leaderboard', description: 'View the richest users', usage: '/economy leaderboard or ,economy leaderboard' },
                { name: 'stats', description: 'View your economy statistics', usage: '/economy stats or ,economy stats' }
            ]
        },
        banking: {
            title: '🏦 Banking Commands',
            description: 'Advanced banking features including loans, investments, and credit scores',
            commands: [
                { name: 'account', description: 'View your banking account details', usage: '/banking account or ,banking account' },
                { name: 'deposit', description: 'Deposit Vexium into your bank account', usage: '/banking deposit [amount] or ,banking deposit [amount]' },
                { name: 'withdraw', description: 'Withdraw Vexium from your bank account', usage: '/banking withdraw [amount] or ,banking withdraw [amount]' },
                { name: 'loan', description: 'Apply for a loan', usage: '/banking loan [amount] [days] or ,banking loan [amount] [days]' },
                { name: 'repay', description: 'Repay an existing loan', usage: '/banking repay [loan_id] [amount] or ,banking repay [loan_id] [amount]' },
                { name: 'invest', description: 'Create an investment', usage: '/banking invest [type] [amount] or ,banking invest [type] [amount]' }
            ]
        },
        marketplace: {
            title: '🛒 Marketplace Commands',
            description: 'Buy, sell, and auction items in the community marketplace',
            commands: [
                { name: 'list', description: 'List an item for sale', usage: '/marketplace list [item] [price] or ,marketplace list [item] [price]' },
                { name: 'buy', description: 'Purchase an item', usage: '/marketplace buy [listing_id] or ,marketplace buy [listing_id]' },
                { name: 'browse', description: 'Browse available items', usage: '/marketplace browse or ,marketplace browse' },
                { name: 'auction', description: 'Create an auction', usage: '/marketplace auction [item] [starting_bid] or ,marketplace auction [item] [starting_bid]' },
                { name: 'bid', description: 'Place a bid on an auction', usage: '/marketplace bid [listing_id] [amount] or ,marketplace bid [listing_id] [amount]' },
                { name: 'mylistings', description: 'View your active listings', usage: '/marketplace mylistings or ,marketplace mylistings' }
            ]
        },
        profile: {
            title: '👤 Profile Commands',
            description: 'Create and manage your user profile with personal information',
            commands: [
                { name: 'create', description: 'Create a new profile through ticket system', usage: '/profile create or ,profile create' },
                { name: 'view', description: 'View your or someone else\'s profile', usage: '/profile view [@user] or ,profile view [@user]' },
                { name: 'edit', description: 'Edit your profile information', usage: '/profile edit or ,profile edit' },
                { name: 'verify', description: 'Submit profile for verification', usage: '/profile verify or ,profile verify' },
                { name: 'avatar', description: 'Update your profile picture', usage: '/profile avatar [image_url] or ,profile avatar [image_url]' }
            ]
        },
        risk: {
            title: '🎲 Risk Commands',
            description: 'Risk-based activities that can win or lose you Vexium',
            commands: [
                { name: 'rob', description: 'Attempt to rob another user', usage: '/risk rob @user or ,risk rob @user' },
                { name: 'heist', description: 'Start a group heist', usage: '/risk heist or ,risk heist' },
                { name: 'launder', description: 'Launder money (risky)', usage: '/risk launder [amount] or ,risk launder [amount]' },
                { name: 'gamble', description: 'Gamble your Vexium', usage: '/risk gamble [amount] or ,risk gamble [amount]' },
                { name: 'steal', description: 'Steal from the marketplace', usage: '/risk steal or ,risk steal' },
                { name: 'cooldowns', description: 'Check your risk command cooldowns', usage: '/risk cooldowns or ,risk cooldowns' }
            ]
        },
        admin: {
            title: '⚙️ Admin Commands',
            description: 'Server management and bot configuration (Admin only)',
            commands: [
                { name: 'setup', description: 'Setup the bot for your server', usage: '/admin setup or ,admin setup' },
                { name: 'user verify', description: 'Manually verify a user', usage: '/admin user verify @user or ,admin user verify @user' },
                { name: 'user ban', description: 'Ban a user from the economy', usage: '/admin user ban @user or ,admin user ban @user' },
                { name: 'economy reset', description: 'Reset server economy', usage: '/admin economy reset or ,admin economy reset' },
                { name: 'stats', description: 'View server statistics', usage: '/admin stats or ,admin stats' }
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
        .setColor('#9945ff')
        .setFooter({ text: 'Both /command and ,command formats work' })
        .setTimestamp();

    // Add commands as fields
    helpData.commands.forEach(cmd => {
        embed.addFields({
            name: `**${cmd.name}**`,
            value: `${cmd.description}\n\`${cmd.usage}\``,
            inline: false
        });
    });

    await interaction.reply({ embeds: [embed] });
}