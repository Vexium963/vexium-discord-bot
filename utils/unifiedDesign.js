const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

/**
 * Unified Design System for Vexium Bot
 * Creates consistent, clean, and professional command responses
 */
class UnifiedDesignSystem {
    constructor() {
        // Unified color palette
        this.colors = {
            primary: '#8B5CF6',      // Vexium Purple
            success: '#10B981',      // Emerald Success
            warning: '#F59E0B',      // Amber Warning
            error: '#EF4444',        // Red Error
            info: '#3B82F6',         // Blue Info
            gold: '#FFD700',         // Gold Premium
            secondary: '#6B7280',    // Gray Secondary
            dark: '#1F2937',         // Dark Gray
            accent: '#8B5CF6',       // Purple Accent
            white: '#FFFFFF'         // White
        };

        // Unified emoji system
        this.emojis = {
            // Status
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️',
            loading: '⏳',
            
            // Economy
            token: '💎',
            bank: '🏦',
            wallet: '👛',
            money: '💰',
            chart: '📈',
            deposit: '💵',
            withdraw: '💸',
            
            // User
            profile: '👤',
            level: '⭐',
            badge: '🏆',
            streak: '🔥',
            
            // Actions
            link: '🔗',
            settings: '⚙️',
            help: '❓',
            next: '➡️',
            back: '⬅️',
            
            // Categories
            marketplace: '🛒',
            investment: '📊',
            realestate: '🏠',
            nft: '🎨'
        };

        // Progress bar characters
        this.progressChars = {
            filled: '█',
            empty: '▒',
            start: '▐',
            end: '▌'
        };
    }

    /**
     * Format numbers with commas
     */
    formatNumber(number) {
        return number.toLocaleString();
    }

    /**
     * Create progress bar
     */
    createProgressBar(current, max, length = 10) {
        const percentage = Math.min(current / max, 1);
        const filled = Math.round(percentage * length);
        const empty = length - filled;
        
        return `${this.progressChars.start}${this.progressChars.filled.repeat(filled)}${this.progressChars.empty.repeat(empty)}${this.progressChars.end}`;
    }

    /**
     * Create standard embed base
     */
    createEmbed(title, description, color = this.colors.primary) {
        return new EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .setColor(color)
            .setTimestamp()
            .setFooter({ text: 'Vexium Economy System' });
    }

    /**
     * Create success embed
     */
    createSuccessEmbed(title, description) {
        return this.createEmbed(
            `${this.emojis.success} ${title}`,
            description,
            this.colors.success
        );
    }

    /**
     * Create error embed
     */
    createErrorEmbed(title, description) {
        return this.createEmbed(
            `${this.emojis.error} ${title}`,
            description,
            this.colors.error
        );
    }

    /**
     * Create warning embed
     */
    createWarningEmbed(title, description) {
        return this.createEmbed(
            `${this.emojis.warning} ${title}`,
            description,
            this.colors.warning
        );
    }

    /**
     * Create info embed
     */
    createInfoEmbed(title, description) {
        return this.createEmbed(
            `${this.emojis.info} ${title}`,
            description,
            this.colors.info
        );
    }

    /**
     * Create economy embed with token branding
     */
    createEconomyEmbed(title, description, balance = null) {
        const embed = this.createEmbed(
            `${this.emojis.token} ${title}`,
            description,
            this.colors.primary
        );

        if (balance !== null) {
            embed.addFields({
                name: `${this.emojis.wallet} Current Balance`,
                value: `${this.formatNumber(balance)} Vexium`,
                inline: true
            });
        }

        return embed;
    }

