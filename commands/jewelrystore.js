const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');
const { storage } = require('../server/storage');

// Helper function to convert USD to VXM
async function convertUSDtoVXM(usdAmount, interaction = null) {
    try {
        // Try to get price from client.priceService if interaction is available
        let vxmPriceUSD = null;
        
        if (interaction && interaction.client && interaction.client.priceService) {
            vxmPriceUSD = interaction.client.priceService.getCurrentPrice();
        }
        
        if (vxmPriceUSD && vxmPriceUSD > 0) {
            return Math.ceil(usdAmount / vxmPriceUSD);
        }
        
        // Fallback: Use $0.001 per VXM
        return Math.ceil(usdAmount / 0.001);
    } catch (error) {
        console.error('Error converting USD to VXM:', error);
        return Math.ceil(usdAmount / 0.001);
    }
}

// Helper function to calculate total with fees (5% transaction fee)
function calculateWithFees(amount) {
    return Math.ceil(amount * 1.05); // 5% fee
}

// Jewelry Store Categories with XP and Work Payout bonuses
const JEWELRY_CATEGORIES = {
    rings: {
        name: '💍 Rings',
        emoji: '💍',
        description: 'Elegant rings that symbolize wealth and status',
        items: [
            { 
                name: 'Silver Band', 
                price: 75, 
                description: 'Simple sterling silver band', 
                emoji: '⚪',
                bonuses: { xp: 5, work: 3 } // +5% XP, +3% work payout
            },
            { 
                name: 'Gold Ring', 
                price: 200, 
                description: '18K gold ring with classic design', 
                emoji: '🟡',
                bonuses: { xp: 10, work: 5 }
            },
            { 
                name: 'Diamond Ring', 
                price: 650, 
                description: '2-carat diamond solitaire ring', 
                emoji: '💎',
                bonuses: { xp: 15, work: 10 }
            },
            { 
                name: 'Platinum Band', 
                price: 1200, 
                description: 'Rare platinum ring with engraved patterns', 
                emoji: '⚪',
                bonuses: { xp: 20, work: 15 }
            },
            { 
                name: 'Black Diamond Ring', 
                price: 2500, 
                description: 'Exclusive black diamond statement piece', 
                emoji: '⚫',
                bonuses: { xp: 28, work: 20 }
            }
        ]
    },
    necklaces: {
        name: '📿 Necklaces',
        emoji: '📿',
        description: 'Stunning necklaces that command attention',
        items: [
            { 
                name: 'Silver Chain', 
                price: 90, 
                description: 'Delicate sterling silver chain', 
                emoji: '⚪',
                bonuses: { xp: 5, work: 3 }
            },
            { 
                name: 'Gold Chain', 
                price: 300, 
                description: '24K gold Cuban link chain', 
                emoji: '🟡',
                bonuses: { xp: 12, work: 7 }
            },
            { 
                name: 'Diamond Pendant', 
                price: 800, 
                description: 'Dazzling diamond heart pendant', 
                emoji: '💎',
                bonuses: { xp: 18, work: 12 }
            },
            { 
                name: 'Platinum Necklace', 
                price: 1500, 
                description: 'Luxurious platinum statement necklace', 
                emoji: '⚪',
                bonuses: { xp: 22, work: 16 }
            },
            { 
                name: 'Ruby Collar', 
                price: 3000, 
                description: 'Imperial ruby collar necklace', 
                emoji: '🔴',
                bonuses: { xp: 30, work: 22 }
            }
        ]
    },
    watches: {
        name: '⌚ Watches',
        emoji: '⌚',
        description: 'Luxury timepieces that define success',
        items: [
            { 
                name: 'Stainless Steel Watch', 
                price: 150, 
                description: 'Classic stainless steel chronograph', 
                emoji: '⌚',
                bonuses: { xp: 8, work: 5 }
            },
            { 
                name: 'Gold Rolex', 
                price: 500, 
                description: 'Iconic gold Rolex Submariner', 
                emoji: '🟡',
                bonuses: { xp: 15, work: 10 }
            },
            { 
                name: 'Diamond Patek Philippe', 
                price: 1300, 
                description: 'Diamond-encrusted Patek Philippe Nautilus', 
                emoji: '💎',
                bonuses: { xp: 20, work: 15 }
            },
            { 
                name: 'Platinum Audemars', 
                price: 2200, 
                description: 'Platinum Audemars Piguet Royal Oak', 
                emoji: '⚪',
                bonuses: { xp: 25, work: 18 }
            },
            { 
                name: 'Royal Oak Concept', 
                price: 4000, 
                description: 'Ultra-rare Royal Oak Concept Tourbillon', 
                emoji: '👑',
                bonuses: { xp: 32, work: 24 }
            }
        ]
    },
    bracelets: {
        name: '📿 Bracelets',
        emoji: '📿',
        description: 'Exquisite bracelets that showcase refinement',
        items: [
            { 
                name: 'Silver Bangle', 
                price: 60, 
                description: 'Minimalist silver bangle', 
                emoji: '⚪',
                bonuses: { xp: 4, work: 2 }
            },
            { 
                name: 'Gold Bracelet', 
                price: 250, 
                description: 'Solid gold link bracelet', 
                emoji: '🟡',
                bonuses: { xp: 10, work: 6 }
            },
            { 
                name: 'Diamond Tennis Bracelet', 
                price: 900, 
                description: 'Classic diamond tennis bracelet', 
                emoji: '💎',
                bonuses: { xp: 18, work: 12 }
            },
            { 
                name: 'Platinum Cuff', 
                price: 1700, 
                description: 'Statement platinum cuff bracelet', 
                emoji: '⚪',
                bonuses: { xp: 24, work: 17 }
            },
            { 
                name: 'Emerald Bracelet', 
                price: 3200, 
                description: 'Royal emerald and diamond bracelet', 
                emoji: '🟢',
                bonuses: { xp: 30, work: 22 }
            }
        ]
    },
    earrings: {
        name: '👂 Earrings',
        emoji: '💫',
        description: 'Brilliant earrings that sparkle with prestige',
        items: [
            { 
                name: 'Silver Studs', 
                price: 45, 
                description: 'Simple silver stud earrings', 
                emoji: '⚪',
                bonuses: { xp: 3, work: 2 }
            },
            { 
                name: 'Gold Hoops', 
                price: 180, 
                description: 'Classic gold hoop earrings', 
                emoji: '🟡',
                bonuses: { xp: 8, work: 5 }
            },
            { 
                name: 'Diamond Studs', 
                price: 550, 
                description: '1-carat diamond stud earrings', 
                emoji: '💎',
                bonuses: { xp: 14, work: 9 }
            },
            { 
                name: 'Platinum Drops', 
                price: 1100, 
                description: 'Elegant platinum drop earrings', 
                emoji: '⚪',
                bonuses: { xp: 19, work: 13 }
            },
            { 
                name: 'Sapphire Chandelier', 
                price: 2300, 
                description: 'Stunning sapphire chandelier earrings', 
                emoji: '🔵',
                bonuses: { xp: 26, work: 19 }
            }
        ]
    },
    brooches: {
        name: '🎗️ Brooches',
        emoji: '🎗️',
        description: 'Rare collectible brooches that represent ultimate status',
        items: [
            { 
                name: 'Silver Pin', 
                price: 120, 
                description: 'Vintage silver decorative pin', 
                emoji: '⚪',
                bonuses: { xp: 6, work: 4 }
            },
            { 
                name: 'Vintage Gold Brooch', 
                price: 400, 
                description: 'Art nouveau gold brooch', 
                emoji: '🟡',
                bonuses: { xp: 13, work: 8 }
            },
            { 
                name: 'Art Deco Diamond', 
                price: 1000, 
                description: 'Rare Art Deco diamond brooch', 
                emoji: '💎',
                bonuses: { xp: 19, work: 13 }
            },
            { 
                name: 'Royal Platinum Brooch', 
                price: 2000, 
                description: 'Royal family platinum brooch replica', 
                emoji: '⚪',
                bonuses: { xp: 25, work: 18 }
            },
            { 
                name: 'Crown Jewel Brooch', 
                price: 5000, 
                description: 'THE ultimate status symbol - Crown Jewel replica', 
                emoji: '👑',
                bonuses: { xp: 35, work: 25 }
            }
        ]
    }
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('jewelrystore')
        .setDescription('💎 Browse the luxury jewelry store and flaunt your status')
        .addSubcommand(subcommand =>
            subcommand
                .setName('browse')
                .setDescription('Browse the jewelry collection')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('collection')
                .setDescription('View your jewelry collection')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('equipped')
                .setDescription('View your currently equipped jewelry')
        ),

    async execute(interaction) {
        // Handle button interactions - these don't have subcommands
        if (interaction.isButton()) {
            return await this.handleButtonInteraction(interaction);
        }

        const subcommand = interaction.options.getSubcommand();

        // Get or create user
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

        // Get user's profile for equipped jewelry
        let profile = await storage.getProfile(user.id);
        if (!profile) {
            profile = await storage.createProfile({ userId: user.id });
        }

        switch (subcommand) {
            case 'browse':
                await handleBrowseJewelry(interaction);
                break;
            case 'collection':
                await handleMyJewelry(interaction, user, wallet, profile);
                break;
            case 'equipped':
                await handleEquippedJewelry(interaction, user, profile);
                break;
        }
    },

    async handleButtonInteraction(interaction) {
        const customId = interaction.customId;

        // Handle back to browse
        if (customId === 'jewelry_back') {
            return await handleBrowseJewelry(interaction);
        }

        // Handle category selection
        if (customId.startsWith('jewelry_category_')) {
            const category = customId.split('_')[2];
            return await handleCategoryView(interaction, category);
        }

        // Handle quick collection access
        if (customId === 'jewelry_collection_quick') {
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }

            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                wallet = await storage.createWallet({
                    userId: user.id,
                    balance: '0'
                });
            }

            let profile = await storage.getProfile(user.id);
            if (!profile) {
                profile = await storage.createProfile({ userId: user.id });
            }

            return await handleMyJewelry(interaction, user, wallet, profile);
        }

        // Handle jewelry purchase (jewelry_buy_category_itemname)
        if (customId.startsWith('jewelry_buy_')) {
            const parts = customId.replace('jewelry_buy_', '').split('_');
            const category = parts[0];
            const itemName = parts.slice(1).join('_');
            return await handlePurchaseJewelry(interaction, category, itemName);
        }

        // Handle jewelry equip (jewelry_equip_jewelryKey)
        if (customId.startsWith('jewelry_equip_')) {
            const jewelryKey = customId.replace('jewelry_equip_', '');
            return await handleEquipJewelry(interaction, jewelryKey);
        }

        // Handle jewelry unequip
        if (customId === 'jewelry_unequip') {
            return await handleUnequipJewelry(interaction);
        }

        // Handle jewelry sell (jewelry_sell_jewelryKey)
        if (customId.startsWith('jewelry_sell_')) {
            const jewelryKey = customId.replace('jewelry_sell_', '');
            return await handleSellJewelry(interaction, jewelryKey);
        }
    },

    JEWELRY_CATEGORIES // Export for use in other modules
};

