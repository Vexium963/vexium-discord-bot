const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

class BadgeShowcase {
    constructor(emojiManager = null) {
        this.emojiManager = emojiManager;
        this.animationFrames = {
            sparkle: ['✨', '⭐', '🌟', '💫', '✨'],
            pulse: ['●', '◐', '◑', '◒', '◓', '◔', '◕', '○'],
            wave: ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'],
            bounce: ['⬇️', '↙️', '⬅️', '↖️', '⬆️', '↗️', '➡️', '↘️']
        };
        
        this.rarityEffects = {
            common: { color: '#95a5a6', effect: 'sparkle', speed: 2000 },
            uncommon: { color: '#2ecc71', effect: 'pulse', speed: 1500 },
            rare: { color: '#3498db', effect: 'wave', speed: 1200 },
            epic: { color: '#9b59b6', effect: 'bounce', speed: 1000 },
            legendary: { color: '#f39c12', effect: 'sparkle', speed: 800 }
        };
        
        this.showcaseThemes = {
            gallery: {
                title: '🏛️ Badge Gallery',
                description: 'Your prestigious collection of achievements',
                layout: 'grid'
            },
            trophy: {
                title: '🏆 Trophy Case',
                description: 'Displaying your finest accomplishments',
                layout: 'showcase'
            },
            timeline: {
                title: '⏰ Achievement Timeline',
                description: 'Your journey through Vexium milestones',
                layout: 'chronological'
            },
            rarity: {
                title: '💎 Rarity Collection',
                description: 'Organized by badge rarity and prestige',
                layout: 'rarity'
            }
        };
    }

    /**
     * Create animated badge showcase embed
     */
    createShowcaseEmbed(userId, badges, theme = 'gallery', currentPage = 0) {
        const themeConfig = this.showcaseThemes[theme];
        const badgesPerPage = 6;
        const totalPages = Math.ceil(badges.length / badgesPerPage);
        const currentBadges = badges.slice(currentPage * badgesPerPage, (currentPage + 1) * badgesPerPage);
        
        const embed = new EmbedBuilder()
            .setTitle(themeConfig.title)
            .setDescription(themeConfig.description)
            .setColor('#ffd700')
            .setTimestamp();

        if (badges.length === 0) {
            embed.setDescription('🎯 Start earning badges by completing activities!\n\n• Use `/daily` to claim your daily reward\n• Complete `/work` tasks to earn tokens\n• Open a `/acc` bank account\n• Try risk activities like `/rob`');
            return { embed, components: [] };
        }

        // Add collection stats
        const rarityCount = this.getRarityStats(badges);
        const pepstatsEmoji = this.getPepstatsEmoji();
        embed.addFields({
            name: `${pepstatsEmoji} Collection Statistics`,
            value: `**Total Badges:** ${badges.length}\n${Object.entries(rarityCount).map(([rarity, count]) => `${this.getRarityEmoji(rarity)} ${rarity}: ${count}`).join('\n')}`,
            inline: true
        });

        // Add badges based on theme layout
        if (themeConfig.layout === 'grid') {
            this.addGridLayout(embed, currentBadges);
        } else if (themeConfig.layout === 'showcase') {
            this.addShowcaseLayout(embed, currentBadges);
        } else if (themeConfig.layout === 'chronological') {
            this.addTimelineLayout(embed, currentBadges);
        } else if (themeConfig.layout === 'rarity') {
            this.addRarityLayout(embed, currentBadges);
        }

        // Add pagination info
        if (totalPages > 1) {
            embed.setFooter({ text: `Page ${currentPage + 1} of ${totalPages} • ${badges.length} total badges` });
        }

        // No navigation components (buttons removed)
        
        return { embed, components: [] };
    }

    /**
     * Add grid layout for badges
     */
    addGridLayout(embed, badges) {
        const rows = [];
        for (let i = 0; i < badges.length; i += 3) {
            const row = badges.slice(i, i + 3);
            const rowText = row.map(badge => {
                const effect = this.rarityEffects[badge.rarity];
                const animation = this.getAnimationFrame(effect.effect, 0);
                
                // Special handling for banker badge emoji
                let badgeEmoji = badge.emoji || '🏆';
                if (badge.name && badge.name.toLowerCase().includes('banker')) {
                    badgeEmoji = this.getSparklestarEmoji();
                }
                
                return `${animation} ${badgeEmoji} **${badge.name || 'Badge'}**\n${badge.description || 'Achievement badge'}`;
            }).join('\n\n');
            rows.push(rowText);
        }
        
        rows.forEach((row, index) => {
            embed.addFields({
                name: `\u200b`,
                value: row,
                inline: false
            });
        });
    }

