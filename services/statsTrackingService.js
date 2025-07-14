const { storage } = require('../server/storage');
const { EmbedBuilder } = require('discord.js');

class StatsTrackingService {
    constructor(client) {
        this.client = client;
        this.initialize();
    }

    async initialize() {
        // Stat categories with detailed tracking
        this.statCategories = {
            progression: {
                level: { name: 'Level', emoji: '📊', format: 'number' },
                totalXp: { name: 'Total XP', emoji: '⚡', format: 'number' },
                xpToday: { name: 'XP Today', emoji: '🌟', format: 'number' },
                streakDays: { name: 'Streak Days', emoji: '🔥', format: 'number' },
                prestigeLevel: { name: 'Prestige Level', emoji: '💎', format: 'number' }
            },
            economy: {
                balance: { name: 'Balance', emoji: '💰', format: 'currency' },
                totalEarned: { name: 'Total Earned', emoji: '💵', format: 'currency' },
                totalSpent: { name: 'Total Spent', emoji: '💸', format: 'currency' },
                dailyClaims: { name: 'Daily Claims', emoji: '🎁', format: 'number' },
                workCompletions: { name: 'Work Completions', emoji: '💼', format: 'number' }
            },
            social: {
                messagesCount: { name: 'Messages Sent', emoji: '💬', format: 'number' },
                commandsUsed: { name: 'Commands Used', emoji: '🤖', format: 'number' },
                reactionsGiven: { name: 'Reactions Given', emoji: '👍', format: 'number' },
                voiceMinutes: { name: 'Voice Minutes', emoji: '🎤', format: 'number' }
            },
            achievements: {
                badgesEarned: { name: 'Badges Earned', emoji: '🏆', format: 'number' },
                milestonesReached: { name: 'Milestones Reached', emoji: '🎯', format: 'number' },
                featuresUnlocked: { name: 'Features Unlocked', emoji: '🔓', format: 'number' }
            }
        };

        // XP multipliers for different activities
        this.xpMultipliers = {
            message: 1.0,
            command: 1.5,
            reaction: 0.5,
            voice: 2.0,
            daily: 10.0,
            work: 8.0,
            achievement: 25.0,
            milestone: 50.0
        };

        console.log('✅ Stats Tracking Service initialized successfully');
    }

    async trackActivity(userId, activityType, amount = 1, metadata = {}) {
        try {
            // Get user progression
            const progressionService = this.client.progressionService;
            if (!progressionService) {
                console.error('Progression service not available');
                return;
            }

            // Calculate XP for this activity
            const xpGained = Math.floor(amount * (this.xpMultipliers[activityType] || 1.0));
            
            // Award XP through progression service
            await progressionService.awardXP(userId, activityType, xpGained);

            // Track specific activity stats
            await this.updateUserStats(userId, activityType, amount, metadata);

            return { xpGained, activityType, amount };
        } catch (error) {
            console.error('Error tracking activity:', error);
            return null;
        }
    }

    async updateUserStats(userId, activityType, amount, metadata = {}) {
        try {
            // Create or update user activity record
            const activityData = {
                userId,
                activityType,
                amount,
                metadata: JSON.stringify(metadata),
                timestamp: new Date()
            };

            // This would need to be implemented in storage
            // For now, just log the activity
            console.log('Activity tracked:', activityData);
        } catch (error) {
            console.error('Error updating user stats:', error);
        }
    }

    async getUserStats(userId) {
        try {
            // Get user progression data
            const progressionService = this.client.progressionService;
            if (!progressionService) {
                return null;
            }

            const progression = await progressionService.getUserProgression(userId);
            if (!progression) {
                return null;
            }

            // Get user wallet and bank data
            const user = await storage.getUserByDiscordId(userId);
            if (!user) {
                return null;
            }

            const wallet = await storage.getWallet(user.id);
            const bankAccount = await storage.getBankingAccount(user.id);

            // Calculate comprehensive stats
            const stats = {
                progression: {
                    level: progression.level || 1,
                    totalXp: progression.totalXp || 0,
                    xpToday: this.calculateTodayXP(progression),
                    streakDays: progression.streakDays || 0,
                    prestigeLevel: progression.prestigeLevel || 0
                },
                economy: {
                    balance: wallet ? parseFloat(wallet.balance) : 0,
                    bankBalance: bankAccount ? parseFloat(bankAccount.balance) : 0,
                    totalEarned: this.calculateTotalEarned(user),
                    totalSpent: this.calculateTotalSpent(user),
                    dailyClaims: progression.dailyClaims || 0,
                    workCompletions: progression.workCompletions || 0
                },
                social: {
                    messagesCount: progression.messagesCount || 0,
                    commandsUsed: progression.commandsUsed || 0,
                    reactionsGiven: progression.reactionsGiven || 0,
                    voiceMinutes: progression.voiceMinutes || 0
                },
                achievements: {
                    badgesEarned: progression.achievements?.length || 0,
                    milestonesReached: this.calculateMilestonesReached(progression),
                    featuresUnlocked: progression.unlockedFeatures?.length || 0
                }
            };

            return stats;
        } catch (error) {
            console.error('Error getting user stats:', error);
            return null;
        }
    }

