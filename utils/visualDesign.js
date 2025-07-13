// Enhanced Visual Design System for Vexium Bot
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

class VisualDesignSystem {
    constructor(emojiManager = null) {
        this.emojiManager = emojiManager;
        // Rich color palette with gradients and themes
        this.colors = {
            // Primary brand colors
            vexium: '#8B5CF6',        // Purple gradient
            gold: '#FFD700',          // Gold accents
            emerald: '#10B981',       // Success green
            crimson: '#EF4444',       // Error red
            azure: '#3B82F6',         // Info blue
            amber: '#F59E0B',         // Warning yellow
            
            // Gradient themes
            nightfall: '#1A1B23',     // Dark theme
            cosmic: '#2D1B69',        // Deep purple
            aurora: '#6366F1',        // Bright purple
            sunset: '#F97316',        // Orange-red
            ocean: '#0EA5E9',         // Blue
            forest: '#059669',        // Green
            
            // Status colors
            online: '#22C55E',
            idle: '#FBBF24',
            dnd: '#F87171',
            offline: '#6B7280'
        };

        // Dynamic emoji mapping that uses custom Discord emojis when available
        this.emojiMappings = {
            // Currency & Economy
            vexium: 'diamond',
            coins: 'PixelCoin',
            gem: 'diamond',
            treasure: 'FireworkStars',
            bank: 'icon_bank',
            vault: 'security_sirfus',
            
            // Actions & Activities
            daily: 'GD_SecretCoinSpin',
            work: 'MoneySoaring',
            gamble: 'GD_UserCoinSpin',
            invest: 'StocksPepe',
            trade: 'moneybag',
            
            // Status & Indicators
            success: 'SparkleStars',
            error: 'red_fire',
            warning: '5StarsYellow',
            info: 'StarsBlue5',
            loading: 'StarsGreen5',
            
            // Special effects
            sparkle: 'SparkleStars',
            fire: 'red_fire',
            star: 'StarsPink5',
            rocket: 'MoneySoaring',
            crown: 'Crown',
            shield: 'security_sirfus',
            
            // UI Elements - fallback to Unicode
            arrow_right: '▶️',
            arrow_left: '◀️',
            arrow_up: '⬆️',
            arrow_down: '⬇️',
            button: '🔘',
            settings: '⚙️',
            
            // Ranks & Levels
            bronze: '🥉',
            silver: '🥈',
            gold: '🥇',
            diamond: 'diamond',
        };

        // Fallback emojis when custom ones aren't available
        this.emojis = {
            // Currency & Economy
            vexium: '💎',
            coins: '🪙',
            gem: '💎',
            treasure: '🏆',
            bank: '🏦',
            vault: '🔒',
            
            // Actions & Activities
            daily: '📅',
            work: '💼',
            gamble: '🎲',
            invest: '📈',
            trade: '🔄',
            
            // Status & Indicators
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️',
            loading: '⏳',
            
            // Special effects
            sparkle: '✨',
            fire: '🔥',
            star: '⭐',
            rocket: '🚀',
            crown: '👑',
            shield: '🛡️',
            
            // UI Elements
            arrow_right: '▶️',
            arrow_left: '◀️',
            arrow_up: '⬆️',
            arrow_down: '⬇️',
            button: '🔘',
            settings: '⚙️',
            
            // Ranks & Levels
            bronze: '🥉',
            silver: '🥈',
            gold: '🥇',
            diamond: '<a:diamond:1394056358420283392>',
            master: '👑',
            legend: '🌟'
        };

        // Simple Discord-friendly banners
        this.banners = {
            vexium: `🌟 **V E X I U M** 🌟\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n💎 Premium Discord Bot 💎`,
            
            economy: `💰 **E C O N O M Y   S Y S T E M** 💰\n═══════════════════════════════\n🏆 Build Your Fortune 🏆`,
            
            banking: `🏦 **B A N K I N G   H U B** 🏦\n═══════════════════════════════\n💎 Secure & Profitable 💎`,
            
            profile: `👤 **P R O F I L E   C A R D** 👤\n═══════════════════════════════\n⭐ Your Digital Identity ⭐`
        };

        // Progress bar styles
        this.progressBars = {
            standard: { fill: '█', empty: '░' },
            fancy: { fill: '▰', empty: '▱' },
            blocks: { fill: '■', empty: '□' },
            circles: { fill: '●', empty: '○' },
            diamonds: { fill: '◆', empty: '◇' }
        };
    }

    /**
     * Get emoji with custom Discord server emoji support
     */
    getEmoji(emojiName) {
        if (this.emojiManager && this.emojiMappings[emojiName]) {
            return this.emojiManager.get(this.emojiMappings[emojiName]);
        }
        return this.emojis[emojiName] || '❓';
    }

