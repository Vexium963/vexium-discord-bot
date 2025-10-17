const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

class CatalogEmbedBuilder {
    constructor(tokenManager) {
        this.tokenManager = tokenManager;
        this.colors = {
            primary: '#5865F2',
            success: '#57F287',
            warning: '#FEE75C',
            error: '#ED4245',
            premium: '#FF69B4',
            info: '#00D9FF'
        };
    }

    createMarketplaceBrowse({ title, description, categories, commandPrefix, color = 'primary' }) {
        const embed = new EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .setColor(this.colors[color] || color)
            .setTimestamp();

        categories.forEach(cat => {
            const priceRange = this.calculatePriceRange(cat.items);
            
            embed.addFields({
                name: `\n${cat.emoji} ${cat.name}`,
                value: `> **${cat.tagline}**\n` +
                       `> ${cat.subtitle}\n\n` +
                       `${cat.primaryBenefit}\n` +
                       `💰 **Price Range:** ${priceRange} VXM\n` +
                       `📦 **Available:** ${cat.items.length} ${cat.itemType || 'items'}\n` +
                       (cat.tradeoff ? `⚠️ **Trade-off:** ${cat.tradeoff}\n` : '') +
                       (cat.bonus ? `✅ **Bonus:** ${cat.bonus}\n` : '') +
                       `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
                inline: false
            });
        });

        const buttons = this.createCategoryButtons(categories, commandPrefix);
        
        return { embed, buttons };
    }

    createCategoryView({ category, categoryKey, commandPrefix, color = 'premium' }) {
        const embed = new EmbedBuilder()
            .setTitle(category.viewTitle || `✨ ${category.name}`)
            .setDescription(
                `${category.viewTagline || category.tagline}\n` +
                `${category.viewDescription || category.description}\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
            )
            .setColor(this.colors[color] || color)
            .setTimestamp();

        category.items.forEach(item => {
            const value = this.formatItemDetails(item, category.itemDetailsFormatter);
            embed.addFields({
                name: `${item.emoji} ${item.name}`,
                value,
                inline: false
            });
        });

        const backButton = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`${commandPrefix}_back`)
                    .setLabel('← Back to Browse')
                    .setStyle(ButtonStyle.Secondary)
            );

        return { embed, buttons: [backButton] };
    }

    formatItemDetails(item, customFormatter) {
        if (customFormatter) {
            return customFormatter(item, this.tokenManager);
        }

        const price = this.formatPrice(item.price);
        let details = `> *${item.description}*\n\n`;
        details += `💰 **Price:** ${price} VXM\n`;

        if (item.modifiers) {
            details += this.formatModifiers(item.modifiers);
        }

        if (item.returns) {
            details += this.formatReturns(item.returns);
        }

        details += `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;
        return details;
    }

    formatModifiers(modifiers) {
        let formatted = `✨ **Benefits:**\n`;
        
        const modifierLabels = {
            mental: '🧠 Mental health decay reduction',
            sleep: '💤 Sleep decay reduction',
            hygiene: '🚿 Hygiene decay reduction',
            hunger: '🍔 Hunger decay reduction',
            thirst: '💧 Thirst decay reduction'
        };

        Object.entries(modifiers).forEach(([key, value]) => {
            if (value < 0) {
                const label = modifierLabels[key] || key;
                formatted += `   ${label}: -${Math.abs(value)}%\n`;
            } else if (value > 0) {
                const label = modifierLabels[key] || key;
                formatted += `   ${label}: +${value}%\n`;
            }
        });

        return formatted;
    }

    formatReturns(returns) {
        let formatted = '';
        
        if (returns.monthly) {
            formatted += `📈 **Monthly Return:** ${returns.monthly}%\n`;
        }
        
        if (returns.vitality) {
            formatted += `✨ **Vitality Benefits:**\n`;
            Object.entries(returns.vitality).forEach(([stat, value]) => {
                const emoji = this.getStatEmoji(stat);
                formatted += `   ${emoji} +${value}% ${stat} regeneration\n`;
            });
        }

        return formatted;
    }

    calculatePriceRange(items) {
        const prices = items.map(i => i.price);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const minTokens = this.usdToTokens(minPrice);
        const maxTokens = this.usdToTokens(maxPrice);
        return `${minTokens.toLocaleString()} - ${maxTokens.toLocaleString()}`;
    }

    formatPrice(usdPrice) {
        const tokens = this.usdToTokens(usdPrice);
        return tokens.toLocaleString();
    }

    usdToTokens(usdAmount) {
        return this.tokenManager 
            ? this.tokenManager.usdToTokens(usdAmount) 
            : usdAmount * 1000;
    }

    createCategoryButtons(categories, commandPrefix) {
        const buttonRows = [];
        const buttonsPerRow = 3;
        
        const buttons = categories.map(cat => 
            new ButtonBuilder()
                .setCustomId(`${commandPrefix}_category_${cat.key}`)
                .setLabel(cat.buttonLabel || cat.name.replace(/[^\w\s]/g, ''))
                .setStyle(cat.buttonStyle || ButtonStyle.Primary)
                .setEmoji(cat.emoji)
        );

        for (let i = 0; i < buttons.length; i += buttonsPerRow) {
            const row = new ActionRowBuilder()
                .addComponents(buttons.slice(i, i + buttonsPerRow));
            buttonRows.push(row);
        }

        return buttonRows;
    }

    getStatEmoji(stat) {
        const emojis = {
            sleep: '💤',
            mental: '🧠',
            hygiene: '🚿',
            hunger: '🍔',
            thirst: '💧'
        };
        return emojis[stat] || '✨';
    }

    createConfirmationEmbed({ title, description, item, action, color = 'warning' }) {
        const price = this.formatPrice(item.price);
        
        return new EmbedBuilder()
            .setTitle(title)
            .setDescription(
                `${description}\n\n` +
                `**Item:** ${item.emoji} ${item.name}\n` +
                `**Price:** ${price} VXM\n\n` +
                `${item.description}`
            )
            .setColor(this.colors[color] || color)
            .setTimestamp()
            .setFooter({ text: action });
    }

    createSuccessEmbed({ title, description, color = 'success' }) {
        return new EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .setColor(this.colors[color] || color)
            .setTimestamp();
    }

    createErrorEmbed({ title, description, color = 'error' }) {
        return new EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .setColor(this.colors[color] || color)
            .setTimestamp();
    }
}

module.exports = CatalogEmbedBuilder;