    /**
     * Add showcase layout for badges
     */
    addShowcaseLayout(embed, badges) {
        badges.forEach(badge => {
            const effect = this.rarityEffects[badge.rarity];
            const animation = this.getAnimationFrame(effect.effect, 0);
            const earnedDate = badge.awardedAt ? new Date(badge.awardedAt).toLocaleDateString() : 'Recently';
            
            // Special handling for banker badge emoji
            let badgeEmoji = badge.emoji || '🏆';
            if (badge.name && badge.name.toLowerCase().includes('banker')) {
                badgeEmoji = this.getSparklestarEmoji();
            }
            
            embed.addFields({
                name: `${animation} ${badgeEmoji} ${badge.name || 'Badge'}`,
                value: `${badge.description || 'Achievement badge'}\n${this.getRarityEmoji(badge.rarity)} **${badge.rarity.toUpperCase()}**\n📅 Earned: ${earnedDate}`,
                inline: true
            });
        });
    }

    /**
     * Add timeline layout for badges
     */
    addTimelineLayout(embed, badges) {
        // Sort badges by earned date
        const sortedBadges = badges.sort((a, b) => {
            const dateA = new Date(a.awardedAt || Date.now());
            const dateB = new Date(b.awardedAt || Date.now());
            return dateB - dateA;
        });

        let timelineText = '';
        sortedBadges.forEach((badge, index) => {
            const effect = this.rarityEffects[badge.rarity];
            const animation = this.getAnimationFrame(effect.effect, 0);
            const earnedDate = badge.awardedAt ? new Date(badge.awardedAt).toLocaleDateString() : 'Recently';
            const connector = index === sortedBadges.length - 1 ? '└' : '├';
            
            // Special handling for banker badge emoji
            let badgeEmoji = badge.emoji || '🏆';
            if (badge.name && badge.name.toLowerCase().includes('banker')) {
                badgeEmoji = this.getSparklestarEmoji();
            }
            
            timelineText += `${connector}─ ${animation} ${badgeEmoji} **${badge.name || 'Badge'}**\n`;
            timelineText += `   📅 ${earnedDate} • ${this.getRarityEmoji(badge.rarity)} ${badge.rarity}\n`;
            if (index < sortedBadges.length - 1) timelineText += '│\n';
        });

        embed.addFields({
            name: '📈 Achievement Timeline',
            value: timelineText || 'No badges earned yet',
            inline: false
        });
    }

    /**
     * Add rarity layout for badges
     */
    addRarityLayout(embed, badges) {
        const rarityGroups = this.groupByRarity(badges);
        
        Object.entries(rarityGroups).forEach(([rarity, groupBadges]) => {
            if (groupBadges.length === 0) return;
            
            const effect = this.rarityEffects[rarity];
            const badgeList = groupBadges.map(badge => {
                const animation = this.getAnimationFrame(effect.effect, 0);
                return `${animation} ${badge.emoji || '🏆'} ${badge.name || 'Badge'}`;
            }).join('\n');
            
            embed.addFields({
                name: `${this.getRarityEmoji(rarity)} ${rarity.toUpperCase()} (${groupBadges.length})`,
                value: badgeList,
                inline: true
            });
        });
    }

    /**
     * Create animated showcase with cycling frames
     */
    async createAnimatedShowcase(interaction, userId, badges, theme = 'gallery') {
        const showcaseData = this.createShowcaseEmbed(userId, badges, theme, 0);
        
        // Send initial showcase
        await interaction.reply({
            embeds: [showcaseData.embed],
            components: showcaseData.components
        });

        // Start animation cycle
        this.startAnimationCycle(interaction, userId, badges, theme);
    }

