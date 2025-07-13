const { db } = require('../server/db');
const { users, userActivities, leaderboardEntries, leaderboardConfigs } = require('../shared/schema');
const { eq, and, gte, lte, desc, sql } = require('drizzle-orm');

class ActivityTrackingService {
    constructor() {
        this.activityQueue = [];
        this.processingInterval = null;
        this.leaderboardUpdateInterval = null;
        this.init();
    }

    init() {
        // Process activity queue every 30 seconds
        this.processingInterval = setInterval(() => {
            this.processActivityQueue();
        }, 30000);

        // Update leaderboards every 5 minutes
        this.leaderboardUpdateInterval = setInterval(() => {
            this.updateLeaderboards();
        }, 300000);

        console.log('🏆 Activity Tracking Service initialized');
    }

    /**
     * Track user activity
     * @param {string} userId - Discord user ID
     * @param {string} guildId - Discord guild ID
     * @param {string} activityType - Type of activity (messages, voice_time, commands, reactions)
     * @param {number} count - Count of activity
     * @param {Object} metadata - Additional metadata
     */
    async trackActivity(userId, guildId, activityType, count = 1, metadata = {}) {
        try {
            // Add to processing queue for batch processing
            this.activityQueue.push({
                userId,
                guildId,
                activityType,
                count,
                metadata,
                timestamp: new Date()
            });

            // Update user's total activity counters immediately
            await this.updateUserTotals(userId, activityType, count);

        } catch (error) {
            console.error('Error tracking activity:', error);
        }
    }

    /**
     * Process activity queue in batches
     */
    async processActivityQueue() {
        if (this.activityQueue.length === 0) return;

        const batch = this.activityQueue.splice(0, 100); // Process 100 activities at a time
        
        try {
            // Group activities by user and type for efficient processing
            const groupedActivities = this.groupActivities(batch);
            
            for (const activity of groupedActivities) {
                await this.saveActivity(activity);
            }

        } catch (error) {
            console.error('Error processing activity queue:', error);
        }
    }

    /**
     * Group activities by user and type
     */
    groupActivities(activities) {
        const grouped = {};
        
        for (const activity of activities) {
            const key = `${activity.userId}-${activity.guildId}-${activity.activityType}`;
            
            if (!grouped[key]) {
                grouped[key] = {
                    userId: activity.userId,
                    guildId: activity.guildId,
                    activityType: activity.activityType,
                    count: 0,
                    metadata: activity.metadata
                };
            }
            
            grouped[key].count += activity.count;
        }
        
        return Object.values(grouped);
    }

    /**
     * Save activity to database
     */
    async saveActivity(activity) {
        try {
            // Calculate points based on activity type
            const points = this.calculatePoints(activity.activityType, activity.count);
            
            const [user] = await db.select().from(users).where(eq(users.discordId, activity.userId));
            if (!user) return;

            await db.insert(userActivities).values({
                userId: user.id,
                guildId: activity.guildId,
                activityType: activity.activityType,
                count: activity.count,
                points,
                metadata: activity.metadata,
                date: new Date()
            });

        } catch (error) {
            console.error('Error saving activity:', error);
        }
    }

    /**
     * Update user's total activity counters
     */
    async updateUserTotals(discordId, activityType, count) {
        try {
            const updateData = {
                lastActivity: new Date(),
                updatedAt: new Date()
            };

            switch (activityType) {
                case 'messages':
                    updateData.totalMessages = sql`${users.totalMessages} + ${count}`;
                    break;
                case 'voice_time':
                    updateData.totalVoiceTime = sql`${users.totalVoiceTime} + ${count}`;
                    break;
                case 'commands':
                    updateData.totalCommands = sql`${users.totalCommands} + ${count}`;
                    break;
                case 'reactions':
                    updateData.totalReactions = sql`${users.totalReactions} + ${count}`;
                    break;
            }

            await db.update(users)
                .set(updateData)
                .where(eq(users.discordId, discordId));

        } catch (error) {
            console.error('Error updating user totals:', error);
        }
    }

    /**
     * Calculate points for activity
     */
    calculatePoints(activityType, count) {
        const pointsConfig = {
            messages: 2,      // 2 points per message
            voice_time: 1,    // 1 point per minute in voice
            commands: 5,      // 5 points per command
            reactions: 1,     // 1 point per reaction
            daily_claim: 10,  // 10 points for daily claim
            work: 8,          // 8 points for work
            investment: 15,   // 15 points for investment
            trade: 12,        // 12 points for trade
            rob: 20,          // 20 points for rob (high risk)
            heist: 30,        // 30 points for heist (very high risk)
            nft_mint: 25,     // 25 points for NFT mint
            nft_trade: 20     // 20 points for NFT trade
        };

        return (pointsConfig[activityType] || 1) * count;
    }

    /**
     * Update leaderboards for all guilds
     */
    async updateLeaderboards() {
        try {
            const configs = await db.select().from(leaderboardConfigs).where(eq(leaderboardConfigs.isActive, true));
            
            for (const config of configs) {
                await this.updateGuildLeaderboard(config);
            }

        } catch (error) {
            console.error('Error updating leaderboards:', error);
        }
    }

