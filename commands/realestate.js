const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const TatsuDesignSystem = require('../utils/tatsuDesign');

// Real Estate Properties with USD pricing
const REAL_ESTATE_CATEGORIES = {
    apartments: {
        name: '🏢 Apartments',
        emoji: '🏢',
        items: [
            { name: 'Studio Apartment', price: 50, description: 'Cozy studio perfect for beginners', emoji: '🏠' },
            { name: 'One Bedroom Apartment', price: 100, description: 'Spacious one bedroom with modern amenities', emoji: '🏡' },
            { name: 'Two Bedroom Apartment', price: 180, description: 'Luxury two bedroom with city views', emoji: '🏠' },
            { name: 'Penthouse Apartment', price: 500, description: 'Premium penthouse with rooftop access', emoji: '🏙️' }
        ]
    },
    houses: {
        name: '🏘️ Houses',
        emoji: '🏘️',
        items: [
            { name: 'Starter Home', price: 300, description: 'Perfect first home with garden', emoji: '🏠' },
            { name: 'Family House', price: 600, description: 'Spacious family home with garage', emoji: '🏡' },
            { name: 'Luxury Villa', price: 1500, description: 'Elegant villa with pool and gardens', emoji: '🏛️' },
            { name: 'Mansion', price: 5000, description: 'Grand mansion with multiple wings', emoji: '🏰' }
        ]
    },
    vehicles: {
        name: '🚗 Vehicles',
        emoji: '🚗',
        items: [
            { name: 'Economy Car', price: 80, description: 'Reliable transportation for daily use', emoji: '🚙' },
            { name: 'Sports Car', price: 250, description: 'High-performance sports vehicle', emoji: '🏎️' },
            { name: 'Luxury SUV', price: 400, description: 'Premium SUV with all features', emoji: '🚗' },
            { name: 'Supercar', price: 1000, description: 'Exclusive supercar for the elite', emoji: '🏎️' },
            { name: 'Yacht', price: 2500, description: 'Luxury yacht for ocean adventures', emoji: '🛥️' },
            { name: 'Private Jet', price: 8000, description: 'Personal aircraft for ultimate luxury', emoji: '✈️' }
        ]
    },
    businesses: {
        name: '🏢 Businesses',
        emoji: '🏢',
        items: [
            { name: 'Food Truck', price: 200, description: 'Mobile food business startup', emoji: '🚚' },
            { name: 'Coffee Shop', price: 500, description: 'Cozy neighborhood coffee shop', emoji: '☕' },
            { name: 'Restaurant', price: 1200, description: 'Full-service restaurant business', emoji: '🍽️' },
            { name: 'Tech Startup', price: 2000, description: 'Innovative technology company', emoji: '💻' },
            { name: 'Real Estate Agency', price: 3000, description: 'Property management business', emoji: '🏢' },
            { name: 'Investment Firm', price: 10000, description: 'Elite financial services company', emoji: '💼' }
        ]
    }
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('realestate')
        .setDescription('🏠 Browse and purchase real estate properties, vehicles, and businesses')
        .addSubcommand(subcommand =>
            subcommand
                .setName('browse')
                .setDescription('Browse available real estate categories')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('portfolio')
                .setDescription('View your real estate portfolio')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('buy')
                .setDescription('Purchase a specific property')
                .addStringOption(option =>
                    option
                        .setName('category')
                        .setDescription('Property category')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Apartments', value: 'apartments' },
                            { name: 'Houses', value: 'houses' },
                            { name: 'Vehicles', value: 'vehicles' },
                            { name: 'Businesses', value: 'businesses' }
                        )
                )
                .addStringOption(option =>
                    option
                        .setName('property')
                        .setDescription('Property name')
                        .setRequired(true)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const tatsuDesign = new TatsuDesignSystem(interaction.client);

        // Get user from database
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }

        // Get user's wallet
        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            wallet = await storage.createWallet({
                userId: user.id,
                balance: '0'
            });
        }

        switch (subcommand) {
            case 'browse':
                await handleBrowseProperties(interaction, tatsuDesign);
                break;
            case 'portfolio':
                await handlePortfolio(interaction, user, wallet, tatsuDesign);
                break;
            case 'buy':
                await handleBuyProperty(interaction, user, wallet, tatsuDesign);
                break;
        }
    }
};

async function handleBrowseProperties(interaction, tatsuDesign) {
    const embed = new EmbedBuilder()
        .setTitle('🏠 Real Estate Marketplace')
        .setDescription('Browse our premium selection of properties, vehicles, and businesses')
        .setColor('#2B2D31')
        .setTimestamp();

    // Add category overview
    let categoryOverview = '';
    Object.entries(REAL_ESTATE_CATEGORIES).forEach(([key, category]) => {
        const priceRange = category.items.length > 0 ? 
            `$${Math.min(...category.items.map(i => i.price))} - $${Math.max(...category.items.map(i => i.price))}` : 
            'Various';
        categoryOverview += `${category.emoji} **${category.name}**\n`;
        categoryOverview += `${category.items.length} properties • ${priceRange}\n\n`;
    });

    embed.addFields({
        name: '🏪 Available Categories',
        value: categoryOverview,
        inline: false
    });

    // Create category selection menu
    const categoryMenu = new StringSelectMenuBuilder()
        .setCustomId('realestate_category_select')
        .setPlaceholder('Select a category to browse...')
        .addOptions(
            Object.entries(REAL_ESTATE_CATEGORIES).map(([key, category]) => ({
                label: category.name,
                value: key,
                description: `${category.items.length} properties available`,
                emoji: category.emoji
            }))
        );

    const row = new ActionRowBuilder().addComponents(categoryMenu);

    await interaction.reply({
        embeds: [embed],
        components: [row]
    });
}

