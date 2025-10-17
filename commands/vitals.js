const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const { VitalityService, VitalityEffects, VitalityValidators } = require('../utils/vitality');
const vitalityConfig = require('../config/vitality.config');
const SafeInteractionHandler = require('../utils/safeInteraction');

// Helper function to convert USD to VXM
async function convertUSDtoVXM(usdAmount) {
    try {
        const priceService = require('../services/priceService');
        const vxmPriceUSD = await priceService.getVexiumPrice();
        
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

module.exports = {
    data: new SlashCommandBuilder()
        .setName('vitals')
        .setDescription('Manage your player vitality and health')
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View your current vitality status'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('eat')
                .setDescription('Consume food to restore hunger'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('drink')
                .setDescription('Consume beverages to restore thirst'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('sleep')
                .setDescription('Rest to restore your sleep vital'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('clean')
                .setDescription('Clean yourself to restore hygiene'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('relax')
                .setDescription('Take a mental health break')),

    async execute(interaction) {
        // Check if vitality system is enabled
        if (!vitalityConfig.enabled) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '🔒 The vitality system is currently disabled.',
                flags: 64
            });
        }

        const subcommand = interaction.options.getSubcommand(false) || 'view';
        
        try {
            switch (subcommand) {
                case 'view':
                    await handleViewVitals(interaction);
                    break;
                case 'eat':
                    await handleEat(interaction);
                    break;
                case 'drink':
                    await handleDrink(interaction);
                    break;
                case 'sleep':
                    await handleSleep(interaction);
                    break;
                case 'clean':
                    await handleClean(interaction);
                    break;
                case 'relax':
                    await handleRelax(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error in vitals command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your vitality request.',
                flags: 64
            });
        }
    },

    async handleButtonInteraction(interaction) {
        const customId = interaction.customId;
        
        try {
            if (customId.startsWith('vitals_purchase_')) {
                const itemKey = customId.replace('vitals_purchase_', '');
                await handlePurchaseItem(interaction, itemKey);
            } else if (customId === 'vitals_refresh') {
                await handleViewVitals(interaction, true);
            } else if (customId === 'vitals_shop') {
                await handleShop(interaction);
            } else if (customId === 'vitals_eat') {
                await showInventoryCategory(interaction, 'hunger');
            } else if (customId === 'vitals_drink') {
                await showInventoryCategory(interaction, 'thirst');
            } else if (customId === 'vitals_rest') {
                await showInventoryCategory(interaction, 'sleep');
            } else if (customId === 'vitals_clean') {
                await showInventoryCategory(interaction, 'hygiene');
            } else if (customId === 'vitals_relax') {
                await showInventoryCategory(interaction, 'mental');
            } else if (customId.startsWith('vitals_use_')) {
                const itemKey = customId.replace('vitals_use_', '');
                await handleUseItem(interaction, itemKey);
            }
        } catch (error) {
            console.error('Error in vitals button interaction:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your request.',
                flags: 64
            });
        }
    },

    async handleSelectMenuInteraction(interaction) {
        const customId = interaction.customId;
        
        try {
            if (customId === 'vitals_category_select') {
                const categoryKey = interaction.values[0];
                await handleCategoryItems(interaction, categoryKey);
            } else if (customId === 'vitals_item_select') {
                const itemKey = interaction.values[0];
                await handlePurchaseItem(interaction, itemKey);
            } else if (customId === 'vitals_shop_select') {
                const itemKey = interaction.values[0];
                await handlePurchaseItem(interaction, itemKey);
            }
        } catch (error) {
            console.error('Error in vitals select menu interaction:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your request.',
                flags: 64
            });
        }
    }
};