    /**
     * Update leaderboard for a specific guild
     */
    async updateGuildLeaderboard(config) {
        try {
            const period = this.getCurrentPeriod(config.resetFrequency);
            const dateRange = this.getDateRange(config.resetFrequency);

            // Get activities for the period
            const activities = await db.select({
                userId: userActivities.userId,
                activityType: userActivities.activityType,
                points: sql`SUM(${userActivities.points})`.as('points'),
                count: sql`SUM(${userActivities.count})`.as('count')
            })
            .from(userActivities)
            .innerJoin(users, eq(users.id, userActivities.userId))
            .where(and(
                eq(userActivities.guildId, config.guildId),
                gte(userActivities.date, dateRange.start),
                lte(userActivities.date, dateRange.end)
            ))
            .groupBy(userActivities.userId, userActivities.activityType);

            // Calculate total points per user
            const userPoints = {};
            const activityBreakdown = {};

            for (const activity of activities) {
                if (!userPoints[activity.userId]) {
                    userPoints[activity.userId] = 0;
                    activityBreakdown[activity.userId] = {};
                }
                
                userPoints[activity.userId] += Number(activity.points);
                activityBreakdown[activity.userId][activity.activityType] = {
                    points: Number(activity.points),
                    count: Number(activity.count)
                };
            }

            // Sort users by points and assign ranks
            const sortedUsers = Object.entries(userPoints)
                .sort(([, a], [, b]) => b - a)
                .map(([userId, points], index) => ({
                    userId: parseInt(userId),
                    totalPoints: points,
                    rank: index + 1,
                    activityBreakdown: activityBreakdown[userId]
                }));

            // Save leaderboard entries
            for (const entry of sortedUsers) {
                await db.insert(leaderboardEntries).values({
                    userId: entry.userId,
                    guildId: config.guildId,
                    leaderboardType: config.leaderboardType,
                    totalPoints: entry.totalPoints,
                    rank: entry.rank,
                    activityBreakdown: entry.activityBreakdown,
                    period,
                    calculatedAt: new Date()
                }).onConflictDoUpdate({
                    target: [leaderboardEntries.userId, leaderboardEntries.guildId, leaderboardEntries.leaderboardType, leaderboardEntries.period],
                    set: {
                        totalPoints: entry.totalPoints,
                        rank: entry.rank,
                        activityBreakdown: entry.activityBreakdown,
                        calculatedAt: new Date()
                    }
                });
            }

            // Award rewards for top positions
            await this.awardLeaderboardRewards(config, sortedUsers);

        } catch (error) {
            console.error('Error updating guild leaderboard:', error);
        }
    }

    /**
     * Get current period identifier
     */
    getCurrentPeriod(resetFrequency) {
        const now = new Date();
        
        switch (resetFrequency) {
            case 'daily':
                return now.toISOString().split('T')[0]; // "2025-01-13"
            case 'weekly':
                const year = now.getFullYear();
                const week = this.getWeekNumber(now);
                return `${year}-W${week.toString().padStart(2, '0')}`;
            case 'monthly':
                return `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}`;
            case 'never':
                return 'all_time';
            default:
                return 'all_time';
        }
    }

    /**
     * Get date range for leaderboard calculation
     */
    getDateRange(resetFrequency) {
        const now = new Date();
        let start, end;

        switch (resetFrequency) {
            case 'daily':
                start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
                break;
            case 'weekly':
                const dayOfWeek = now.getDay();
                start = new Date(now.getTime() - dayOfWeek * 24 * 60 * 60 * 1000);
                start.setHours(0, 0, 0, 0);
                end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
                break;
            case 'monthly':
                start = new Date(now.getFullYear(), now.getMonth(), 1);
                end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
                break;
            case 'never':
                start = new Date(0); // Beginning of time
                end = new Date(); // Now
                break;
            default:
                start = new Date(0);
                end = new Date();
        }

        return { start, end };
    }

    /**
     * Get week number of the year
     */
    getWeekNumber(date) {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    }

    /**
     * Award rewards for leaderboard positions
     */
    async awardLeaderboardRewards(config, sortedUsers) {
        if (!config.rewardsConfig || !config.rewardsConfig.rewards) return;

        const rewards = config.rewardsConfig.rewards;
        const TokenManager = require('./TokenManager');
        const tokenManager = new TokenManager();

        for (const user of sortedUsers) {
            const reward = rewards[user.rank];
            if (!reward) continue;

            try {
                const [userData] = await db.select().from(users).where(eq(users.id, user.userId));
                if (!userData) continue;

                // Award Vexium tokens
                if (reward.vexium && reward.vexium > 0) {
                    await tokenManager.distributeTokens(
                        userData.discordId,
                        reward.vexium,
                        `Leaderboard reward - Rank ${user.rank}`,
                        'leaderboard_reward'
                    );
                }

                // Award badge (if specified)
                if (reward.badge) {
                    await this.awardBadge(userData.id, reward.badge);
                }

                // Track activity
                await this.trackActivity(
                    userData.discordId,
                    config.guildId,
                    'leaderboard_reward',
                    1,
                    { rank: user.rank, reward }
                );

            } catch (error) {
                console.error('Error awarding leaderboard reward:', error);
            }
        }
    }