// Browse jewelry categories
async function handleBrowseJewelry(interaction) {
    const embed = new EmbedBuilder()
        .setTitle('💎 VEXIUM LUXURY JEWELRY BOUTIQUE')
        .setDescription('\`\`\`\n╔═══════════════════════════════════════════╗\n║     PRESTIGE · POWER · PROSPERITY        ║\n╚═══════════════════════════════════════════╝\n\`\`\`\n' +
                     '**✨ Welcome to the most exclusive jewelry boutique in Vexium!**\n\n' +
                     'Each piece provides **passive bonuses** to your XP gains and work payouts.\n' +
                     'Equip jewelry to showcase your status and boost your earnings!\n\n' +
                     '**🎁 Bonuses:** Every jewelry item grants:\n' +
                     '• **XP Boost** - Earn more XP from all activities\n' +
                     '• **Work Payout Boost** - Earn more VXM from work commands\n\n' +
                     '*Select a category below to browse our exclusive collection:*')
        .setColor('#FFD700')
        .setFooter({ text: '💍 Flex your wealth • Boost your gains • Dominate the economy' })
        .setTimestamp();

    // Create category buttons
    const buttons = [];
    for (const [categoryKey, category] of Object.entries(JEWELRY_CATEGORIES)) {
        buttons.push(
            new ButtonBuilder()
                .setCustomId(`jewelry_category_${categoryKey}`)
                .setLabel(category.name)
                .setStyle(ButtonStyle.Primary)
                .setEmoji(category.emoji)
        );
    }

    // Add my collection button
    buttons.push(
        new ButtonBuilder()
            .setCustomId('jewelry_collection_quick')
            .setLabel('My Collection')
            .setStyle(ButtonStyle.Success)
            .setEmoji('👑')
    );

    // Split into rows (5 buttons per row max)
    const rows = [];
    for (let i = 0; i < buttons.length; i += 5) {
        rows.push(new ActionRowBuilder().addComponents(buttons.slice(i, i + 5)));
    }

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: rows
    });
}