async function handleViewVitals(interaction, isUpdate = false) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const userId = user.id;

        // Apply decay before showing vitals
        const activity = await VitalityService.getActivityStatus(await VitalityService.get(userId));
        await VitalityService.decay(userId, { activity });

        // Get updated vitals
        const vitals = await VitalityService.get(userId);
        const vi = VitalityService.computeVI(vitals);
        const status = VitalityService.computeStatus(vi);

        // Calculate time since last decay
        let decayInfo = '';
        if (vitals.lastDecayAt) {
            const lastDecay = new Date(vitals.lastDecayAt);
            const now = new Date();
            const minutesSince = Math.floor((now - lastDecay) / (1000 * 60));
            const hoursSince = Math.floor(minutesSince / 60);
            const remainingMinutes = minutesSince % 60;
            
            if (hoursSince > 0) {
                decayInfo = `🕐 Last decay: ${hoursSince}h ${remainingMinutes}m ago`;
            } else {
                decayInfo = `🕐 Last decay: ${remainingMinutes}m ago`;
            }
        } else {
            decayInfo = '🕐 First check - decay starting now';
        }

        // Check property ownership for regeneration benefits
        const property = await VitalityService.checkOwnsHome(userId);
        let propertyInfo = '';
        if (property) {
            const vitalityConfig = require('../config/vitality.config');
            const regenConfig = vitalityConfig.propertyRegeneration[property.category];
            const bonuses = regenConfig ? regenConfig[property.name] : null;
            
            if (bonuses) {
                const benefits = [];
                if (bonuses.sleep) benefits.push(`😴 +${bonuses.sleep}%/hr`);
                if (bonuses.mental) benefits.push(`🧠 +${bonuses.mental}%/hr`);
                if (bonuses.hygiene) benefits.push(`🧼 +${bonuses.hygiene}%/hr`);
                
                const emoji = bonuses.emoji || '🏠';
                propertyInfo = `${emoji} **${property.name}**\n${benefits.join(' • ')}\n*(Offline regeneration)*`;
            }
        }

        // ASCII art header based on status
        let asciiArt = '';
        if (vi >= 80) {
            asciiArt = '```\n╔═══════════════════════════════╗\n║    ⚡ OPTIMAL CONDITION ⚡    ║\n╚═══════════════════════════════╝```';
        } else if (vi >= 60) {
            asciiArt = '```\n╔═══════════════════════════════╗\n║    ⚠️  WEAKENED STATE  ⚠️     ║\n╚═══════════════════════════════╝```';
        } else if (vi >= 40) {
            asciiArt = '```\n╔═══════════════════════════════╗\n║    😰 FATIGUED STATUS 😰      ║\n╚═══════════════════════════════╝```';
        } else if (vi >= 20) {
            asciiArt = '```\n╔═══════════════════════════════╗\n║    🚨 CRITICAL DANGER 🚨      ║\n╚═══════════════════════════════╝```';
        } else if (vi > 0) {
            asciiArt = '```\n╔═══════════════════════════════╗\n║   ☠️  NEAR DEATH STATE ☠️     ║\n╚═══════════════════════════════╝```';
        } else {
            asciiArt = '```\n╔═══════════════════════════════╗\n║      💀 COMATOSE 💀          ║\n╚═══════════════════════════════╝```';
        }

        // Create enhanced embed
        const embed = new EmbedBuilder()
            .setColor(VitalityEffects.getStatusColor(status.label))
            .setTitle(`${VitalityEffects.getStatusEmoji(status.label)} ${interaction.user.username}'s Vitality Monitor`)
            .setDescription(`${asciiArt}\n${VitalityEffects.getStatusDescription(status.label)}\n\n**═══ VITAL STATISTICS ═══**`)
            .addFields(
                {
                    name: '🍖 Hunger',
                    value: VitalityService.getProgressBar(vitals.hunger, 100, 'hunger'),
                    inline: true
                },
                {
                    name: '💧 Thirst',
                    value: VitalityService.getProgressBar(vitals.thirst, 100, 'thirst'),
                    inline: true
                },
                {
                    name: '😴 Sleep',
                    value: VitalityService.getProgressBar(vitals.sleep, 100, 'sleep'),
                    inline: true
                },
                {
                    name: '🧼 Hygiene',
                    value: VitalityService.getProgressBar(vitals.hygiene, 100, 'hygiene'),
                    inline: true
                },
                {
                    name: '🧠 Mental',
                    value: VitalityService.getProgressBar(vitals.mental, 100, 'mental'),
                    inline: true
                },
                {
                    name: '\u200b',
                    value: '\u200b',
                    inline: true
                },
                {
                    name: '💚 Vital Integrity (VI)',
                    value: `\`▰▰▰▰▰\` **${vi}/100**`,
                    inline: true
                },
                {
                    name: '📊 Performance Impact',
                    value: `💰 **${Math.round(status.effects.rewardMult * 100)}%** rewards\n⭐ **${Math.round(status.effects.xpMult * 100)}%** XP gain`,
                    inline: true
                },
                {
                    name: '⏱️ System Info',
                    value: decayInfo,
                    inline: true
                }
            )
            .setFooter({ text: `Status: ${status.label} • Vitals decay continuously based on activity` })
            .setTimestamp();

        // Add property info if applicable
        if (propertyInfo) {
            embed.addFields({
                name: '🏠 Property Benefits',
                value: propertyInfo,
                inline: false
            });
        }

        // Add insurance info if applicable
        if (vitals.insured) {
            const renewAt = vitals.insuranceRenewAt ? new Date(vitals.insuranceRenewAt).toLocaleDateString() : 'Unknown';
            embed.addFields({
                name: '🛡️ Insurance',
                value: `Active • Renews: ${renewAt}`,
                inline: false
            });
        }

        // Add blocked features warning
        const blockedFeatures = VitalityEffects.getBlockedFeatures(status.label);
        if (blockedFeatures.length > 0 && !blockedFeatures.includes('all')) {
            embed.addFields({
                name: '⚠️ Blocked Features',
                value: blockedFeatures.map(f => `• ${f}`).join('\n'),
                inline: false
            });
        }

        // Action buttons - one for each vital
        const row1 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('vitals_eat')
                    .setLabel('🍖 Eat')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId('vitals_drink')
                    .setLabel('💧 Drink')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId('vitals_rest')
                    .setLabel('😴 Rest')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('vitals_clean')
                    .setLabel('🧼 Clean')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId('vitals_relax')
                    .setLabel('🧠 Relax')
                    .setStyle(ButtonStyle.Success)
            );
        
        const row2 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('vitals_shop')
                    .setLabel('🛒 Shop')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId('vitals_refresh')
                    .setLabel('🔄 Refresh')
                    .setStyle(ButtonStyle.Secondary)
            );

        const payload = { embeds: [embed], components: [row1, row2] };

        if (isUpdate) {
            await SafeInteractionHandler.safeUpdate(interaction, payload);
        } else {
            await SafeInteractionHandler.safeReply(interaction, payload);
        }
    } catch (error) {
        console.error('Error viewing vitals:', error);
        throw error;
    }
}