    calculateTodayXP(progression) {
        // Calculate XP gained today (simplified version)
        const today = new Date();
        const lastActivity = new Date(progression.lastActivity);
        
        if (today.toDateString() === lastActivity.toDateString()) {
            return progression.xpToday || 0;
        }
        
        return 0;
    }

    calculateTotalEarned(user) {
        // This would need to query transaction history
        // For now, return placeholder
        return 0;
    }

    calculateTotalSpent(user) {
        // This would need to query transaction history
        // For now, return placeholder
        return 0;
    }

    calculateMilestonesReached(progression) {
        const level = progression.level || 1;
        const milestones = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100];
        return milestones.filter(milestone => level >= milestone).length;
    }

    async createStatsEmbed(userId) {
        try {
            const stats = await this.getUserStats(userId);
            if (!stats) {
                return new EmbedBuilder()
                    .setTitle('❌ Stats Not Available')
                    .setDescription('Unable to retrieve your statistics.')
                    .setColor('#E74C3C');
            }

            const user = await this.client.users.fetch(userId);
            const embed = new EmbedBuilder()
                .setTitle(`📊 ${user.username}'s Statistics`)
                .setDescription('Comprehensive overview of your Vexium journey')
                .setColor('#4A90E2')
                .setThumbnail(user.displayAvatarURL())
                .setTimestamp();

            // Add progression stats
            const progressionText = Object.entries(stats.progression)
                .map(([key, value]) => {
                    const stat = this.statCategories.progression[key];
                    if (stat) {
                        return `${stat.emoji} **${stat.name}**: ${this.formatStatValue(value, stat.format)}`;
                    }
                    return null;
                })
                .filter(Boolean)
                .join('\n');

            embed.addFields({
                name: '📈 Progression Stats',
                value: progressionText,
                inline: true
            });

            // Add economy stats
            const economyText = Object.entries(stats.economy)
                .map(([key, value]) => {
                    const stat = this.statCategories.economy[key];
                    if (stat) {
                        return `${stat.emoji} **${stat.name}**: ${this.formatStatValue(value, stat.format)}`;
                    }
                    return null;
                })
                .filter(Boolean)
                .join('\n');

            embed.addFields({
                name: '💰 Economy Stats',
                value: economyText,
                inline: true
            });

            // Add social stats
            const socialText = Object.entries(stats.social)
                .map(([key, value]) => {
                    const stat = this.statCategories.social[key];
                    if (stat) {
                        return `${stat.emoji} **${stat.name}**: ${this.formatStatValue(value, stat.format)}`;
                    }
                    return null;
                })
                .filter(Boolean)
                .join('\n');

            embed.addFields({
                name: '👥 Social Stats',
                value: socialText,
                inline: true
            });

            // Add achievements stats
            const achievementsText = Object.entries(stats.achievements)
                .map(([key, value]) => {
                    const stat = this.statCategories.achievements[key];
                    if (stat) {
                        return `${stat.emoji} **${stat.name}**: ${this.formatStatValue(value, stat.format)}`;
                    }
                    return null;
                })
                .filter(Boolean)
                .join('\n');

            embed.addFields({
                name: '🏆 Achievement Stats',
                value: achievementsText,
                inline: true
            });

            // Add total values
            const totalBalance = stats.economy.balance + stats.economy.bankBalance;
            embed.addFields({
                name: '💎 Summary',
                value: `**Total Assets**: ${this.formatStatValue(totalBalance, 'currency')}\n` +
                       `**Account Age**: ${this.calculateAccountAge(stats)}\n` +
                       `**Activity Score**: ${this.calculateActivityScore(stats)}`,
                inline: false
            });

            return embed;
        } catch (error) {
            console.error('Error creating stats embed:', error);
            return new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('Failed to generate statistics.')
                .setColor('#E74C3C');
        }
    }

    formatStatValue(value, format) {
        switch (format) {
            case 'currency':
                return `${value.toLocaleString()} Vexium`;
            case 'number':
                return value.toLocaleString();
            default:
                return value.toString();
        }
    }

    calculateAccountAge(stats) {
        // This would need to track account creation date
        // For now, estimate based on level
        const level = stats.progression.level;
        const estimatedDays = Math.floor(level / 2);
        return `~${estimatedDays} days`;
    }

    calculateActivityScore(stats) {
        // Calculate overall activity score
        const score = 
            (stats.progression.level * 10) +
            (stats.progression.totalXp / 100) +
            (stats.economy.balance / 1000) +
            (stats.social.messagesCount * 2) +
            (stats.achievements.badgesEarned * 50);
        
        return Math.floor(score).toLocaleString();
    }

    async getTopStats(guildId, category, limit = 10) {
        try {
            // This would need to query all users and sort by category
            // For now, return placeholder
            return [];
        } catch (error) {
            console.error('Error getting top stats:', error);
            return [];
        }
    }
}

module.exports = StatsTrackingService;