    /**
     * Create profile card embed
     */
    createProfileEmbed(user, profile, stats = {}) {
        const embed = new EmbedBuilder()
            .setTitle(`${this.emojis.profile} ${profile.fullName || profile.firstName + ' ' + profile.lastName}`)
            .setDescription('Vexium Profile Overview')
            .setColor(this.colors.primary)
            .setThumbnail(user.avatarUrl)
            .setTimestamp()
            .setFooter({ text: 'Vexium Economy System' });

        // Add profile fields
        if (profile.age) {
            embed.addFields({
                name: '🎂 Age',
                value: profile.age.toString(),
                inline: true
            });
        }

        if (profile.location) {
            embed.addFields({
                name: '📍 Location',
                value: profile.location,
                inline: true
            });
        }

        // Add stats if provided
        if (stats.level) {
            embed.addFields({
                name: `${this.emojis.level} Level`,
                value: stats.level.toString(),
                inline: true
            });
        }

        if (stats.streak) {
            embed.addFields({
                name: `${this.emojis.streak} Streak`,
                value: `${stats.streak} days`,
                inline: true
            });
        }

        return embed;
    }

    /**
     * Create banking embed
     */
    createBankingEmbed(title, description, balance = null, interestRate = null) {
        const embed = this.createEmbed(
            `${this.emojis.bank} ${title}`,
            description,
            this.colors.primary
        );

        if (balance !== null) {
            embed.addFields({
                name: `${this.emojis.money} Bank Balance`,
                value: `${this.formatNumber(balance)} Vexium`,
                inline: true
            });
        }

        if (interestRate !== null) {
            embed.addFields({
                name: `${this.emojis.chart} Interest Rate`,
                value: `${interestRate}%`,
                inline: true
            });
        }

        return embed;
    }

    /**
     * Create marketplace embed
     */
    createMarketplaceEmbed(title, description, items = []) {
        const embed = this.createEmbed(
            `${this.emojis.marketplace} ${title}`,
            description,
            this.colors.primary
        );

        items.forEach((item, index) => {
            embed.addFields({
                name: `${index + 1}. ${item.name}`,
                value: `${this.emojis.money} ${this.formatNumber(item.price)} Vexium`,
                inline: true
            });
        });

        return embed;
    }

    /**
     * Create standard button row
     */
    createButtonRow(buttons) {
        const actionRow = new ActionRowBuilder();
        
        buttons.forEach(button => {
            const btn = new ButtonBuilder()
                .setCustomId(button.id)
                .setLabel(button.label)
                .setStyle(button.style || ButtonStyle.Primary);
            
            if (button.emoji) {
                btn.setEmoji(button.emoji);
            }
            
            actionRow.addComponents(btn);
        });

        return actionRow;
    }

    /**
     * Create navigation buttons
     */
    createNavButtons(showBack = true, showNext = true, customButtons = []) {
        const buttons = [];

        if (showBack) {
            buttons.push({
                id: 'nav_back',
                label: 'Back',
                emoji: this.emojis.back,
                style: ButtonStyle.Secondary
            });
        }

        // Add custom buttons
        buttons.push(...customButtons);

        if (showNext) {
            buttons.push({
                id: 'nav_next',
                label: 'Next',
                emoji: this.emojis.next,
                style: ButtonStyle.Primary
            });
        }

        return this.createButtonRow(buttons);
    }

    /**
     * Create help section embed
     */
    createHelpEmbed(category, commands) {
        const embed = this.createEmbed(
            `${this.emojis.help} ${category} Commands`,
            `Available commands in the ${category} category`,
            this.colors.info
        );

        commands.forEach(cmd => {
            embed.addFields({
                name: `/${cmd.name}`,
                value: cmd.description,
                inline: false
            });
        });

        return embed;
    }

    /**
     * Create loading embed
     */
    createLoadingEmbed(message = 'Processing...') {
        return this.createEmbed(
            `${this.emojis.loading} Loading`,
            message,
            this.colors.secondary
        );
    }

    /**
     * Create tier indicator
     */
    getTierIndicator(amount) {
        if (amount >= 1000000) return '💎 DIAMOND';
        if (amount >= 500000) return '🏆 GOLD';
        if (amount >= 100000) return '🥈 SILVER';
        if (amount >= 10000) return '🥉 BRONZE';
        return '⭐ STARTER';
    }

    /**
     * Create wealth status
     */
    getWealthStatus(balance) {
        const tier = this.getTierIndicator(balance);
        const progress = this.createProgressBar(balance, 1000000, 8);
        
        return {
            tier,
            progress,
            formatted: this.formatNumber(balance)
        };
    }
}

module.exports = UnifiedDesignSystem;