async function handleShop(interaction) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const userId = user.id;

        // Get wallet balance
        const wallet = await storage.getWallet(userId);
        const balance = parseFloat(wallet?.balance || 0);

        // Build shop category selection embed
        const embed = new EmbedBuilder()
            .setColor('#9945ff')
            .setTitle('🛒 Vitality Shop - Categories')
            .setDescription(`**Your Balance:** ${balance.toLocaleString()} VXM\n\n**Choose a category to browse:**`)
            .setFooter({ text: 'All purchases include 5% transaction fee' });

        // Add category descriptions
        for (const [key, category] of Object.entries(vitalityConfig.categories)) {
            const categoryItems = Object.values(vitalityConfig.items).filter(item => item.category === key);
            embed.addFields({
                name: `${category.emoji} ${category.name}`,
                value: `${category.description}\n*${categoryItems.length} items available*`,
                inline: false
            });
        }

        // Create category select menu
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('vitals_category_select')
            .setPlaceholder('Choose a category')
            .addOptions(
                Object.entries(vitalityConfig.categories).map(([key, category]) => ({
                    label: category.name,
                    description: category.description,
                    value: key,
                    emoji: category.emoji
                }))
            );

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row],
            flags: 64
        });
    } catch (error) {
        console.error('Error in shop:', error);
        throw error;
    }
}