// View category items
async function handleCategoryView(interaction, categoryKey) {
    const category = JEWELRY_CATEGORIES[categoryKey];
    if (!category) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Invalid category selected.',
            ephemeral: true
        });
    }

    const embed = new EmbedBuilder()
        .setTitle(`${category.emoji} ${category.name.toUpperCase()}`)
        .setDescription(`**${category.description}**\n\n*Select an item below to purchase:*`)
        .setColor('#FFD700')
        .setFooter({ text: 'All purchases include a 5% transaction fee' })
        .setTimestamp();

    // Add items as fields
    for (const item of category.items) {
        const priceUSD = item.price;
        const priceVXM = await convertUSDtoVXM(priceUSD, interaction);
        const totalWithFees = calculateWithFees(priceVXM);

        embed.addFields({
            name: `${item.emoji} ${item.name}`,
            value: `*${item.description}*\n` +
                   `**💰 Price:** ${totalWithFees.toLocaleString()} VXM (~$${priceUSD})\n` +
                   `**📈 XP Boost:** +${item.bonuses.xp}%\n` +
                   `**💼 Work Boost:** +${item.bonuses.work}%`,
            inline: false
        });
    }

    // Create purchase buttons
    const buttons = [];
    for (const item of category.items) {
        const itemKey = item.name.toLowerCase().replace(/\s+/g, '_');
        buttons.push(
            new ButtonBuilder()
                .setCustomId(`jewelry_buy_${categoryKey}_${itemKey}`)
                .setLabel(item.name)
                .setStyle(ButtonStyle.Success)
                .setEmoji(item.emoji)
        );
    }

    // Add back button
    buttons.push(
        new ButtonBuilder()
            .setCustomId('jewelry_back')
            .setLabel('Back to Categories')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('◀️')
    );

    // Split into rows (5 buttons per row max)
    const rows = [];
    for (let i = 0; i < buttons.length; i += 5) {
        rows.push(new ActionRowBuilder().addComponents(buttons.slice(i, i + 5)));
    }

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: rows
    });
}

