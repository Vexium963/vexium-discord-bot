const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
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
            { name: 'Food Truck', price: 200, description: 'Mobile food business startup', emoji: '🚚', monthlyReturn: 8 },
            { name: 'Coffee Shop', price: 500, description: 'Cozy neighborhood coffee shop', emoji: '☕', monthlyReturn: 20 },
            { name: 'Restaurant', price: 1200, description: 'Full-service restaurant business', emoji: '🍽️', monthlyReturn: 50 },
            { name: 'Tech Startup', price: 2000, description: 'Innovative technology company', emoji: '💻', monthlyReturn: 90 },
            { name: 'Real Estate Agency', price: 3000, description: 'Property management business', emoji: '🏢', monthlyReturn: 140 },
            { name: 'Investment Firm', price: 10000, description: 'Elite financial services company', emoji: '💼', monthlyReturn: 500 }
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
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('filter')
                .setDescription('🔍 Advanced filtering for real estate properties')
                .addStringOption(option =>
                    option
                        .setName('category')
                        .setDescription('Filter by category')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Apartments', value: 'apartments' },
                            { name: 'Houses', value: 'houses' },
                            { name: 'Vehicles', value: 'vehicles' },
                            { name: 'Businesses', value: 'businesses' }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('min_price')
                        .setDescription('Minimum price in USD')
                        .setRequired(false)
                )
                .addIntegerOption(option =>
                    option
                        .setName('max_price')
                        .setDescription('Maximum price in USD')
                        .setRequired(false)
                )
                .addStringOption(option =>
                    option
                        .setName('sort_by')
                        .setDescription('Sort properties by')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Price (Low to High)', value: 'price_asc' },
                            { name: 'Price (High to Low)', value: 'price_desc' },
                            { name: 'Name (A-Z)', value: 'name_asc' },
                            { name: 'Name (Z-A)', value: 'name_desc' }
                        )
                )
                .addStringOption(option =>
                    option
                        .setName('search')
                        .setDescription('Search by property name or description')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('income')
                .setDescription('💰 View income from your business properties')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('sell')
                .setDescription('💵 Sell your real estate properties')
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
            case 'filter':
                await handleFilterProperties(interaction, tatsuDesign);
                break;
            case 'income':
                await handleBusinessIncome(interaction, user, wallet, tatsuDesign);
                break;
            case 'sell':
                await handleSellProperty(interaction, user, wallet, tatsuDesign);
                break;
        }
    },

    // Export handlers for button interactions
    handlePortfolio,
    handleBusinessIncome
};