async function handleCategoryItems(interaction, categoryKey) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const userId = user.id;
        const category = vitalityConfig.categories[categoryKey];
        
        if (!category) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Category not found.',
                flags: 64
            });
        }

        // Get wallet balance
        const wallet = await storage.getWallet(userId);
        const balance = parseFloat(wallet?.balance || 0);

        // Filter items by category
        const categoryItems = Object.entries(vitalityConfig.items)
            .filter(([_, item]) => item.category === categoryKey);

        // Build category items embed
        const embed = new EmbedBuilder()
            .setColor('#9945ff')
            .setTitle(`${category.emoji} ${category.name}`)
            .setDescription(`**Your Balance:** ${balance.toLocaleString()} VXM\n\n${category.description}\n\n**Available Items:**`)
            .setFooter({ text: 'Prices shown in VXM | Select an item to purchase' });

        // Add items to embed
        for (const [key, item] of categoryItems) {
            const costVXM = await convertUSDtoVXM(item.costUSD);
            const totalCost = calculateWithFees(costVXM);
            const effects = [];
            
            if (item.hunger) effects.push(`+${item.hunger} Hunger`);
            if (item.thirst) effects.push(`+${item.thirst} Thirst`);
            if (item.sleep) {
                const sign = item.sleep > 0 ? '+' : '';
                effects.push(`${sign}${item.sleep} Sleep`);
            }
            if (item.hygiene) effects.push(`+${item.hygiene} Hygiene`);
            if (item.mental) effects.push(`+${item.mental} Mental`);

            embed.addFields({
                name: `${item.emoji} ${item.name}`,
                value: `${item.description}\n${effects.join(' • ')}\n**💰 ${totalCost.toLocaleString()} VXM**`,
                inline: true
            });
        }

        // Create item select menu (max 25 items)
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('vitals_item_select')
            .setPlaceholder('Choose an item to purchase')
            .addOptions(
                categoryItems.slice(0, 25).map(([key, item]) => ({
                    label: item.name,
                    description: `$${item.costUSD.toFixed(2)} USD`,
                    value: key,
                    emoji: item.emoji
                }))
            );

        const row1 = new ActionRowBuilder().addComponents(selectMenu);
        
        // Back button
        const row2 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('vitals_shop')
                    .setLabel('← Back to Categories')
                    .setStyle(ButtonStyle.Secondary)
            );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row1, row2],
            flags: 64
        });
    } catch (error) {
        console.error('Error showing category items:', error);
        throw error;
    }
}

