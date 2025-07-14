const { storage } = require('../server/storage');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

class AdvancedLeaderboardService {
    constructor(client) {
        this.client = client;
        this.initialize();
    }

    async initialize() {
        // Leaderboard categories with enhanced tracking
        this.leaderboardCategories = {
            level: {
                name: 'Level Leaderboard',
                emoji: '📊',
                description: 'Users ranked by progression level',
                color: '#4A90E2',
                field: 'level'
            },
            totalXp: {
                name: 'Total XP Leaderboard',
                emoji: '⚡',
                description: 'Users ranked by total experience points',
                color: '#F39C12',
                field: 'totalXp'
            },
            streak: {
                name: 'Streak Leaderboard',
                emoji: '🔥',
                description: 'Users ranked by daily activity streak',
                color: '#E74C3C',
                field: 'streakDays'
            },
            prestige: {
                name: 'Prestige Leaderboard',
                emoji: '💎',
                description: 'Users ranked by prestige level',
                color: '#9B59B6',
                field: 'prestigeLevel'
            },
            achievements: {
                name: 'Achievement Leaderboard',
                emoji: '🏆',
                description: 'Users ranked by achievement count',
                color: '#2ECC71',
                field: 'achievements'
            },
            features: {
                name: 'Feature Unlock Leaderboard',
                emoji: '🔓',
                description: 'Users ranked by unlocked features',
                color: '#1ABC9C',
                field: 'unlockedFeatures'
            }
        };

        // Time period options
        this.timePeriods = {
            daily: { name: 'Daily', hours: 24 },
            weekly: { name: 'Weekly', hours: 168 },
            monthly: { name: 'Monthly', hours: 720 },
            allTime: { name: 'All Time', hours: null }
        };

        // Rank tier rewards
        this.rankRewards = {
            1: { name: 'Champion', emoji: '🥇', reward: '5000 XP + Champion Badge' },
            2: { name: 'Master', emoji: '🥈', reward: '3000 XP + Master Badge' },
            3: { name: 'Expert', emoji: '🥉', reward: '2000 XP + Expert Badge' },
            'top10': { name: 'Elite', emoji: '🏅', reward: '1000 XP + Elite Badge' },
            'top25': { name: 'Skilled', emoji: '🎯', reward: '500 XP + Skilled Badge' },
            'top50': { name: 'Competitor', emoji: '⚔️', reward: '250 XP + Competitor Badge' }
        };

        console.log('✅ Advanced Leaderboard Service initialized successfully');
    }

    async getLeaderboard(guildId, category, period = 'allTime', limit = 50) {
        try {
            const categoryInfo = this.leaderboardCategories[category];
            if (!categoryInfo) {
                throw new Error(`Invalid leaderboard category: ${category}`);
            }

            // Get progression data for all users in guild
            let progressionData = [];
            
            // Try to get leaderboard data, fallback to basic structure
            try {
                if (storage.getGuildProgressionLeaderboard) {
                    progressionData = await storage.getGuildProgressionLeaderboard(guildId, categoryInfo.field, limit);
                } else {
                    // Create basic leaderboard structure for demo
                    progressionData = [
                        { userId: 'demo_user_1', level: 10, totalXp: 5000, streakDays: 30, achievements: 5, unlockedFeatures: 8 },
                        { userId: 'demo_user_2', level: 8, totalXp: 3500, streakDays: 15, achievements: 3, unlockedFeatures: 5 },
                        { userId: 'demo_user_3', level: 6, totalXp: 2200, streakDays: 8, achievements: 2, unlockedFeatures: 3 }
                    ];
                }
            } catch (error) {
                console.error('Storage function error:', error);
                progressionData = [];
            }
            
            // Calculate user stats and rankings
            const leaderboard = await Promise.all(
                progressionData.map(async (data, index) => {
                    const user = await this.client.users.fetch(data.userId).catch(() => null);
                    if (!user) return null;

                    const progression = await storage.getUserProgression(data.userId);
                    const rankTier = this.getRankTier(progression?.level || 1);

                    return {
                        rank: index + 1,
                        userId: data.userId,
                        username: user.username,
                        displayName: user.displayName,
                        avatar: user.displayAvatarURL(),
                        level: progression?.level || 1,
                        totalXp: progression?.totalXp || 0,
                        streakDays: progression?.streakDays || 0,
                        prestigeLevel: progression?.prestigeLevel || 0,
                        achievements: progression?.achievements?.length || 0,
                        unlockedFeatures: progression?.unlockedFeatures?.length || 0,
                        rankTier,
                        value: data[categoryInfo.field] || 0
                    };
                })
            );

            return leaderboard.filter(entry => entry !== null);
        } catch (error) {
            console.error('Error getting leaderboard:', error);
            return [];
        }
    }

