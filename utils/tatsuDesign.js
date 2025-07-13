// Tatsu-inspired design system for Vexium bot
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

class TatsuDesignSystem {
    constructor() {
        // Tatsu-inspired color palette
        this.colors = {
            primary: '#5865F2',      // Discord Blurple
            success: '#57F287',      // Success Green
            warning: '#FEE75C',      // Warning Yellow
            error: '#ED4245',        // Error Red
            secondary: '#99AAB5',    // Light Gray
            dark: '#2C2F33',         // Dark Gray
            darker: '#23272A',       // Darker Gray
            accent: '#7289DA',       // Light Blurple
            gold: '#FFD700',         // Gold for premium features
            purple: '#9B59B6',       // Purple accent
            teal: '#1ABC9C',         // Teal accent
            orange: '#E67E22'        // Orange accent
        };

        // Card templates inspired by Tatsu
        this.cardTemplates = {
            profile: {
                color: this.colors.primary,
                thumbnail: true,
                footer: true,
                fields: 'inline'
            },
            economy: {
                color: this.colors.success,
                thumbnail: true,
                footer: true,
                fields: 'mixed'
            },
            ranking: {
                color: this.colors.gold,
                thumbnail: true,
                footer: true,
                fields: 'inline'
            },
            error: {
                color: this.colors.error,
                thumbnail: false,
                footer: false,
                fields: 'normal'
            },
            info: {
                color: this.colors.secondary,
                thumbnail: false,
                footer: true,
                fields: 'normal'
            }
        };

        // Emoji sets for consistent branding
        this.emojis = {
            currency: '💰',
            level: '⭐',
            rank: '🏆',
            daily: '📅',
            work: '💼',
            bank: '🏦',
            shop: '🛒',
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️',
            loading: '⏳',
            premium: '💎',
            badge: '🏅',
            card: '🎴',
            stats: '📊',
            settings: '⚙️',
            help: '❓',
            gem: '💎',
            fire: '🔥',
            arrow_right: '➡️',
            arrow_left: '◀️',
            star: '⭐',
            crown: '👑'
        };
    }