    /**
     * Award badge to user
     */
    async awardBadge(userId, badgeId) {
        try {
            const { userBadges } = require('../shared/schema');
            
            // Check if user already has this badge
            const existingBadge = await db.select()
                .from(userBadges)
                .where(and(
                    eq(userBadges.userId, userId),
                    eq(userBadges.badgeId, badgeId)
                ));

            if (existingBadge.length === 0) {
                await db.insert(userBadges).values({
                    userId,
                    badgeId,
                    awardedAt: new Date()
                });
            }
        } catch (error) {
            console.error('Error awarding badge:', error);
        }
    }

    /**
     * Get user's leaderboard position
     */
    async getUserLeaderboardPosition(userId, guildId, leaderboardType = 'weekly') {
        try {
            const [user] = await db.select().from(users).where(eq(users.discordId, userId));
            if (!user) return null;

            const period = this.getCurrentPeriod('weekly');
            
            const [entry] = await db.select()
                .from(leaderboardEntries)
                .where(and(
                    eq(leaderboardEntries.userId, user.id),
                    eq(leaderboardEntries.guildId, guildId),
                    eq(leaderboardEntries.leaderboardType, leaderboardType),
                    eq(leaderboardEntries.period, period)
                ));

            return entry || null;
        } catch (error) {
            console.error('Error getting user leaderboard position:', error);
            return null;
        }
    }

    /**
     * Get guild leaderboard
     */
    async getGuildLeaderboard(guildId, leaderboardType = 'weekly', limit = 10) {
        try {
            const period = this.getCurrentPeriod('weekly');
            
            const entries = await db.select({
                rank: leaderboardEntries.rank,
                totalPoints: leaderboardEntries.totalPoints,
                activityBreakdown: leaderboardEntries.activityBreakdown,
                username: users.username,
                avatarUrl: users.avatarUrl,
                discordId: users.discordId
            })
            .from(leaderboardEntries)
            .innerJoin(users, eq(users.id, leaderboardEntries.userId))
            .where(and(
                eq(leaderboardEntries.guildId, guildId),
                eq(leaderboardEntries.leaderboardType, leaderboardType),
                eq(leaderboardEntries.period, period)
            ))
            .orderBy(leaderboardEntries.rank)
            .limit(limit);

            return entries;
        } catch (error) {
            console.error('Error getting guild leaderboard:', error);
            return [];
        }
    }

    /**
     * Setup default leaderboard configuration for a guild
     */
    async setupDefaultLeaderboardConfig(guildId) {
        try {
            // Weekly leaderboard
            await db.insert(leaderboardConfigs).values({
                guildId,
                leaderboardType: 'weekly',
                activityTypes: ['messages', 'voice_time', 'commands', 'reactions'],
                pointsConfig: {
                    messages: 2,
                    voice_time: 1,
                    commands: 5,
                    reactions: 1
                },
                rewardsConfig: {
                    rewards: {
                        1: { vexium: 1000, badge: 'weekly_champion' },
                        2: { vexium: 500, badge: 'weekly_runner_up' },
                        3: { vexium: 250, badge: 'weekly_third' },
                        4: { vexium: 100 },
                        5: { vexium: 100 }
                    }
                },
                resetFrequency: 'weekly',
                isActive: true
            });

            // Monthly leaderboard
            await db.insert(leaderboardConfigs).values({
                guildId,
                leaderboardType: 'monthly',
                activityTypes: ['messages', 'voice_time', 'commands', 'reactions'],
                pointsConfig: {
                    messages: 2,
                    voice_time: 1,
                    commands: 5,
                    reactions: 1
                },
                rewardsConfig: {
                    rewards: {
                        1: { vexium: 5000, badge: 'monthly_champion' },
                        2: { vexium: 2500, badge: 'monthly_runner_up' },
                        3: { vexium: 1000, badge: 'monthly_third' }
                    }
                },
                resetFrequency: 'monthly',
                isActive: true
            });

            console.log(`✅ Default leaderboard configuration setup for guild ${guildId}`);
        } catch (error) {
            console.error('Error setting up default leaderboard config:', error);
        }
    }

    /**
     * Cleanup old leaderboard entries
     */
    async cleanupOldEntries() {
        try {
            const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            
            await db.delete(leaderboardEntries)
                .where(lte(leaderboardEntries.createdAt, thirtyDaysAgo));

            console.log('✅ Cleaned up old leaderboard entries');
        } catch (error) {
            console.error('Error cleaning up old entries:', error);
        }
    }

    /**
     * Cleanup service
     */
    cleanup() {
        if (this.processingInterval) {
            clearInterval(this.processingInterval);
        }
        if (this.leaderboardUpdateInterval) {
            clearInterval(this.leaderboardUpdateInterval);
        }
    }
}

module.exports = ActivityTrackingService;