async function handleBrowseProperties(interaction, tatsuDesign) {
    const tokenManager = interaction.client.tokenManager;
    
    const embed = new EmbedBuilder()
        .setTitle('🏙️ Vexium Real Estate Marketplace')
        .setDescription('**Build Your Empire • Invest in Your Future**\n\n*Discover premium properties, luxury vehicles, and profitable businesses*')
        .setColor('#5865F2')
        .setTimestamp();

    // Create simplified category overview with better spacing
    const categoryOverview = Object.entries(REAL_ESTATE_CATEGORIES).map(([key, category]) => {
        const prices = category.items.map(i => i.price);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        
        // Get token cost for display
        const minTokens = tokenManager ? tokenManager.usdToTokens(minPrice) : minPrice * 1000;
        const maxTokens = tokenManager ? tokenManager.usdToTokens(maxPrice) : maxPrice * 1000;
        
        let categoryDescription = '';
        if (key === 'apartments') {
            categoryDescription = 'Modern living spaces from studios to penthouses';
        } else if (key === 'houses') {
            categoryDescription = 'Family homes with gardens and luxury estates';
        } else if (key === 'vehicles') {
            categoryDescription = 'Cars, yachts, and private jets';
        } else if (key === 'businesses') {
            categoryDescription = 'Income-generating businesses';
        }
        
        return `${category.emoji} **${category.name}**\n${categoryDescription}\n🪙 ${minTokens.toLocaleString()} - ${maxTokens.toLocaleString()} VXM • ${category.items.length} available\n`;
    }).join('\n');

    embed.addFields({
        name: '🏪 Available Categories',
        value: categoryOverview,
        inline: false
    });

    // Add simplified investment benefits
    embed.addFields({
        name: '🌟 Why Invest?',
        value: '• **Financing Available** - Only 25% down payment required\n• **Property Appreciation** - Values increase 0.5% monthly\n• **Business Income** - Earn up to $500/month\n• **Portfolio Growth** - Build your real estate empire',
        inline: false
    });

    // Create category selection menu
    const categoryMenu = new StringSelectMenuBuilder()
        .setCustomId('realestate_category_select')
        .setPlaceholder('🎯 Choose your investment category...')
        .addOptions(
            Object.entries(REAL_ESTATE_CATEGORIES).map(([key, category]) => {
                const prices = category.items.map(i => i.price);
                const minPrice = Math.min(...prices);
                const minTokens = tokenManager ? tokenManager.usdToTokens(minPrice) : minPrice * 1000;
                
                return {
                    label: category.name,
                    value: key,
                    description: `From ${minTokens.toLocaleString()} VXM • ${category.items.length} properties`,
                    emoji: category.emoji
                };
            })
        );

    // Add quick action buttons with better spacing
    const quickActions = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('realestate_portfolio_quick')
                .setLabel('My Portfolio')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📊'),
            new ButtonBuilder()
                .setCustomId('realestate_filter_quick')
                .setLabel('Filter')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🔍'),
            new ButtonBuilder()
                .setCustomId('realestate_income_quick')
                .setLabel('Income')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('💰')
        );

    const selectRow = new ActionRowBuilder().addComponents(categoryMenu);

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [selectRow, quickActions]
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
                const itemsList = items.map(item => {
                    const tokenManager = interaction.client.tokenManager;
                    const priceInTokens = tokenManager ? tokenManager.usdToTokens(parseFloat(item.price)) : parseFloat(item.price) * 1000;
                    let line = `${item.emoji || '🏠'} **${item.title}** - 🪙 ${priceInTokens.toLocaleString()} VXM`;
                    
                    // Add monthly return info for businesses
                    if (category === 'businesses') {
                        const businessData = REAL_ESTATE_CATEGORIES.businesses.items.find(
                            bus => bus.name === item.title
                        );
                        if (businessData && businessData.monthlyReturn) {
                            const monthlyTokens = tokenManager ? tokenManager.usdToTokens(businessData.monthlyReturn) : businessData.monthlyReturn * 1000;
                            line += ` (📈 ${monthlyTokens.toLocaleString()} VXM/month)`;
                        }
                    }
                    
                    return line;
                }).join('\n');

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
        const usdBalance = tokenManager ? tokenManager.tokensToUsd(balance).toFixed(2) : (balance * 0.001).toFixed(2);
        
        embed.addFields({
            name: '💳 Available Balance',
            value: `${balance.toLocaleString()} Vexium ($${usdBalance})`,
            inline: false
        });

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    } catch (error) {
        console.error('Error displaying portfolio:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Error loading your portfolio. Please try again.',
            flags: 64
        });
    }
}

async function handleBuyProperty(interaction, user, wallet, tatsuDesign) {
    const category = interaction.options.getString('category');
    const propertyName = interaction.options.getString('property');
    const tokenManager = interaction.client.tokenManager;

    if (!REAL_ESTATE_CATEGORIES[category]) {
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Invalid category selected.',
            flags: 64
        });
        return;
    }

    const property = REAL_ESTATE_CATEGORIES[category].items.find(
        item => item.name.toLowerCase() === propertyName.toLowerCase()
    );

    if (!property) {
        await SafeInteractionHandler.safeReply(interaction, {
            content: `❌ Property "${propertyName}" not found in ${category}.`,
            flags: 64
        });
        return;
    }

    // Convert USD price to tokens
    const usdPrice = property.price;
    const tokenPrice = tokenManager ? tokenManager.usdToTokens(usdPrice) : usdPrice * 1000; // fallback rate ($0.001 per token)
    const currentBalance = parseFloat(wallet.balance || 0);

    if (currentBalance < tokenPrice) {
        const shortfall = tokenPrice - currentBalance;
        await SafeInteractionHandler.safeReply(interaction, {
            content: `❌ Insufficient funds!\n\n**${property.emoji} ${property.name}**\nPrice: $${usdPrice} (${tokenPrice.toLocaleString()} Vexium)\nYour balance: ${currentBalance.toLocaleString()} Vexium\nShortfall: ${shortfall.toLocaleString()} Vexium`,
            flags: 64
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

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [confirmEmbed],
        components: [row]
    });
}