    /**
     * Create a profile card embed similar to Tatsu
     */
    createProfileCard(user, userData) {
        const embed = new EmbedBuilder()
            .setTitle(`${this.emojis.card} ${user.username}'s Profile`)
            .setColor(this.colors.primary)
            .setThumbnail(user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();

        // Main stats (inline fields like Tatsu)
        if (userData.balance !== undefined) {
            embed.addFields({
                name: `${this.emojis.currency} Balance`,
                value: `${this.formatNumber(userData.balance)} Vexium`,
                inline: true
            });
        }

        if (userData.level !== undefined) {
            embed.addFields({
                name: `${this.emojis.level} Level`,
                value: `${userData.level}`,
                inline: true
            });
        }

        if (userData.rank !== undefined) {
            embed.addFields({
                name: `${this.emojis.rank} Rank`,
                value: `#${userData.rank}`,
                inline: true
            });
        }

        // Additional info
        if (userData.dailyStreak) {
            embed.addFields({
                name: `${this.emojis.daily} Daily Streak`,
                value: `${userData.dailyStreak} days`,
                inline: true
            });
        }

        if (userData.bankBalance !== undefined) {
            embed.addFields({
                name: `${this.emojis.bank} Bank`,
                value: `${this.formatNumber(userData.bankBalance)} Vexium`,
                inline: true
            });
        }

        // Footer with branding
        embed.setFooter({
            text: `Vexium Bot • ${user.username}`,
            iconURL: user.displayAvatarURL()
        });

        return embed;
    }

    /**
     * Create economy command embeds
     */
    createEconomyCard(title, description, amount, user, type = 'success') {
        const colors = {
            success: this.colors.success,
            warning: this.colors.warning,
            error: this.colors.error,
            info: this.colors.primary
        };

        const embed = new EmbedBuilder()
            .setTitle(`${this.emojis.currency} ${title}`)
            .setDescription(description)
            .setColor(colors[type] || this.colors.primary)
            .setThumbnail(user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();

        if (amount !== undefined) {
            embed.addFields({
                name: `${this.emojis.currency} Amount`,
                value: `${this.formatNumber(amount)} Vexium`,
                inline: true
            });
        }

        embed.setFooter({
            text: `Vexium Economy • ${user.username}`,
            iconURL: user.displayAvatarURL()
        });

        return embed;
    }

    /**
     * Create ranking/leaderboard card
     */
    createRankingCard(title, users, currentUser) {
        const embed = new EmbedBuilder()
            .setTitle(`${this.emojis.rank} ${title}`)
            .setColor(this.colors.gold)
            .setTimestamp();

        let description = '';
        if (users.length > 0) {
            users.forEach((user, index) => {
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
                description += `${medal} <@${user.discordId}> - ${this.formatNumber(user.balance)} Vexium\n`;
            });
        } else {
            description = 'No leaderboard data available yet.';
        }

        embed.setDescription(description);

        if (currentUser) {
            embed.addFields({
                name: `${this.emojis.stats} Your Position`,
                value: `Rank #${currentUser.rank} with ${this.formatNumber(currentUser.balance)} Vexium`,
                inline: false
            });
        }

        embed.setFooter({
            text: 'Vexium Leaderboard • Updates in real-time'
        });

        return embed;
    }

    /**
     * Create help command embed
     */
    createHelpCard(category, commands) {
        const embed = new EmbedBuilder()
            .setTitle(`${this.emojis.help} Help - ${category}`)
            .setColor(this.colors.primary)
            .setTimestamp();

        let description = '';
        commands.forEach(cmd => {
            description += `**/${cmd.name}** - ${cmd.description}\n`;
        });

        embed.setDescription(description);
        embed.setFooter({
            text: 'Vexium Bot • Use /help [category] for more info'
        });

        return embed;
    }

    /**
     * Create interactive buttons (Tatsu-style)
     */
    createButtons(buttons) {
        const actionRow = new ActionRowBuilder();

        buttons.forEach(button => {
            const discordButton = new ButtonBuilder()
                .setCustomId(button.id)
                .setLabel(button.label)
                .setStyle(this.getButtonStyle(button.style));

            if (button.emoji) {
                discordButton.setEmoji(button.emoji);
            }

            if (button.disabled) {
                discordButton.setDisabled(true);
            }

            actionRow.addComponents(discordButton);
        });

        return actionRow;
    }

    /**
     * Get button style
     */
    getButtonStyle(style) {
        const styles = {
            primary: ButtonStyle.Primary,
            secondary: ButtonStyle.Secondary,
            success: ButtonStyle.Success,
            danger: ButtonStyle.Danger,
            link: ButtonStyle.Link
        };
        return styles[style] || ButtonStyle.Secondary;
    }

    /**
     * Format numbers with commas (like Tatsu)
     */
    formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    /**
     * Create progress bars
     */
    createProgressBar(current, max, length = 10) {
        const percentage = Math.min(current / max, 1);
        const filledBars = Math.round(percentage * length);
        const emptyBars = length - filledBars;
        
        const progressBar = '█'.repeat(filledBars) + '░'.repeat(emptyBars);
        return `[${progressBar}] ${Math.round(percentage * 100)}%`;
    }

    /**
     * Create status indicators
     */
    createStatusIndicator(status) {
        const indicators = {
            online: '🟢',
            offline: '🔴',
            away: '🟡',
            busy: '🔴',
            active: '🟢',
            inactive: '⚫'
        };
        return indicators[status] || '⚫';
    }

    /**
     * Create notification embed
     */
    createNotification(title, message, type = 'info') {
        const colors = {
            success: this.colors.success,
            warning: this.colors.warning,
            error: this.colors.error,
            info: this.colors.primary
        };

        const icons = {
            success: this.emojis.success,
            warning: this.emojis.warning,
            error: this.emojis.error,
            info: this.emojis.info
        };

        return new EmbedBuilder()
            .setTitle(`${icons[type]} ${title}`)
            .setDescription(message)
            .setColor(colors[type])
            .setTimestamp();
    }
}

module.exports = TatsuDesignSystem;