// Purchase jewelry
async function handlePurchaseJewelry(interaction, categoryKey, itemName) {
    const category = JEWELRY_CATEGORIES[categoryKey];
    if (!category) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Invalid category.',
            ephemeral: true
        });
    }

    const item = category.items.find(i => i.name.toLowerCase().replace(/\s+/g, '_') === itemName);
    if (!item) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Invalid item.',
            ephemeral: true
        });
    }

    // Get user and wallet
    let user = await storage.getUserByDiscordId(interaction.user.id);
    if (!user) {
        user = await storage.createUser({
            discordId: interaction.user.id,
            username: interaction.user.username,
            avatarUrl: interaction.user.displayAvatarURL()
        });
    }

    let wallet = await storage.getWallet(user.id);
    if (!wallet) {
        wallet = await storage.createWallet({
            userId: user.id,
            balance: '0'
        });
    }

    // Calculate price with fees
    const priceUSD = item.price;
    const priceVXM = await convertUSDtoVXM(priceUSD, interaction);
    const totalWithFees = calculateWithFees(priceVXM);
    const currentBalance = parseFloat(wallet.balance || wallet.vexiumBalance || '0');

    // Check if user can afford
    if (currentBalance < totalWithFees) {
        const embed = new EmbedBuilder()
            .setColor('#FF0000')
            .setTitle('❌ Insufficient Funds')
            .setDescription(`You need **${totalWithFees.toLocaleString()} VXM** to purchase this item.\n\nYour balance: **${Math.floor(currentBalance).toLocaleString()} VXM**\nShortfall: **${Math.ceil(totalWithFees - currentBalance).toLocaleString()} VXM**`)
            .setFooter({ text: 'Earn more VXM with /work or /daily!' });

        return await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            ephemeral: true
        });
    }

    // Check if user already owns this jewelry
    const jewelryKey = `jewelry_${categoryKey}_${itemName}`;
    const inventory = await storage.getUserInventory(user.id);
    
    if (inventory && inventory[jewelryKey]) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: `❌ You already own the **${item.emoji} ${item.name}**! You can only purchase each item once.`,
            ephemeral: true
        });
    }

    // Deduct from wallet
    const newBalance = currentBalance - totalWithFees;
    await storage.updateWallet(user.id, {
        balance: newBalance.toString()
    });

    // Add to inventory with full metadata
    const itemData = {
        ...item,
        category: categoryKey,
        categoryName: category.name,
        purchasePrice: totalWithFees,
        purchaseDate: new Date().toISOString()
    };
    
    await storage.setInventoryItem(user.id, jewelryKey, itemData);

    // Record transaction
    await storage.createTransaction({
        fromUserId: user.id,
        toUserId: null,
        amount: totalWithFees.toString(),
        transactionType: 'jewelry_purchase',
        description: `Purchased ${item.name} from Jewelry Store`,
        status: 'completed'
    });

    // Success embed
    const embed = new EmbedBuilder()
        .setTitle('✨ PURCHASE SUCCESSFUL!')
        .setDescription(`**Congratulations!** You are now the proud owner of:\n\n` +
                     `${item.emoji} **${item.name}**\n*${item.description}*\n\n` +
                     `**💰 Paid:** ${totalWithFees.toLocaleString()} VXM\n` +
                     `**💳 New Balance:** ${Math.floor(newBalance).toLocaleString()} VXM\n\n` +
                     `**📈 Bonuses (when equipped):**\n` +
                     `• +${item.bonuses.xp}% XP from all activities\n` +
                     `• +${item.bonuses.work}% work payout\n\n` +
                     `*Use the buttons below to equip your new jewelry!*`)
        .setColor('#00FF00')
        .setFooter({ text: '💎 Luxury jewelry • Status elevated' })
        .setTimestamp();

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId(`jewelry_equip_${jewelryKey}`)
                .setLabel('Equip Now')
                .setStyle(ButtonStyle.Success)
                .setEmoji('✨'),
            new ButtonBuilder()
                .setCustomId('jewelry_collection_quick')
                .setLabel('View Collection')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('👑'),
            new ButtonBuilder()
                .setCustomId('jewelry_back')
                .setLabel('Browse More')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🛍️')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [row]
    });
}