async function handleFilterProperties(interaction, tatsuDesign) {
    const tokenManager = interaction.client.tokenManager;
    const category = interaction.options.getString('category');
    const minPrice = interaction.options.getInteger('min_price');
    const maxPrice = interaction.options.getInteger('max_price');
    const sortBy = interaction.options.getString('sort_by') || 'price_asc';
    const searchTerm = interaction.options.getString('search');

    // Get all properties
    let allProperties = [];
    Object.entries(REAL_ESTATE_CATEGORIES).forEach(([categoryKey, categoryData]) => {
        categoryData.items.forEach(item => {
            allProperties.push({
                ...item,
                category: categoryKey,
                categoryName: categoryData.name,
                categoryEmoji: categoryData.emoji
            });
        });
    });

    // Apply filters
    let filteredProperties = allProperties;

    if (category) {
        filteredProperties = filteredProperties.filter(prop => prop.category === category);
    }

    if (minPrice !== null) {
        filteredProperties = filteredProperties.filter(prop => prop.price >= minPrice);
    }

    if (maxPrice !== null) {
        filteredProperties = filteredProperties.filter(prop => prop.price <= maxPrice);
    }

    if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        filteredProperties = filteredProperties.filter(prop => 
            prop.name.toLowerCase().includes(searchLower) || 
            prop.description.toLowerCase().includes(searchLower)
        );
    }

    // Apply sorting
    switch (sortBy) {
        case 'price_asc':
            filteredProperties.sort((a, b) => a.price - b.price);
            break;
        case 'price_desc':
            filteredProperties.sort((a, b) => b.price - a.price);
            break;
        case 'name_asc':
            filteredProperties.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'name_desc':
            filteredProperties.sort((a, b) => b.name.localeCompare(a.name));
            break;
    }

    const embed = new EmbedBuilder()
        .setTitle('🔍 Filtered Real Estate Results')
        .setDescription(`Found ${filteredProperties.length} properties matching your criteria`)
        .setColor('#2B2D31')
        .setTimestamp();

    // Add filter summary
    let filterSummary = '';
    if (category) filterSummary += `**Category:** ${REAL_ESTATE_CATEGORIES[category].name}\n`;
    if (minPrice !== null) {
        const minTokens = tokenManager ? tokenManager.usdToTokens(minPrice) : minPrice * 1000;
        filterSummary += `🪙 **Min Price:** ${minTokens.toLocaleString()} VXM\n`;
    }
    if (maxPrice !== null) {
        const maxTokens = tokenManager ? tokenManager.usdToTokens(maxPrice) : maxPrice * 1000;
        filterSummary += `🪙 **Max Price:** ${maxTokens.toLocaleString()} VXM\n`;
    }
    if (searchTerm) filterSummary += `**Search:** "${searchTerm}"\n`;
    if (sortBy) {
        const sortLabels = {
            'price_asc': 'Price (Low to High)',
            'price_desc': 'Price (High to Low)',
            'name_asc': 'Name (A-Z)',
            'name_desc': 'Name (Z-A)'
        };
        filterSummary += `**Sort:** ${sortLabels[sortBy]}\n`;
    }

    if (filterSummary) {
        embed.addFields({
            name: '🔧 Applied Filters',
            value: filterSummary,
            inline: false
        });
    }

    if (filteredProperties.length === 0) {
        embed.addFields({
            name: '❌ No Results',
            value: 'No properties match your filter criteria. Try adjusting your filters.',
            inline: false
        });
    } else {
        // Group properties by category for display
        const groupedProperties = {};
        filteredProperties.forEach(prop => {
            if (!groupedProperties[prop.category]) {
                groupedProperties[prop.category] = [];
            }
            groupedProperties[prop.category].push(prop);
        });

        // Display up to 25 properties (Discord embed limit)
        const displayProperties = filteredProperties.slice(0, 25);
        
        Object.entries(groupedProperties).forEach(([categoryKey, properties]) => {
            const categoryData = REAL_ESTATE_CATEGORIES[categoryKey];
            const propertyList = properties.map(prop => {
                const priceInTokens = tokenManager ? tokenManager.usdToTokens(prop.price) : prop.price * 1000;
                let line = `${prop.emoji} **${prop.name}** - 🪙 ${priceInTokens.toLocaleString()} VXM`;
                if (prop.monthlyReturn) {
                    const monthlyTokens = tokenManager ? tokenManager.usdToTokens(prop.monthlyReturn) : prop.monthlyReturn * 1000;
                    line += ` (📈 ${monthlyTokens.toLocaleString()} VXM/month)`;
                }
                return line;
            }).join('\n');

            embed.addFields({
                name: `${categoryData.emoji} ${categoryData.name}`,
                value: propertyList,
                inline: true
            });
        });

        if (filteredProperties.length > 25) {
            embed.addFields({
                name: '📋 Note',
                value: `Showing first 25 results. ${filteredProperties.length - 25} more properties available.`,
                inline: false
            });
        }
    }

    // Add quick filter buttons
    const quickFilterButtons = [
        new ButtonBuilder()
            .setCustomId('filter_apartments')
            .setLabel('Apartments')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🏢'),
        new ButtonBuilder()
            .setCustomId('filter_houses')
            .setLabel('Houses')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🏘️'),
        new ButtonBuilder()
            .setCustomId('filter_vehicles')
            .setLabel('Vehicles')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🚗'),
        new ButtonBuilder()
            .setCustomId('filter_businesses')
            .setLabel('Businesses')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🏢')
    ];

    const row1 = new ActionRowBuilder().addComponents(quickFilterButtons);
    
    const sortButtons = [
        new ButtonBuilder()
            .setCustomId('sort_price_low')
            .setLabel('Price ↑')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('sort_price_high')
            .setLabel('Price ↓')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('sort_name_az')
            .setLabel('A-Z')
            .setStyle(ButtonStyle.Primary)
    ];

    const row2 = new ActionRowBuilder().addComponents(sortButtons);

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [row1, row2]
    });
}