async function handlePurchaseItem(interaction, itemKey) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const userId = user.id;

        // Get item details
        const item = vitalityConfig.items[itemKey];
        if (!item) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Item not found.',
                flags: 64
            });
        }

        // Calculate cost
        const costVXM = await convertUSDtoVXM(item.costUSD);
        const totalCost = calculateWithFees(costVXM);

        // Check balance
        const wallet = await storage.getWallet(userId);
        const balance = parseFloat(wallet?.balance || 0);

        if (balance < totalCost) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient balance. You need ${totalCost.toLocaleString()} VXM but have ${balance.toLocaleString()} VXM.`,
                flags: 64
            });
        }

        // Atomically deduct balance and add to inventory
        try {
            // Update wallet balance (debit)
            const newBalance = balance - totalCost;
            const updatedWallet = await storage.updateWallet(userId, { balance: newBalance.toString() });
            
            if (!updatedWallet) {
                throw new Error('Failed to update wallet balance');
            }

            // Add to inventory
            const inventoryItem = await storage.addInventoryItem(userId, itemKey, 1);
            
            if (!inventoryItem) {
                // Rollback wallet update if inventory add fails
                await storage.updateWallet(userId, { balance: balance.toString() });
                throw new Error('Failed to add item to inventory');
            }

            // Create success embed
            const embed = new EmbedBuilder()
                .setColor('#00ff00')
                .setTitle('✅ Purchase Successful!')
                .setDescription(`You purchased **${item.emoji} ${item.name}** and added it to your inventory!`)
                .addFields(
                    {
                        name: '💰 Cost',
                        value: `${totalCost.toLocaleString()} VXM`,
                        inline: true
                    },
                    {
                        name: '💳 New Balance',
                        value: `${newBalance.toLocaleString()} VXM`,
                        inline: true
                    },
                    {
                        name: '📦 In Inventory',
                        value: `Use action buttons in \`/vitals\` to consume!`,
                        inline: false
                    }
                )
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [embed],
                flags: 64
            });
        } catch (walletError) {
            console.error('Error in purchase transaction:', walletError);
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Purchase failed: ${walletError.message}`,
                flags: 64
            });
        }
    } catch (error) {
        console.error('Error purchasing item:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred during purchase.',
            flags: 64
        });
    }
}

async function handleEat(interaction) {
    await handleQuickAction(interaction, 'FOOD_MEAL', 'eat');
}

async function handleDrink(interaction) {
    await handleQuickAction(interaction, 'WATER', 'drink');
}

async function handleSleep(interaction) {
    await handleQuickAction(interaction, 'REST_6H', 'rest');
}

async function handleClean(interaction) {
    await handleQuickAction(interaction, 'SHOWER_KIT', 'clean');
}

async function handleRelax(interaction) {
    await handleQuickAction(interaction, 'MEDITATE', 'relax');
}

async function handleQuickAction(interaction, itemKey, actionVerb) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        const userId = user.id;
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const item = vitalityConfig.items[itemKey];
        const costVXM = await convertUSDtoVXM(item.costUSD);

        // Show confirmation
        const embed = new EmbedBuilder()
            .setColor('#9945ff')
            .setTitle(`${item.emoji} ${item.name}`)
            .setDescription(`Purchase this item to ${actionVerb}?`)
            .addFields(
                {
                    name: '💰 Cost',
                    value: `${costVXM.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '📈 Effects',
                    value: Object.entries(item)
                        .filter(([k, v]) => ['hunger', 'thirst', 'sleep', 'hygiene', 'mental'].includes(k))
                        .map(([k, v]) => `${k.charAt(0).toUpperCase() + k.slice(1)}: ${v > 0 ? '+' : ''}${v}`)
                        .join('\n'),
                    inline: true
                }
            );

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`vitals_purchase_${itemKey}`)
                    .setLabel('✅ Purchase')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId('vitals_shop')
                    .setLabel('🛒 View Shop')
                    .setStyle(ButtonStyle.Primary)
            );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row],
            flags: 64
        });
    } catch (error) {
        console.error(`Error in ${actionVerb} action:`, error);
        throw error;
    }
}