// View user's jewelry collection
async function handleMyJewelry(interaction, user, wallet, profile) {
    const inventory = await storage.getUserInventory(user.id);
    const equippedKey = profile?.equippedJewelry;

    if (!inventory || Object.keys(inventory).filter(key => key.startsWith('jewelry_')).length === 0) {
        const embed = new EmbedBuilder()
            .setColor('#FFD700')
            .setTitle('👑 Your Jewelry Collection')
            .setDescription('**Your vault is empty!**\n\nVisit the jewelry store to purchase exclusive pieces and boost your earnings!')
            .setFooter({ text: 'Use /jewelrystore browse to start shopping' });

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('jewelry_back')
                    .setLabel('Browse Jewelry')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('💎')
            );

        return await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row]
        });
    }

    // Build jewelry list
    const jewelryItems = Object.entries(inventory).filter(([key]) => key.startsWith('jewelry_'));
    
    const embed = new EmbedBuilder({
        title: '👑 YOUR LUXURY JEWELRY VAULT',
        description: `**Total Items:** ${jewelryItems.length}\n` +
                     `**Currently Equipped:** ${equippedKey ? '✨ Yes' : '❌ None'}\n\n` +
                     '*Your exclusive collection:*',
        color: '#FFD700',
        footer: `💰 Portfolio Value • ${interaction.user.username}'s Collection`
    });

    let totalValue = 0;

    for (const [jewelryKey, data] of jewelryItems) {
        const isEquipped = jewelryKey === equippedKey;
        
        // Try to get full item data
        let itemData = data;
        
        // Fallback: Reconstruct from catalog if needed
        if (!itemData.bonuses) {
            const parts = jewelryKey.split('_');
            const categoryKey = parts[1];
            const itemName = parts.slice(2).join('_');
            const category = JEWELRY_CATEGORIES[categoryKey];
            const catalogItem = category?.items.find(i => i.name.toLowerCase().replace(/\s+/g, '_') === itemName);
            
            if (catalogItem) {
                itemData = { ...catalogItem, category: categoryKey };
            }
        }

        const purchasePrice = itemData.purchasePrice || 0;
        totalValue += purchasePrice;

        const statusIcon = isEquipped ? '✨ EQUIPPED' : '📦 Stored';
        
        embed.addFields({
            name: `${itemData.emoji} ${itemData.name} ${isEquipped ? '✨' : ''}`,
            value: `*${itemData.description}*\n` +
                   `**Status:** ${statusIcon}\n` +
                   `**📈 XP Boost:** +${itemData.bonuses?.xp || 0}%\n` +
                   `**💼 Work Boost:** +${itemData.bonuses?.work || 0}%\n` +
                   `**💰 Purchase Price:** ${purchasePrice.toLocaleString()} VXM\n` +
                   `**💸 Sell Value:** ${Math.floor(purchasePrice * 0.7).toLocaleString()} VXM (70%)`,
            inline: false
        });
    }

    // Add total value
    embed.addFields({
        name: '💎 Total Collection Value',
        value: `**${totalValue.toLocaleString()} VXM**`,
        inline: false
    });

    // Create buttons for equip/sell
    const buttons = [];
    
    for (const [jewelryKey, data] of jewelryItems.slice(0, 20)) { // Limit to first 20 for button space
        let itemData = data;
        
        // Fallback reconstruction
        if (!itemData.name) {
            const parts = jewelryKey.split('_');
            const categoryKey = parts[1];
            const itemName = parts.slice(2).join('_');
            const category = JEWELRY_CATEGORIES[categoryKey];
            const catalogItem = category?.items.find(i => i.name.toLowerCase().replace(/\s+/g, '_') === itemName);
            if (catalogItem) itemData = catalogItem;
        }

        const isEquipped = jewelryKey === equippedKey;

        if (!isEquipped) {
            buttons.push(
                new ButtonBuilder()
                    .setCustomId(`jewelry_equip_${jewelryKey}`)
                    .setLabel(itemData.name)
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('✨')
            );
        }

        buttons.push(
            new ButtonBuilder()
                .setCustomId(`jewelry_sell_${jewelryKey}`)
                .setLabel(itemData.name)
                .setStyle(ButtonStyle.Danger)
                .setEmoji('💸')
        );
    }

    // Add unequip button if something is equipped
    if (equippedKey) {
        buttons.unshift(
            new ButtonBuilder()
                .setCustomId('jewelry_unequip')
                .setLabel('Unequip Current')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📦')
        );
    }

    // Add back button
    buttons.push(
        new ButtonBuilder()
            .setCustomId('jewelry_back')
            .setLabel('Browse Store')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🛍️')
    );

    // Split into rows (5 buttons per row max)
    const rows = [];
    for (let i = 0; i < buttons.length; i += 5) {
        rows.push(new ActionRowBuilder().addComponents(buttons.slice(i, i + 5)));
    }

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: rows.slice(0, 5) // Discord max 5 action rows
    });
}