    /**
     * Create a premium banking account card
     */
    createBankingCard(user, userData) {
        const embed = new EmbedBuilder()
            .setTitle(`${this.getEmoji('bank')} PREMIUM BANKING ACCOUNT`)
            .setDescription(`${this.banners.banking}\n\n**Account Holder:** ${user.username}\n**Account ID:** \`${userData.accountNumber}\``)
            .setColor(this.colors.vexium)
            .addFields(
                { 
                    name: `${this.getEmoji('coins')} Wallet Balance`, 
                    value: `**${this.formatCurrency(userData.balance)}** Vexium\n${this.createProgressBar(userData.balance, 10000)}`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('bank')} Bank Balance`, 
                    value: `**${this.formatCurrency(userData.bankBalance)}** Vexium\n${this.createProgressBar(userData.bankBalance, 50000)}`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('invest')} Interest Rate`, 
                    value: `**${(userData.interestRate * 100).toFixed(2)}%** APY\n${this.getInterestEmoji(userData.interestRate)}`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('crown')} Credit Score`, 
                    value: `**${userData.creditScore}**/850\n${this.getCreditRating(userData.creditScore)}`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('vexium')} Total Assets`, 
                    value: `**${this.formatCurrency(userData.balance + userData.bankBalance)}** Vexium\n${this.getWealthTier(userData.balance + userData.bankBalance)}`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('success')} Account Status`, 
                    value: `${this.getAccountStatus(userData)} **ACTIVE**\n${this.getAccountBenefits(userData)}`, 
                    inline: true 
                }
            )
            .setFooter({ 
                text: `Vexium Banking • Secure • Profitable • ${user.username}`,
                iconURL: user.displayAvatarURL()
            })
            .setTimestamp();

        return embed;
    }

    /**
     * Create a premium daily reward card
     */
    createDailyRewardCard(user, rewardData) {
        const embed = new EmbedBuilder()
            .setTitle(`${this.getEmoji('star')} DAILY REWARD CLAIMED!`)
            .setDescription(`${this.banners.economy}\n\n${this.getEmoji('sparkle')} **Congratulations!** You've claimed your daily Vexium tokens!`)
            .setColor(this.colors.emerald)
            .addFields(
                { 
                    name: `${this.getEmoji('coins')} Base Reward`, 
                    value: `**${this.formatCurrency(rewardData.baseReward)}** Vexium\n${this.getEmoji('coins')} Standard daily claim`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('fire')} Streak Bonus`, 
                    value: `**${this.formatCurrency(rewardData.streakBonus)}** Vexium\n${this.getStreakEmoji(rewardData.streak)} Day ${rewardData.streak} bonus!`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('sparkle')} Total Earned`, 
                    value: `**${this.formatCurrency(rewardData.totalEarned)}** Vexium\n${this.getEmoji('gem')} Added to wallet`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('fire')} Current Streak`, 
                    value: `**${rewardData.streak}** days\n${this.createStreakBar(rewardData.streak)}`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('work')} New Balance`, 
                    value: `**${this.formatCurrency(rewardData.newBalance)}** Vexium\n${this.getBalanceTier(rewardData.newBalance)}`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('loading')} Next Claim`, 
                    value: `<t:${Math.floor(rewardData.nextClaim / 1000)}:R>\n${this.getEmoji('daily')} Come back tomorrow!`, 
                    inline: true 
                }
            )
            .setFooter({ 
                text: `Vexium Economy • Keep your streak alive! • ${user.username}`,
                iconURL: user.displayAvatarURL()
            })
            .setTimestamp();

        return embed;
    }

    /**
     * Create a premium help menu
     */
    createHelpMenu(user) {
        const embed = new EmbedBuilder()
            .setTitle(`${this.getEmoji('info')} VEXIUM COMMAND CENTER`)
            .setDescription(`${this.banners.vexium}\n\n**Welcome to the most advanced Discord economy bot!**\n\n🔹 **Command Formats:** \`/command\` or \`,command\`\n🔹 **Need help?** Click the buttons below!`)
            .setColor(this.colors.vexium)
            .addFields(
                { 
                    name: `${this.getEmoji('coins')} Economy Commands`, 
                    value: `${this.getEmoji('daily')} **Daily rewards**\n${this.getEmoji('work')} **Work system**\n${this.getEmoji('coins')} **Balance management**\n\u200b`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('bank')} Banking System`, 
                    value: `${this.getEmoji('bank')} **Account management**\n${this.getEmoji('invest')} **Investments**\n${this.getEmoji('vault')} **Secure storage**\n\u200b`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('trade')} Marketplace`, 
                    value: `${this.getEmoji('trade')} **Buy & sell items**\n${this.getEmoji('gem')} **NFT trading**\n${this.getEmoji('treasure')} **Auctions**\n\u200b`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('shield')} Profile System`, 
                    value: `${this.getEmoji('crown')} **Customization**\n${this.getEmoji('shield')} **Badges**\n${this.getEmoji('star')} **Achievements**\n\u200b`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('gem')} NFT System`, 
                    value: `${this.getEmoji('gem')} **Create collections**\n${this.getEmoji('treasure')} **Mint tokens**\n${this.getEmoji('trade')} **Trading platform**\n\u200b`, 
                    inline: true 
                },
                { 
                    name: `${this.getEmoji('settings')} Utility Tools`, 
                    value: `${this.getEmoji('settings')} **Configuration**\n${this.getEmoji('info')} **Statistics**\n${this.getEmoji('button')} **Management**\n\u200b`, 
                    inline: true 
                }
            )
            .setFooter({ 
                text: `Vexium Bot • Premium Discord Economy • ${user.username}`,
                iconURL: user.displayAvatarURL()
            })
            .setTimestamp();

        return embed;
    }

    /**
     * Format currency with commas and styling
     */
    formatCurrency(amount) {
        if (amount >= 1000000) {
            return `${(amount / 1000000).toFixed(1)}M`;
        } else if (amount >= 1000) {
            return `${(amount / 1000).toFixed(1)}K`;
        }
        return amount.toLocaleString();
    }

    /**
     * Create visual progress bars
     */
    createProgressBar(current, max, length = 10, style = 'standard') {
        const percentage = Math.min(current / max, 1);
        const filledBars = Math.round(percentage * length);
        const emptyBars = length - filledBars;
        
        const bar = this.progressBars[style];
        const progressBar = bar.fill.repeat(filledBars) + bar.empty.repeat(emptyBars);
        return `[${progressBar}] ${Math.round(percentage * 100)}%`;
    }

    /**
     * Get credit rating with emojis
     */
    getCreditRating(score) {
        if (score >= 800) return `${this.emojis.crown} LEGENDARY`;
        if (score >= 750) return `${this.emojis.diamond} EXCELLENT`;
        if (score >= 700) return `${this.emojis.gold} GOOD`;
        if (score >= 650) return `${this.emojis.silver} FAIR`;
        if (score >= 600) return `${this.emojis.bronze} POOR`;
        return `${this.emojis.error} VERY POOR`;
    }

    /**
     * Get wealth tier indicators
     */
    getWealthTier(amount) {
        if (amount >= 1000000) return `${this.emojis.crown} BILLIONAIRE`;
        if (amount >= 100000) return `${this.emojis.diamond} MILLIONAIRE`;
        if (amount >= 50000) return `${this.emojis.gold} WEALTHY`;
        if (amount >= 10000) return `${this.emojis.silver} COMFORTABLE`;
        if (amount >= 1000) return `${this.emojis.bronze} BUILDING`;
        return `${this.emojis.star} STARTER`;
    }

    /**
     * Get streak visual indicators
     */
    getStreakEmoji(streak) {
        if (streak >= 30) return `${this.emojis.crown}`;
        if (streak >= 14) return `${this.emojis.diamond}`;
        if (streak >= 7) return `${this.emojis.fire}`;
        if (streak >= 3) return `${this.emojis.star}`;
        return `${this.emojis.sparkle}`;
    }

    /**
     * Create streak progress bar
     */
    createStreakBar(streak) {
        const milestones = [7, 14, 30, 60, 100];
        let progress = '';
        
        for (let milestone of milestones) {
            if (streak >= milestone) {
                progress += `${this.emojis.fire}`;
            } else {
                progress += `${this.emojis.sparkle}`;
            }
        }
        
        return progress;
    }

    /**
     * Get account status with premium indicators
     */
    getAccountStatus(userData) {
        const totalWealth = userData.balance + userData.bankBalance;
        if (totalWealth >= 100000) return `${this.emojis.crown} PREMIUM`;
        if (totalWealth >= 50000) return `${this.emojis.diamond} GOLD`;
        if (totalWealth >= 10000) return `${this.emojis.silver} SILVER`;
        return `${this.emojis.bronze} STANDARD`;
    }

    /**
     * Get account benefits
     */
    getAccountBenefits(userData) {
        const status = this.getAccountStatus(userData);
        if (status.includes('PREMIUM')) return 'All benefits unlocked';
        if (status.includes('GOLD')) return 'Premium features';
        if (status.includes('SILVER')) return 'Enhanced rewards';
        return 'Basic benefits';
    }

    /**
     * Get interest rate emoji
     */
    getInterestEmoji(rate) {
        if (rate >= 0.1) return `${this.emojis.rocket} BOOSTED`;
        if (rate >= 0.05) return `${this.emojis.fire} STANDARD`;
        return `${this.emojis.sparkle} BASIC`;
    }

    /**
     * Get balance tier indicator
     */
    getBalanceTier(balance) {
        if (balance >= 100000) return `${this.emojis.crown} Elite Status`;
        if (balance >= 50000) return `${this.emojis.diamond} VIP Member`;
        if (balance >= 10000) return `${this.emojis.gold} Premium User`;
        if (balance >= 1000) return `${this.emojis.silver} Active Member`;
        return `${this.emojis.bronze} New Member`;
    }

    /**
     * Create premium buttons
     */
    createPremiumButtons(buttons) {
        const actionRow = new ActionRowBuilder();
        
        buttons.forEach(button => {
            const discordButton = new ButtonBuilder()
                .setCustomId(button.id)
                .setLabel(button.label)
                .setStyle(this.getButtonStyle(button.style));

            if (button.emoji) {
                discordButton.setEmoji(button.emoji);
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
            danger: ButtonStyle.Danger
        };
        return styles[style] || ButtonStyle.Secondary;
    }
}

module.exports = VisualDesignSystem;