async function handleBusinessIncome(interaction, user, wallet, tatsuDesign) {
    try {
        // Get user's business purchases
        const purchases = await storage.getUserPurchases(user.id, 'real_estate');
        const businessPurchases = purchases.filter(purchase => {
            const businessNames = [
                'Food Truck', 'Coffee Shop', 'Restaurant', 
                'Tech Startup', 'Real Estate Agency', 'Investment Firm'
            ];
            return businessNames.includes(purchase.title);
        });

        const embed = new EmbedBuilder()
            .setTitle('💰 Business Income Report')
            .setDescription(`${user.username}'s business portfolio performance`)
            .setColor('#2B2D31')
            .setTimestamp();

        if (businessPurchases.length === 0) {
            embed.addFields({
                name: '🏢 No Businesses Owned',
                value: 'You haven\'t purchased any businesses yet.\nBusinesses provide monthly returns on your investment!\n\nUse `/realestate filter category:businesses` to see available businesses.',
                inline: false
            });
        } else {
            let totalMonthlyIncome = 0;
            let totalInvestment = 0;
            let businessList = '';

            businessPurchases.forEach(purchase => {
                const businessData = REAL_ESTATE_CATEGORIES.businesses.items.find(
                    item => item.name === purchase.title
                );
                
                if (businessData) {
                    const monthlyReturn = businessData.monthlyReturn;
                    const investment = parseFloat(purchase.price);
                    
                    totalMonthlyIncome += monthlyReturn;
                    totalInvestment += investment;
                    
                    const tokenManager = interaction.client.tokenManager;
                    const investmentTokens = tokenManager ? tokenManager.usdToTokens(investment) : investment * 1000;
                    const monthlyTokens = tokenManager ? tokenManager.usdToTokens(monthlyReturn) : monthlyReturn * 1000;
                    
                    businessList += `${businessData.emoji} **${purchase.title}**\n`;
                    businessList += `🪙 Investment: ${investmentTokens.toLocaleString()} VXM\n`;
                    businessList += `📈 Monthly: ${monthlyTokens.toLocaleString()} VXM\n\n`;
                }
            });

            const yearlyIncome = totalMonthlyIncome * 12;

            embed.addFields(
                {
                    name: '📊 Portfolio Summary',
                    value: `🪙 **Total Investment:** ${(tokenManager ? tokenManager.usdToTokens(totalInvestment) : totalInvestment * 1000).toLocaleString()} VXM\n📈 **Monthly Income:** ${(tokenManager ? tokenManager.usdToTokens(totalMonthlyIncome) : totalMonthlyIncome * 1000).toLocaleString()} VXM\n💰 **Yearly Income:** ${(tokenManager ? tokenManager.usdToTokens(yearlyIncome) : yearlyIncome * 1000).toLocaleString()} VXM`,
                    inline: false
                },
                {
                    name: '🏢 Your Businesses',
                    value: businessList,
                    inline: false
                }
            );

            // Calculate next payout (simulate monthly payouts)
            const now = new Date();
            const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
            const timeUntilPayout = nextMonth - now;
            const daysUntilPayout = Math.ceil(timeUntilPayout / (1000 * 60 * 60 * 24));

            embed.addFields({
                name: '⏰ Next Payout',
                value: `**In ${daysUntilPayout} days**\n**Amount:** $${totalMonthlyIncome}`,
                inline: true
            });

            // Add income projection
            const tokenManager = interaction.client.tokenManager;
            const monthlyTokens = tokenManager ? tokenManager.usdToTokens(totalMonthlyIncome) : totalMonthlyIncome * 1000;
            
            embed.addFields({
                name: '💎 Token Projection',
                value: `**Monthly:** ${monthlyTokens.toLocaleString()} Vexium\n**Yearly:** ${(monthlyTokens * 12).toLocaleString()} Vexium`,
                inline: true
            });
        }

        // Current balance
        const balance = parseFloat(wallet.balance || 0);
        const tokenManager = interaction.client.tokenManager;
        const usdBalance = tokenManager ? tokenManager.tokensToUsd(balance).toFixed(2) : (balance * 0.001).toFixed(2);
        
        embed.addFields({
            name: '💳 Current Balance',
            value: `${balance.toLocaleString()} Vexium ($${usdBalance})`,
            inline: false
        });

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });

    } catch (error) {
        console.error('Error displaying business income:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Error loading business income report. Please try again.',
            flags: 64
        });
    }
}