// Equip jewelry
async function handleEquipJewelry(interaction, jewelryKey) {
    let user = await storage.getUserByDiscordId(interaction.user.id);
    if (!user) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ User not found.',
            ephemeral: true
        });
    }

    let profile = await storage.getProfile(user.id);
    if (!profile) {
        profile = await storage.createProfile({ userId: user.id });
    }

    // Check if user owns this jewelry
    const inventory = await storage.getUserInventory(user.id);
    if (!inventory || !inventory[jewelryKey]) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ You do not own this jewelry item.',
            ephemeral: true
        });
    }

    // Get item data
    let itemData = inventory[jewelryKey];
    
    // Fallback reconstruction
    if (!itemData.bonuses) {
        const parts = jewelryKey.split('_');
        const categoryKey = parts[1];
        const itemName = parts.slice(2).join('_');
        const category = JEWELRY_CATEGORIES[categoryKey];
        const catalogItem = category?.items.find(i => i.name.toLowerCase().replace(/\s+/g, '_') === itemName);
        
        if (catalogItem) {
            itemData = { ...catalogItem, category: categoryKey };
        }
    }

    // Update profile with equipped jewelry
    await storage.updateProfile(user.id, {
        equippedJewelry: jewelryKey
    });

    const embed = new EmbedBuilder()
        .setColor('#FFD700')
        .setTitle('✨ JEWELRY EQUIPPED!')
        .setDescription(`You are now wearing:\n\n` +
                       `${itemData.emoji} **${itemData.name}**\n*${itemData.description}*\n\n` +
                       `**Active Bonuses:**\n` +
                       `• +${itemData.bonuses?.xp || 0}% XP from all activities\n` +
                       `• +${itemData.bonuses?.work || 0}% work payout\n\n` +
                       `*These bonuses are now active on all your earnings!*`)
        .setFooter({ text: '💎 Status elevated • Earnings boosted' });

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('jewelry_collection_quick')
                .setLabel('View Collection')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('👑'),
            new ButtonBuilder()
                .setCustomId('jewelry_back')
                .setLabel('Browse Store')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🛍️')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [row]
    });
}