    /**
     * Start animation cycle for showcase
     */
    startAnimationCycle(interaction, userId, badges, theme = 'gallery', currentPage = 0) {
        let frameIndex = 0;
        
        const animationInterval = setInterval(async () => {
            try {
                const showcaseData = this.createAnimatedShowcaseFrame(userId, badges, theme, currentPage, frameIndex);
                
                await interaction.editReply({
                    embeds: [showcaseData.embed],
                    components: showcaseData.components
                });
                
                frameIndex = (frameIndex + 1) % 8;
            } catch (error) {
                console.error('Animation cycle error:', error);
                clearInterval(animationInterval);
            }
        }, 1000);

        // Stop animation after 30 seconds
        setTimeout(() => {
            clearInterval(animationInterval);
        }, 30000);

        // Store interval for cleanup
        interaction.animationInterval = animationInterval;
    }

    /**
     * Create animated frame for showcase
     */
    createAnimatedShowcaseFrame(userId, badges, theme, currentPage, frameIndex) {
        const themeConfig = this.showcaseThemes[theme];
        const badgesPerPage = 6;
        const totalPages = Math.ceil(badges.length / badgesPerPage);
        const currentBadges = badges.slice(currentPage * badgesPerPage, (currentPage + 1) * badgesPerPage);
        
        const embed = new EmbedBuilder()
            .setTitle(themeConfig.title)
            .setDescription(themeConfig.description)
            .setColor('#ffd700')
            .setTimestamp();

        if (badges.length === 0) {
            embed.setDescription('🎯 Start earning badges by completing activities!\n\n• Use `/daily` to claim your daily reward\n• Complete `/work` tasks to earn tokens\n• Open a `/acc` bank account\n• Try risk activities like `/rob`');
            return { embed, components: [] };
        }

        // Add animated collection stats
        const rarityCount = this.getRarityStats(badges);
        const pepstatsEmoji = this.getPepstatsEmoji();
        embed.addFields({
            name: `${pepstatsEmoji} Collection Statistics`,
            value: `**Total Badges:** ${badges.length}\n${Object.entries(rarityCount).map(([rarity, count]) => `${this.getRarityEmoji(rarity)} ${rarity}: ${count}`).join('\n')}`,
            inline: true
        });

        // Add animated badges
        currentBadges.forEach(badge => {
            const effect = this.rarityEffects[badge.rarity];
            const animation = this.getAnimationFrame(effect.effect, frameIndex);
            const earnedDate = badge.awardedAt ? new Date(badge.awardedAt).toLocaleDateString() : 'Recently';
            
            // Special handling for banker badge emoji
            let badgeEmoji = badge.emoji || '🏆';
            if (badge.name && badge.name.toLowerCase().includes('banker')) {
                badgeEmoji = this.getSparklestarEmoji();
            }
            
            embed.addFields({
                name: `${animation} ${badgeEmoji} ${badge.name || 'Badge'}`,
                value: `${badge.description || 'Achievement badge'}\n${this.getRarityEmoji(badge.rarity)} **${badge.rarity.toUpperCase()}**\n📅 Earned: ${earnedDate}`,
                inline: true
            });
        });

        // Add pagination info
        if (totalPages > 1) {
            embed.setFooter({ text: `Page ${currentPage + 1} of ${totalPages} • ${badges.length} total badges` });
        }

        // No navigation components (buttons removed)
        
        return { embed, components: [] };
    }