    async createLeaderboardEmbed(guildId, category, period = 'allTime', page = 1) {
        try {
            const categoryInfo = this.leaderboardCategories[category];
            const leaderboard = await this.getLeaderboard(guildId, category, period, 50);
            
            if (leaderboard.length === 0) {
                return new EmbedBuilder()
                    .setTitle(`${categoryInfo.emoji} ${categoryInfo.name}`)
                    .setDescription('No users found in this leaderboard.')
                    .setColor(categoryInfo.color);
            }

            // Pagination
            const itemsPerPage = 10;
            const totalPages = Math.ceil(leaderboard.length / itemsPerPage);
            const startIndex = (page - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;
            const pageData = leaderboard.slice(startIndex, endIndex);

            // Create embed
            const embed = new EmbedBuilder()
                .setTitle(`${categoryInfo.emoji} ${categoryInfo.name}`)
                .setDescription(`${categoryInfo.description}\n*${this.timePeriods[period].name} Rankings*`)
                .setColor(categoryInfo.color)
                .setTimestamp()
                .setFooter({ 
                    text: `Page ${page}/${totalPages} • ${leaderboard.length} total users`,
                    iconURL: this.client.user.displayAvatarURL()
                });

            // Add top 3 special display
            if (page === 1) {
                const topThree = pageData.slice(0, 3);
                const podiumDisplay = topThree.map(entry => {
                    const medal = entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉';
                    return `${medal} **${entry.username}** ${entry.rankTier.emoji}\n` +
                           `${this.formatCategoryValue(category, entry.value)} • Level ${entry.level}`;
                }).join('\n\n');

                embed.addFields({
                    name: '🏆 Top 3',
                    value: podiumDisplay,
                    inline: false
                });
            }

            // Add remaining users
            const remainingUsers = page === 1 ? pageData.slice(3) : pageData;
            if (remainingUsers.length > 0) {
                const userList = remainingUsers.map(entry => {
                    const rankEmoji = this.getRankEmoji(entry.rank);
                    return `${rankEmoji} **#${entry.rank}** ${entry.username} ${entry.rankTier.emoji}\n` +
                           `${this.formatCategoryValue(category, entry.value)} • Level ${entry.level}`;
                }).join('\n\n');

                embed.addFields({
                    name: page === 1 ? '📊 Rankings' : `📊 Rankings (${startIndex + 1}-${Math.min(endIndex, leaderboard.length)})`,
                    value: userList,
                    inline: false
                });
            }

            return embed;
        } catch (error) {
            console.error('Error creating leaderboard embed:', error);
            return new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Failed to load leaderboard data.')
                .setColor('#E74C3C');
        }
    }

    getRankTier(level) {
        if (level >= 200) return { name: 'God Tier', color: '#FF6B6B', emoji: '👑' };
        if (level >= 175) return { name: 'Immortal', color: '#FF8E53', emoji: '🔥' };
        if (level >= 150) return { name: 'Hall of Fame', color: '#FFD93D', emoji: '🏆' };
        if (level >= 125) return { name: 'Legendary', color: '#6BCF7F', emoji: '⭐' };
        if (level >= 100) return { name: 'Prestige', color: '#4D96FF', emoji: '💎' };
        if (level >= 75) return { name: 'Expert', color: '#9B59B6', emoji: '🎯' };
        if (level >= 50) return { name: 'Advanced', color: '#3498DB', emoji: '🚀' };
        if (level >= 25) return { name: 'Intermediate', color: '#E67E22', emoji: '⚡' };
        if (level >= 10) return { name: 'Beginner', color: '#2ECC71', emoji: '🌟' };
        return { name: 'Newbie', color: '#95A5A6', emoji: '🌱' };
    }

    getRankEmoji(rank) {
        if (rank <= 3) return ['🥇', '🥈', '🥉'][rank - 1];
        if (rank <= 10) return '🏅';
        if (rank <= 25) return '🎯';
        if (rank <= 50) return '⚔️';
        return '📊';
    }

    formatCategoryValue(category, value) {
        switch (category) {
            case 'level':
                return `Level ${value}`;
            case 'totalXp':
                return `${value.toLocaleString()} XP`;
            case 'streak':
                return `${value} day${value !== 1 ? 's' : ''}`;
            case 'prestige':
                return `Prestige ${value}`;
            case 'achievements':
                return `${value} achievement${value !== 1 ? 's' : ''}`;
            case 'features':
                return `${value} feature${value !== 1 ? 's' : ''}`;
            default:
                return value.toString();
        }
    }

    createNavigationButtons(category, period, page, totalPages) {
        const buttons = [];

        // Previous page button
        if (page > 1) {
            buttons.push(
                new ButtonBuilder()
                    .setCustomId(`leaderboard_prev_${category}_${period}_${page - 1}`)
                    .setLabel('Previous')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⬅️')
            );
        }

        // Category selection
        buttons.push(
            new ButtonBuilder()
                .setCustomId(`leaderboard_category_${category}_${period}_${page}`)
                .setLabel('Categories')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📊')
        );

        // Period selection
        buttons.push(
            new ButtonBuilder()
                .setCustomId(`leaderboard_period_${category}_${period}_${page}`)
                .setLabel('Time Period')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('⏰')
        );

        // Next page button
        if (page < totalPages) {
            buttons.push(
                new ButtonBuilder()
                    .setCustomId(`leaderboard_next_${category}_${period}_${page + 1}`)
                    .setLabel('Next')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('➡️')
            );
        }

        return new ActionRowBuilder().addComponents(buttons);
    }

    async getUserRank(userId, guildId, category) {
        try {
            const leaderboard = await this.getLeaderboard(guildId, category, 'allTime', 1000);
            const userEntry = leaderboard.find(entry => entry.userId === userId);
            
            if (!userEntry) {
                return null;
            }

            const totalUsers = leaderboard.length;
            const percentile = Math.round((1 - (userEntry.rank - 1) / totalUsers) * 100);
            
            return {
                rank: userEntry.rank,
                totalUsers,
                percentile,
                value: userEntry.value,
                category: this.leaderboardCategories[category]
            };
        } catch (error) {
            console.error('Error getting user rank:', error);
            return null;
        }
    }

    async getTopPerformers(guildId, limit = 5) {
        try {
            const categories = Object.keys(this.leaderboardCategories);
            const topPerformers = {};

            for (const category of categories) {
                const leaderboard = await this.getLeaderboard(guildId, category, 'allTime', limit);
                topPerformers[category] = leaderboard.slice(0, limit);
            }

            return topPerformers;
        } catch (error) {
            console.error('Error getting top performers:', error);
            return {};
        }
    }

    async calculateSeasonalRewards(guildId, season = 'monthly') {
        try {
            const rewards = {};
            const categories = Object.keys(this.leaderboardCategories);

            for (const category of categories) {
                const leaderboard = await this.getLeaderboard(guildId, category, season, 100);
                
                rewards[category] = leaderboard.map(entry => {
                    let reward = null;
                    
                    if (entry.rank === 1) reward = this.rankRewards[1];
                    else if (entry.rank === 2) reward = this.rankRewards[2];
                    else if (entry.rank === 3) reward = this.rankRewards[3];
                    else if (entry.rank <= 10) reward = this.rankRewards.top10;
                    else if (entry.rank <= 25) reward = this.rankRewards.top25;
                    else if (entry.rank <= 50) reward = this.rankRewards.top50;

                    return {
                        ...entry,
                        reward
                    };
                }).filter(entry => entry.reward !== null);
            }

            return rewards;
        } catch (error) {
            console.error('Error calculating seasonal rewards:', error);
            return {};
        }
    }
}

module.exports = AdvancedLeaderboardService;