// Unequip jewelry
async function handleUnequipJewelry(interaction) {
    let user = await storage.getUserByDiscordId(interaction.user.id);
    if (!user) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ User not found.',
            ephemeral: true
        });
    }

    let profile = await storage.getProfile(user.id);
    if (!profile || !profile.equippedJewelry) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ You do not have any jewelry equipped.',
            ephemeral: true
        });
    }

    // Update profile to remove equipped jewelry
    await storage.updateProfile(user.id, {
        equippedJewelry: null
    });

    const embed = new EmbedBuilder()
        .setColor('#808080')
        .setTitle('📦 JEWELRY UNEQUIPPED')
        .setDescription(`Your jewelry has been stored in your collection.\n\nYour XP and work bonuses are now inactive.`)
        .setFooter({ text: 'Equip jewelry anytime to reactivate bonuses' });

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('jewelry_collection_quick')
                .setLabel('View Collection')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('👑'),
            new ButtonBuilder()
                .setCustomId('jewelry_back')
                .setLabel('Browse Store')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🛍️')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [row]
    });
}

// Sell jewelry
async function handleSellJewelry(interaction, jewelryKey) {
    let user = await storage.getUserByDiscordId(interaction.user.id);
    if (!user) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ User not found.',
            ephemeral: true
        });
    }

    // Check if user owns this jewelry
    const inventory = await storage.getUserInventory(user.id);
    if (!inventory || !inventory[jewelryKey]) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ You do not own this jewelry item.',
            ephemeral: true
        });
    }

    let itemData = inventory[jewelryKey];
    
    // Fallback reconstruction
    if (!itemData.bonuses) {
        const parts = jewelryKey.split('_');
        const categoryKey = parts[1];
        const itemName = parts.slice(2).join('_');
        const category = JEWELRY_CATEGORIES[categoryKey];
        const catalogItem = category?.items.find(i => i.name.toLowerCase().replace(/\s+/g, '_') === itemName);
        
        if (catalogItem) {
            itemData = { ...catalogItem, category: categoryKey };
            // Try to get purchase price from transaction history
            const transactions = await storage.getTransactionHistory(user.id);
            const purchaseTx = transactions.find(tx => 
                tx.transactionType === 'jewelry_purchase' && 
                tx.description.includes(itemData.name)
            );
            if (purchaseTx) {
                itemData.purchasePrice = parseFloat(purchaseTx.amount);
            } else {
                // Fallback: calculate from USD price (no interaction available in this context)
                const priceVXM = await convertUSDtoVXM(catalogItem.price, null);
                itemData.purchasePrice = calculateWithFees(priceVXM);
            }
        }
    }

    const purchasePrice = itemData.purchasePrice || 0;
    const sellPrice = Math.floor(purchasePrice * 0.7); // 70% refund

    // Get wallet
    let wallet = await storage.getWallet(user.id);
    if (!wallet) {
        wallet = await storage.createWallet({
            userId: user.id,
            balance: '0'
        });
    }

    const currentBalance = parseFloat(wallet.balance || wallet.vexiumBalance || '0');
    const newBalance = currentBalance + sellPrice;

    // Update wallet
    await storage.updateWallet(user.id, {
        balance: newBalance.toString()
    });

    // Remove from inventory
    await storage.deleteInventoryItem(user.id, jewelryKey);

    // If this was equipped, unequip it
    const profile = await storage.getProfile(user.id);
    if (profile?.equippedJewelry === jewelryKey) {
        await storage.updateProfile(user.id, {
            equippedJewelry: null
        });
    }

    // Record transaction
    await storage.createTransaction({
        fromUserId: null,
        toUserId: user.id,
        amount: sellPrice.toString(),
        transactionType: 'jewelry_sale',
        description: `Sold ${itemData.name} to Jewelry Store`,
        status: 'completed'
    });

    const embed = new EmbedBuilder()
        .setColor('#FFA500')
        .setTitle('💸 JEWELRY SOLD')
        .setDescription(`You have sold:\n\n` +
                       `${itemData.emoji} **${itemData.name}**\n\n` +
                       `**💰 Received:** ${sellPrice.toLocaleString()} VXM (70% of purchase price)\n` +
                       `**💳 New Balance:** ${Math.floor(newBalance).toLocaleString()} VXM`)
        .setFooter({ text: 'Thank you for your business!' });

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('jewelry_collection_quick')
                .setLabel('View Collection')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('👑'),
            new ButtonBuilder()
                .setCustomId('jewelry_back')
                .setLabel('Browse Store')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🛍️')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [row]
    });
}