async function handleSellProperty(interaction, user, wallet, tatsuDesign) {
    try {
        // Get user's real estate purchases
        const purchases = await storage.getUserPurchases(user.id, 'real_estate');
        
        if (purchases.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle('❌ No Properties to Sell')
                .setDescription('You don\'t own any real estate properties yet.\n\nUse `/realestate browse` to purchase properties first.')
                .setColor('#ED4245')
                .setTimestamp();
            
            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
            return;
        }

        // Calculate inflation rates based on time owned (simple inflation system)
        const now = new Date();
        const propertiesWithInflation = purchases.map(purchase => {
            const purchaseDate = new Date(purchase.createdAt);
            const monthsOwned = Math.floor((now - purchaseDate) / (1000 * 60 * 60 * 24 * 30));
            
            // Inflation rate: 0.5% per month (6% annually)
            const inflationRate = monthsOwned * 0.005;
            const originalPrice = parseFloat(purchase.price);
            const immediateValue = originalPrice * 0.8; // 80% immediate sell value
            const inflatedValue = originalPrice * (1 + inflationRate);
            
            return {
                ...purchase,
                originalPrice,
                immediateValue,
                inflatedValue,
                monthsOwned,
                inflationRate: inflationRate * 100 // Convert to percentage
            };
        });

        // Create sell property selection menu
        const sellOptions = propertiesWithInflation.map((property, index) => {
            const profit = property.inflatedValue > property.originalPrice ? 
                `+$${(property.inflatedValue - property.originalPrice).toFixed(2)}` : 
                `$${property.inflatedValue.toFixed(2)}`;
            
            return {
                label: property.title,
                value: `sell_${index}`,
                description: `Immediate: $${property.immediateValue.toFixed(2)} | Inflated: ${profit}`,
                emoji: property.emoji || '🏠'
            };
        });

        const sellMenu = new StringSelectMenuBuilder()
            .setCustomId('property_sell_select')
            .setPlaceholder('Select a property to sell...')
            .addOptions(sellOptions);

        const embed = new EmbedBuilder()
            .setTitle('💵 Sell Real Estate Properties')
            .setDescription('Choose a property to sell. You have two options:\n\n' +
                '🔥 **Immediate Sale**: Sell now for 80% of original price\n' +
                '📈 **Market Value**: Wait for inflation to increase value over time\n\n' +
                '*Inflation Rate: 0.5% per month (6% annually)*')
            .setColor('#2B2D31')
            .setTimestamp();

        // Add properties overview
        let propertiesOverview = '';
        propertiesWithInflation.forEach(property => {
            const isProfit = property.inflatedValue > property.originalPrice;
            const profitText = isProfit ? 
                `📈 **Profit**: +$${(property.inflatedValue - property.originalPrice).toFixed(2)}` :
                `📉 **Value**: $${property.inflatedValue.toFixed(2)}`;
            
            propertiesOverview += `${property.emoji || '🏠'} **${property.title}**\n`;
            propertiesOverview += `💰 **Original**: $${property.originalPrice.toFixed(2)}\n`;
            propertiesOverview += `🔥 **Immediate**: $${property.immediateValue.toFixed(2)}\n`;
            propertiesOverview += `${profitText}\n`;
            propertiesOverview += `⏰ **Owned**: ${property.monthsOwned} months\n\n`;
        });

        embed.addFields({
            name: '🏘️ Your Properties',
            value: propertiesOverview,
            inline: false
        });

        const row = new ActionRowBuilder()
            .addComponents(sellMenu);

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], components: [row] });

    } catch (error) {
        console.error('Error displaying sell properties:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Error loading your properties. Please try again.',
            flags: 64
        });
    }
}