async function handlePortfolio(interaction, user, wallet, tatsuDesign) {
    try {
        // Get user's real estate purchases from marketplace listings they've bought
        const purchases = await storage.getUserPurchases(user.id, 'real_estate');
        
        const embed = new EmbedBuilder()
            .setTitle('🏠 Your Real Estate Portfolio')
            .setDescription(`${user.username}'s property investments`)
            .setColor('#2B2D31')
            .setTimestamp();

        if (purchases.length === 0) {
            embed.addFields({
                name: '📍 No Properties Owned',
                value: 'You haven\'t purchased any properties yet.\nUse `/realestate browse` to explore available options!',
                inline: false
            });
        } else {
            // Group purchases by category
            const portfolioByCategory = {};
            let totalInvestment = 0;

            purchases.forEach(purchase => {
                const category = purchase.category || 'Other';
                if (!portfolioByCategory[category]) {
                    portfolioByCategory[category] = [];
                }
                portfolioByCategory[category].push(purchase);
                totalInvestment += parseFloat(purchase.price || 0);
            });

            // Display portfolio summary
            embed.addFields({
                name: '💰 Portfolio Summary',
                value: `**Total Investment:** $${totalInvestment.toFixed(2)}\n**Properties Owned:** ${purchases.length}`,
                inline: false
            });

            // Display properties by category
            Object.entries(portfolioByCategory).forEach(([category, items]) => {
                const categoryEmoji = REAL_ESTATE_CATEGORIES[category]?.emoji || '🏠';
                const itemsList = items.map(item => 
                    `${item.emoji || '🏠'} **${item.title}** - $${parseFloat(item.price).toFixed(2)}`
                ).join('\n');

                embed.addFields({
                    name: `${categoryEmoji} ${category.charAt(0).toUpperCase() + category.slice(1)}`,
                    value: itemsList,
                    inline: true
                });
            });
        }

        // Current balance
        const balance = parseFloat(wallet.balance || 0);
        const tokenManager = interaction.client.tokenManager;
        const usdBalance = tokenManager ? (balance * tokenManager.getCurrentPrice()).toFixed(2) : '0.00';
        
        embed.addFields({
            name: '💳 Available Balance',
            value: `${balance.toLocaleString()} Vexium ($${usdBalance})`,
            inline: false
        });

        await interaction.reply({ embeds: [embed] });
    } catch (error) {
        console.error('Error displaying portfolio:', error);
        await interaction.reply({
            content: '❌ Error loading your portfolio. Please try again.',
            ephemeral: true
        });
    }
}

async function handleBuyProperty(interaction, user, wallet, tatsuDesign) {
    const category = interaction.options.getString('category');
    const propertyName = interaction.options.getString('property');
    const tokenManager = interaction.client.tokenManager;

    if (!REAL_ESTATE_CATEGORIES[category]) {
        await interaction.reply({
            content: '❌ Invalid category selected.',
            ephemeral: true
        });
        return;
    }

    const property = REAL_ESTATE_CATEGORIES[category].items.find(
        item => item.name.toLowerCase() === propertyName.toLowerCase()
    );

    if (!property) {
        await interaction.reply({
            content: `❌ Property "${propertyName}" not found in ${category}.`,
            ephemeral: true
        });
        return;
    }

    // Convert USD price to tokens
    const usdPrice = property.price;
    const tokenPrice = tokenManager ? tokenManager.usdToTokens(usdPrice) : usdPrice * 220462; // fallback rate
    const currentBalance = parseFloat(wallet.balance || 0);

    if (currentBalance < tokenPrice) {
        const shortfall = tokenPrice - currentBalance;
        await interaction.reply({
            content: `❌ Insufficient funds!\n\n**${property.emoji} ${property.name}**\nPrice: $${usdPrice} (${tokenPrice.toLocaleString()} Vexium)\nYour balance: ${currentBalance.toLocaleString()} Vexium\nShortfall: ${shortfall.toLocaleString()} Vexium`,
            ephemeral: true
        });
        return;
    }

    // Create confirmation embed
    const confirmEmbed = new EmbedBuilder()
        .setTitle('🏠 Confirm Purchase')
        .setDescription(`Are you sure you want to purchase this property?`)
        .setColor('#2B2D31')
        .addFields(
            { name: '🏷️ Property', value: `${property.emoji} **${property.name}**`, inline: true },
            { name: '💰 Price', value: `$${usdPrice} (${tokenPrice.toLocaleString()} Vexium)`, inline: true },
            { name: '📝 Description', value: property.description, inline: false },
            { name: '💳 Your Balance', value: `${currentBalance.toLocaleString()} Vexium`, inline: true },
            { name: '💵 After Purchase', value: `${(currentBalance - tokenPrice).toLocaleString()} Vexium`, inline: true }
        )
        .setTimestamp();

    const confirmButton = new ButtonBuilder()
        .setCustomId(`realestate_buy_${category}_${property.name}`)
        .setLabel('💰 Purchase Property')
        .setStyle(ButtonStyle.Success);

    const cancelButton = new ButtonBuilder()
        .setCustomId('realestate_cancel')
        .setLabel('❌ Cancel')
        .setStyle(ButtonStyle.Secondary);

    const row = new ActionRowBuilder().addComponents(confirmButton, cancelButton);

    await interaction.reply({
        embeds: [confirmEmbed],
        components: [row]
    });
}