const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const { VitalityService, VitalityEffects, VitalityValidators, VitalityEconomy } = require('../utils/vitality');
const vitalityConfig = require('../config/vitality.config');
const SafeInteractionHandler = require('../utils/safeInteraction');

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
            if (customId === 'vitals_shop_select') {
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

        // Create embed
        const embed = new EmbedBuilder()
            .setColor(VitalityEffects.getStatusColor(status.label))
            .setTitle(`${VitalityEffects.getStatusEmoji(status.label)} ${interaction.user.username}'s Vitality Status`)
            .setDescription(VitalityEffects.getStatusDescription(status.label))
            .addFields(
                {
                    name: '🍖 Hunger',
                    value: VitalityService.getProgressBar(Math.round(vitals.hunger)),
                    inline: true
                },
                {
                    name: '💧 Thirst',
                    value: VitalityService.getProgressBar(Math.round(vitals.thirst)),
                    inline: true
                },
                {
                    name: '😴 Sleep',
                    value: VitalityService.getProgressBar(Math.round(vitals.sleep)),
                    inline: true
                },
                {
                    name: '🧼 Hygiene',
                    value: VitalityService.getProgressBar(Math.round(vitals.hygiene)),
                    inline: true
                },
                {
                    name: '🧠 Mental',
                    value: VitalityService.getProgressBar(Math.round(vitals.mental)),
                    inline: true
                },
                {
                    name: '💚 Vital Integrity (VI)',
                    value: `${vi}/100`,
                    inline: true
                },
                {
                    name: '📊 Status Effects',
                    value: `• Rewards: ${Math.round(status.effects.rewardMult * 100)}%\n• XP: ${Math.round(status.effects.xpMult * 100)}%`,
                    inline: false
                }
            )
            .setFooter({ text: `Status: ${status.label} | Vitals decay every 30 minutes` })
            .setTimestamp();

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

        // Action buttons
        const row = new ActionRowBuilder()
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

        const payload = { embeds: [embed], components: [row] };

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

        // Build shop embed
        const embed = new EmbedBuilder()
            .setColor('#9945ff')
            .setTitle('🛒 Vitality Shop')
            .setDescription(`Your Balance: **${balance.toLocaleString()} VXM**\n\nSelect an item to purchase:`)
            .setFooter({ text: 'Prices shown in VXM | All purchases include 5% transaction fee' });

        // Add items to embed
        for (const [key, item] of Object.entries(vitalityConfig.items)) {
            const costVXM = await VitalityEconomy.convertUSDtoVXM(item.costUSD);
            const effects = [];
            if (item.hunger) effects.push(`+${item.hunger} Hunger`);
            if (item.thirst) effects.push(`+${item.thirst} Thirst`);
            if (item.sleep) effects.push(`${item.sleep > 0 ? '+' : ''}${item.sleep} Sleep`);
            if (item.hygiene) effects.push(`+${item.hygiene} Hygiene`);
            if (item.mental) effects.push(`+${item.mental} Mental`);

            embed.addFields({
                name: `${item.emoji} ${item.name}`,
                value: `${effects.join(', ')}\n**${costVXM.toLocaleString()} VXM**`,
                inline: true
            });
        }

        // Create select menu
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('vitals_shop_select')
            .setPlaceholder('Choose an item to purchase')
            .addOptions(
                Object.entries(vitalityConfig.items).map(([key, item]) => ({
                    label: item.name,
                    description: `${item.costUSD.toFixed(2)} USD`,
                    value: key,
                    emoji: item.emoji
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

async function handlePurchaseItem(interaction, itemKey) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        const userId = user.id;
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found. Please use `/start` to begin!',
                flags: 64
            });
        }

        // Purchase item
        const result = await VitalityEconomy.purchase(userId, itemKey, interaction);

        if (!result.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ ${result.errors.join('\n')}`,
                flags: 64
            });
        }

        // Create success embed
        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('✅ Purchase Successful!')
            .setDescription(`You purchased **${result.item.emoji} ${result.item.name}**`)
            .addFields(
                {
                    name: '💰 Cost',
                    value: `${result.cost.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '💳 New Balance',
                    value: `${result.newBalance.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '📊 Vitals Updated',
                    value: `VI: ${VitalityService.computeVI(result.vitals)}/100\nStatus: ${result.vitals.status}`,
                    inline: false
                }
            )
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            flags: 64
        });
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
        const costVXM = await VitalityEconomy.convertUSDtoVXM(item.costUSD);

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