async function showInventoryCategory(interaction, vitalType) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const userId = user.id;
        const inventory = await storage.getUserInventory(userId);

        // Map vital type to category
        const vitalToCategory = {
            'hunger': 'FOOD',
            'thirst': 'DRINKS',
            'sleep': 'BEDS',
            'hygiene': 'HYGIENE',
            'mental': 'ACTIVITIES'
        };

        const categoryKey = vitalToCategory[vitalType];
        const categoryInfo = vitalityConfig.categories[categoryKey];

        // Filter items by category
        const categoryItems = [];
        for (const invItem of inventory) {
            const item = vitalityConfig.items[invItem.itemKey];
            if (item && item.category === categoryKey) {
                categoryItems.push({ ...invItem, ...item });
            }
        }

        if (categoryItems.length === 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `${categoryInfo.emoji} You don't have any **${categoryInfo.name}** items in your inventory!\nVisit the shop to purchase items.`,
                flags: 64
            });
        }

        // Create embed
        const embed = new EmbedBuilder()
            .setColor('#9945ff')
            .setTitle(`📦 ${categoryInfo.name} Inventory`)
            .setDescription(`Select an item to use:`);

        for (const item of categoryItems) {
            const effects = [];
            if (item.hunger) effects.push(`+${item.hunger} Hunger`);
            if (item.thirst) effects.push(`+${item.thirst} Thirst`);
            if (item.sleep) {
                const sign = item.sleep > 0 ? '+' : '';
                effects.push(`${sign}${item.sleep} Sleep`);
            }
            if (item.hygiene) effects.push(`+${item.hygiene} Hygiene`);
            if (item.mental) effects.push(`+${item.mental} Mental`);

            embed.addFields({
                name: `${item.emoji} ${item.name}`,
                value: `${effects.join(' • ')}\n**Quantity:** ${item.quantity}`,
                inline: true
            });
        }

        // Create buttons for each item (max 5 per row, max 5 rows)
        const rows = [];
        for (let i = 0; i < Math.min(categoryItems.length, 25); i += 5) {
            const row = new ActionRowBuilder();
            const chunk = categoryItems.slice(i, i + 5);
            
            for (const item of chunk) {
                row.addComponents(
                    new ButtonBuilder()
                        .setCustomId(`vitals_use_${item.itemKey}`)
                        .setLabel(`Use ${item.name}`)
                        .setEmoji(item.emoji)
                        .setStyle(ButtonStyle.Primary)
                );
            }
            rows.push(row);
        }

        // Add back button
        const backRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('vitals_refresh')
                    .setLabel('← Back to Vitals')
                    .setStyle(ButtonStyle.Secondary)
            );
        rows.push(backRow);

        await SafeInteractionHandler.safeUpdate(interaction, {
            embeds: [embed],
            components: rows
        });
    } catch (error) {
        console.error('Error showing inventory category:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while viewing inventory.',
            flags: 64
        });
    }
}

async function handleUseItem(interaction, itemKey) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        const userId = user.id;
        const item = vitalityConfig.items[itemKey];
        
        if (!item) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Item not found.',
                flags: 64
            });
        }

        // Check inventory
        const invItem = await storage.getInventoryItem(userId, itemKey);
        if (!invItem || invItem.quantity <= 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ You don't have any ${item.name} in your inventory!`,
                flags: 64
            });
        }

        // Build delta object from item effects
        const delta = {};
        if (item.hunger) delta.hunger = item.hunger;
        if (item.thirst) delta.thirst = item.thirst;
        if (item.sleep) delta.sleep = item.sleep;
        if (item.hygiene) delta.hygiene = item.hygiene;
        if (item.mental) delta.mental = item.mental;

        // Apply effects
        await VitalityService.applyDelta(userId, delta);

        // Remove from inventory
        const removeResult = await storage.removeInventoryItem(userId, itemKey, 1);

        if (!removeResult.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ ${removeResult.error}`,
                flags: 64
            });
        }

        // Get updated vitals
        const vitals = await VitalityService.get(userId);
        const vi = VitalityService.computeVI(vitals);

        // Create success embed
        const effects = [];
        if (item.hunger) effects.push(`+${item.hunger} Hunger`);
        if (item.thirst) effects.push(`+${item.thirst} Thirst`);
        if (item.sleep) effects.push(`${item.sleep > 0 ? '+' : ''}${item.sleep} Sleep`);
        if (item.hygiene) effects.push(`+${item.hygiene} Hygiene`);
        if (item.mental) effects.push(`+${item.mental} Mental`);

        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle(`✅ Used ${item.emoji} ${item.name}!`)
            .setDescription(effects.join('\n'))
            .addFields(
                {
                    name: '💚 Vital Integrity',
                    value: `${vi}/100`,
                    inline: true
                },
                {
                    name: '📦 Remaining',
                    value: `${removeResult.newQuantity}`,
                    inline: true
                }
            )
            .setTimestamp();

        await SafeInteractionHandler.safeUpdate(interaction, {
            embeds: [embed],
            components: [
                new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('vitals_refresh')
                            .setLabel('🔄 View Vitals')
                            .setStyle(ButtonStyle.Primary)
                    )
            ]
        });
    } catch (error) {
        console.error('Error using item:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while using the item.',
            flags: 64
        });
    }
}