    /**
     * Create showcase navigation buttons
     */
    createShowcaseButtons(theme, currentPage, totalPages, badgeCount) {
        const components = [];
        
        // Navigation buttons
        if (totalPages > 1) {
            const navRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`showcase_prev_${theme}_${currentPage}`)
                        .setLabel('Previous')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('⬅️')
                        .setDisabled(currentPage === 0),
                    new ButtonBuilder()
                        .setCustomId(`showcase_next_${theme}_${currentPage}`)
                        .setLabel('Next')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('➡️')
                        .setDisabled(currentPage === totalPages - 1)
                );
            components.push(navRow);
        }

        // Theme selection buttons
        const themeRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`showcase_theme_gallery_${currentPage}`)
                    .setLabel('Gallery')
                    .setStyle(theme === 'gallery' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                    .setEmoji('🏛️'),
                new ButtonBuilder()
                    .setCustomId(`showcase_theme_trophy_${currentPage}`)
                    .setLabel('Trophy')
                    .setStyle(theme === 'trophy' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                    .setEmoji('🏆'),
                new ButtonBuilder()
                    .setCustomId(`showcase_theme_timeline_${currentPage}`)
                    .setLabel('Timeline')
                    .setStyle(theme === 'timeline' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                    .setEmoji('⏰'),
                new ButtonBuilder()
                    .setCustomId(`showcase_theme_rarity_${currentPage}`)
                    .setLabel('Rarity')
                    .setStyle(theme === 'rarity' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                    .setEmoji('💎')
            );
        components.push(themeRow);

        // Action buttons
        if (badgeCount > 0) {
            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`showcase_animate_${theme}_${currentPage}`)
                        .setLabel('Animate')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('✨'),
                    new ButtonBuilder()
                        .setCustomId(`showcase_share_${theme}_${currentPage}`)
                        .setLabel('Share')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('🔗'),

                    new ButtonBuilder()
                        .setCustomId(`showcase_stats_${theme}_${currentPage}`)
                        .setLabel('Stats')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('📊')
                );
            components.push(actionRow);
        }

        return components;
    }

    /**
     * Get animation frame for effect
     */
    getAnimationFrame(effect, frameIndex) {
        const frames = this.animationFrames[effect] || this.animationFrames.sparkle;
        return frames[frameIndex % frames.length];
    }

    /**
     * Get rarity emoji
     */
    getRarityEmoji(rarity) {
        const rarityEmojis = {
            common: '⚪',
            uncommon: '🟢',
            rare: '🔵',
            epic: '🟣',
            legendary: '🟡'
        };
        return rarityEmojis[rarity] || '⚪';
    }

    /**
     * Get pepstats Discord emoji
     */
    getPepstatsEmoji() {
        if (this.emojiManager) {
            return this.emojiManager.getEmoji('pepstats') || '📊';
        }
        return '📊';
    }

    /**
     * Get sparklestar Discord emoji
     */
    getSparklestarEmoji() {
        if (this.emojiManager) {
            return this.emojiManager.getEmoji('sparklestar') || '✨';
        }
        return '✨';
    }

    /**
     * Get rarity statistics
     */
    getRarityStats(badges) {
        return badges.reduce((stats, badge) => {
            stats[badge.rarity] = (stats[badge.rarity] || 0) + 1;
            return stats;
        }, {});
    }

    /**
     * Group badges by rarity
     */
    groupByRarity(badges) {
        const groups = { common: [], uncommon: [], rare: [], epic: [], legendary: [] };
        badges.forEach(badge => {
            if (groups[badge.rarity]) {
                groups[badge.rarity].push(badge);
            }
        });
        return groups;
    }

    /**
     * Create badge detail showcase
     */
    createBadgeDetailShowcase(badge, allBadges) {
        const effect = this.rarityEffects[badge.rarity];
        const animation = this.getAnimationFrame(effect.effect, 0);
        
        const embed = new EmbedBuilder()
            .setTitle(`${animation} ${badge.emoji} ${badge.name}`)
            .setDescription(badge.description)
            .setColor(effect.color)
            .addFields(
                { name: `${this.getRarityEmoji(badge.rarity)} Rarity`, value: badge.rarity.toUpperCase(), inline: true },
                { name: '🏆 Category', value: badge.category || 'Achievement', inline: true },
                { name: '📅 Earned', value: badge.awardedAt ? new Date(badge.awardedAt).toLocaleDateString() : 'Recently', inline: true }
            );

        if (badge.requirements) {
            embed.addFields({
                name: '📋 Requirements',
                value: badge.requirements,
                inline: false
            });
        }

        if (badge.reward) {
            embed.addFields({
                name: '🎁 Reward',
                value: `+${badge.reward} Vexium tokens`,
                inline: false
            });
        }

        // Add progress towards next rarity
        const rarityOrder = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
        const currentRarityIndex = rarityOrder.indexOf(badge.rarity);
        const nextRarity = rarityOrder[currentRarityIndex + 1];
        
        if (nextRarity) {
            const nextRarityCount = allBadges.filter(b => b.rarity === nextRarity).length;
            const currentRarityCount = allBadges.filter(b => b.rarity === badge.rarity).length;
            embed.addFields({
                name: '🎯 Collection Progress',
                value: `${currentRarityCount} ${badge.rarity} badges • ${nextRarityCount} ${nextRarity} badges`,
                inline: false
            });
        }

        embed.setTimestamp()
            .setFooter({ text: 'Animated Badge Showcase • Part of your collection' });

        return embed;
    }
}

module.exports = { BadgeShowcase };