// View equipped jewelry
async function handleEquippedJewelry(interaction, user, profile) {
    const equippedKey = profile?.equippedJewelry;

    if (!equippedKey) {
        const embed = new EmbedBuilder()
            .setColor('#808080')
            .setTitle('📦 NO JEWELRY EQUIPPED')
            .setDescription('**You are not wearing any jewelry.**\n\nEquip jewelry from your collection to activate XP and work bonuses!')
            .setFooter({ text: 'Use /jewelrystore collection to view your items' });

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('jewelry_collection_quick')
                    .setLabel('View Collection')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('👑'),
                new ButtonBuilder()
                    .setCustomId('jewelry_back')
                    .setLabel('Browse Store')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🛍️')
            );

        return await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row]
        });
    }

    // Get item data
    const inventory = await storage.getUserInventory(user.id);
    let itemData = inventory?.[equippedKey];

    // Fallback reconstruction
    if (!itemData || !itemData.bonuses) {
        const parts = equippedKey.split('_');
        const categoryKey = parts[1];
        const itemName = parts.slice(2).join('_');
        const category = JEWELRY_CATEGORIES[categoryKey];
        const catalogItem = category?.items.find(i => i.name.toLowerCase().replace(/\s+/g, '_') === itemName);
        
        if (catalogItem) {
            itemData = { ...catalogItem, category: categoryKey };
        }
    }

    if (!itemData) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Equipped jewelry data not found.',
            ephemeral: true
        });
    }

    const embed = new EmbedBuilder()
        .setColor('#FFD700')
        .setTitle('✨ CURRENTLY EQUIPPED JEWELRY')
        .setDescription(`${itemData.emoji} **${itemData.name}**\n*${itemData.description}*\n\n` +
                       `**Active Bonuses:**\n` +
                       `• +${itemData.bonuses?.xp || 0}% XP from all activities\n` +
                       `• +${itemData.bonuses?.work || 0}% work payout\n\n` +
                       `*These bonuses are currently active on all your earnings!*`)
        .setFooter({ text: '💎 Prestige activated • Earnings boosted' });

    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('jewelry_unequip')
                .setLabel('Unequip')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📦'),
            new ButtonBuilder()
                .setCustomId('jewelry_collection_quick')
                .setLabel('View Collection')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('👑'),
            new ButtonBuilder()
                .setCustomId('jewelry_back')
                .setLabel('Browse Store')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🛍️')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [row]
    });
}
