const { EventEmitter } = require('events');
const storage = require('../server/storage');

class GamificationService extends EventEmitter {
    constructor() {
        super();
        this.activeEvents = new Map();
        this.milestones = new Map();
        this.streakMultipliers = new Map();
        this.challenges = new Map();
        this.isInitialized = false;
    }

    async initialize() {
        if (this.isInitialized) return;
        
        try {
            await this.loadMilestones();
            await this.loadActiveEvents();
            await this.loadChallenges();
            
            this.startEventSystem();
            this.startChallengeSystem();
            
            this.isInitialized = true;
            console.log('🎮 Gamification Service initialized successfully');
        } catch (error) {
            console.error('❌ Failed to initialize Gamification Service:', error);
        }
    }

    /**
     * Load milestone definitions
     */
    async loadMilestones() {
        const milestones = [
            // Wealth Milestones
            { id: 'wealth_1k', type: 'wealth', threshold: 1000, reward: 100, title: 'Thousandaire', emoji: '💰' },
            { id: 'wealth_10k', type: 'wealth', threshold: 10000, reward: 1000, title: 'Ten Thousandaire', emoji: '💎' },
            { id: 'wealth_100k', type: 'wealth', threshold: 100000, reward: 10000, title: 'Hundred Thousandaire', emoji: '🏆' },
            { id: 'wealth_1m', type: 'wealth', threshold: 1000000, reward: 100000, title: 'Millionaire', emoji: '👑' },
            
            // Trading Milestones
            { id: 'trades_10', type: 'trades', threshold: 10, reward: 500, title: 'Rookie Trader', emoji: '📈' },
            { id: 'trades_50', type: 'trades', threshold: 50, reward: 2500, title: 'Active Trader', emoji: '📊' },
            { id: 'trades_100', type: 'trades', threshold: 100, reward: 5000, title: 'Expert Trader', emoji: '🎯' },
            { id: 'trades_500', type: 'trades', threshold: 500, reward: 25000, title: 'Master Trader', emoji: '🚀' },
            
            // Streak Milestones
            { id: 'streak_7', type: 'streak', threshold: 7, reward: 700, title: 'Weekly Warrior', emoji: '🔥' },
            { id: 'streak_30', type: 'streak', threshold: 30, reward: 5000, title: 'Monthly Master', emoji: '⚡' },
            { id: 'streak_100', type: 'streak', threshold: 100, reward: 20000, title: 'Streak Legend', emoji: '👑' },
            
            // Portfolio Milestones
            { id: 'portfolio_5', type: 'portfolio', threshold: 5, reward: 1000, title: 'Diversified Investor', emoji: '📊' },
            { id: 'portfolio_10', type: 'portfolio', threshold: 10, reward: 2500, title: 'Portfolio Pro', emoji: '💼' },
            { id: 'portfolio_20', type: 'portfolio', threshold: 20, reward: 5000, title: 'Investment Guru', emoji: '🎓' }
        ];

        milestones.forEach(milestone => {
            this.milestones.set(milestone.id, milestone);
        });
    }

    /**
     * Load active events
     */
    async loadActiveEvents() {
        // Double XP Weekend
        const doubleXPEvent = {
            id: 'double_xp_weekend',
            name: '2x Experience Weekend',
            description: 'Double XP for all activities!',
            type: 'multiplier',
            multiplier: 2.0,
            startTime: this.getNextWeekend(),
            endTime: this.getNextWeekend() + (2 * 24 * 60 * 60 * 1000), // 2 days
            isActive: false
        };

        // Flash Sales
        const flashSaleEvent = {
            id: 'flash_sale',
            name: 'Flash Sale',
            description: '50% off all real estate!',
            type: 'discount',
            discount: 0.5,
            startTime: Date.now(),
            endTime: Date.now() + (6 * 60 * 60 * 1000), // 6 hours
            isActive: true
        };

        // Market Volatility Event
        const volatilityEvent = {
            id: 'high_volatility',
            name: 'Market Chaos',
            description: 'Increased volatility, higher risks and rewards!',
            type: 'volatility',
            multiplier: 1.5,
            startTime: Date.now() + (12 * 60 * 60 * 1000), // In 12 hours
            endTime: Date.now() + (24 * 60 * 60 * 1000), // 24 hours from now
            isActive: false
        };

        [doubleXPEvent, flashSaleEvent, volatilityEvent].forEach(event => {
            this.activeEvents.set(event.id, event);
        });
    }

    /**
     * Load daily/weekly challenges
     */
    async loadChallenges() {
        const challenges = [
            {
                id: 'daily_trader',
                name: 'Daily Trader',
                description: 'Make 3 trades in one day',
                type: 'daily',
                target: 3,
                reward: 1000,
                expiresAt: this.getEndOfDay()
            },
            {
                id: 'weekly_profits',
                name: 'Weekly Profits',
                description: 'Earn 10,000 Vexium in profits this week',
                type: 'weekly',
                target: 10000,
                reward: 5000,
                expiresAt: this.getEndOfWeek()
            },
            {
                id: 'portfolio_builder',
                name: 'Portfolio Builder',
                description: 'Own assets in 3 different categories',
                type: 'persistent',
                target: 3,
                reward: 2500,
                expiresAt: null
            }
        ];

        challenges.forEach(challenge => {
            this.challenges.set(challenge.id, challenge);
        });
    }

    /**
     * Check and award milestones for a user
     */
    async checkMilestones(userId) {
        try {
            const user = await storage.getUserById(userId);
            if (!user) return;

            const wallet = await storage.getWallet(userId);
            const banking = await storage.getBankingByUserId(userId);
            // Get user milestones (would need to implement this storage method)
            // const userMilestones = await storage.getUserMilestones(userId);
            const completedMilestones = []; // Placeholder until storage method is implemented

            // Calculate user stats
            const totalWealth = parseFloat(wallet?.vexiumBalance || 0) + 
                              parseFloat(banking?.balance || 0);
            const currentStreak = user.dailyStreak || 0;
            
            // Check wealth milestones
            for (const [id, milestone] of this.milestones.entries()) {
                if (completedMilestones.includes(id)) continue;

                let qualified = false;
                
                switch (milestone.type) {
                    case 'wealth':
                        qualified = totalWealth >= milestone.threshold;
                        break;
                    case 'streak':
                        qualified = currentStreak >= milestone.threshold;
                        break;
                    case 'trades':
                        // Would need to implement trade counting
                        qualified = false;
                        break;
                    case 'portfolio':
                        // Would need to implement portfolio diversity checking
                        qualified = false;
                        break;
                }

                if (qualified) {
                    await this.awardMilestone(userId, milestone);
                }
            }
        } catch (error) {
            console.error('Error checking milestones:', error);
        }
    }

    /**
     * Award a milestone to a user
     */
    async awardMilestone(userId, milestone) {
        try {
            // Add to user's milestones (would need to implement this storage method)
            // await storage.addUserMilestone(userId, milestone.id);
            
            // Award tokens (using available storage method)
            const wallet = await storage.getWallet(userId);
            const newBalance = parseFloat(wallet.vexiumBalance) + milestone.reward;
            await storage.updateWallet(userId, { vexiumBalance: newBalance.toString() });
            
            // Emit milestone event
            this.emit('milestoneAchieved', {
                userId,
                milestone,
                reward: milestone.reward
            });

            console.log(`🏆 Milestone achieved: ${milestone.title} by user ${userId}`);
        } catch (error) {
            console.error('Error awarding milestone:', error);
        }
    }

    /**
     * Get user's milestone progress
     */
    async getUserMilestoneProgress(userId) {
        try {
            const user = await storage.getUserById(userId);
            const wallet = await storage.getWallet(userId);
            const banking = await storage.getBankingByUserId(userId);
            // Get user milestones (would need to implement this storage method)
            // const userMilestones = await storage.getUserMilestones(userId);
            const completedMilestones = []; // Placeholder until storage method is implemented

            const totalWealth = parseFloat(wallet?.vexiumBalance || 0) + 
                              parseFloat(banking?.balance || 0);
            const currentStreak = user.dailyStreak || 0;

            const progress = [];

            for (const [id, milestone] of this.milestones.entries()) {
                const isCompleted = completedMilestones.includes(id);
                let currentValue = 0;
                let progressPercentage = 0;

                switch (milestone.type) {
                    case 'wealth':
                        currentValue = totalWealth;
                        progressPercentage = Math.min((currentValue / milestone.threshold) * 100, 100);
                        break;
                    case 'streak':
                        currentValue = currentStreak;
                        progressPercentage = Math.min((currentValue / milestone.threshold) * 100, 100);
                        break;
                    case 'trades':
                        currentValue = 0; // Would need to implement
                        progressPercentage = 0;
                        break;
                    case 'portfolio':
                        currentValue = 0; // Would need to implement
                        progressPercentage = 0;
                        break;
                }

                progress.push({
                    ...milestone,
                    isCompleted,
                    currentValue,
                    progressPercentage: Math.round(progressPercentage),
                    nextReward: isCompleted ? null : milestone.reward
                });
            }

            return progress.sort((a, b) => {
                if (a.isCompleted && !b.isCompleted) return 1;
                if (!a.isCompleted && b.isCompleted) return -1;
                return b.progressPercentage - a.progressPercentage;
            });
        } catch (error) {
            console.error('Error getting milestone progress:', error);
            return [];
        }
    }

    /**
     * Start event system
     */
    startEventSystem() {
        // Check events every minute
        setInterval(() => {
            this.checkActiveEvents();
        }, 60 * 1000);

        // Generate random events every 30 minutes
        setInterval(() => {
            this.generateRandomEvent();
        }, 30 * 60 * 1000);
    }

    /**
     * Check and activate/deactivate events
     */
    checkActiveEvents() {
        const now = Date.now();

        for (const [id, event] of this.activeEvents.entries()) {
            const shouldBeActive = now >= event.startTime && now <= event.endTime;
            
            if (shouldBeActive && !event.isActive) {
                event.isActive = true;
                this.emit('eventStarted', event);
                // Removed spam log: Event started notification
            } else if (!shouldBeActive && event.isActive) {
                event.isActive = false;
                this.emit('eventEnded', event);
                // Removed spam log: Event ended notification
            }
        }
    }

    /**
     * Generate random limited-time events
     */
    generateRandomEvent() {
        const eventTypes = [
            {
                name: 'Lucky Hour',
                description: 'All rewards doubled for 1 hour!',
                type: 'multiplier',
                multiplier: 2.0,
                duration: 60 * 60 * 1000 // 1 hour
            },
            {
                name: 'Flash Crash',
                description: 'All assets 30% off for 2 hours!',
                type: 'discount',
                discount: 0.3,
                duration: 2 * 60 * 60 * 1000 // 2 hours
            },
            {
                name: 'Volatility Storm',
                description: 'Extreme market conditions for 3 hours!',
                type: 'volatility',
                multiplier: 2.0,
                duration: 3 * 60 * 60 * 1000 // 3 hours
            },
            {
                name: 'Bonus Bonanza',
                description: 'Triple daily rewards for 4 hours!',
                type: 'daily_bonus',
                multiplier: 3.0,
                duration: 4 * 60 * 60 * 1000 // 4 hours
            }
        ];

        // 15% chance to generate an event
        if (Math.random() < 0.15) {
            const eventTemplate = eventTypes[Math.floor(Math.random() * eventTypes.length)];
            const now = Date.now();
            
            const newEvent = {
                id: `random_${now}`,
                ...eventTemplate,
                startTime: now,
                endTime: now + eventTemplate.duration,
                isActive: true
            };

            this.activeEvents.set(newEvent.id, newEvent);
            this.emit('eventStarted', newEvent);
            
            console.log(`🎲 Random event generated: ${newEvent.name}`);
        }
    }

    /**
     * Get active events
     */
    getActiveEvents() {
        return Array.from(this.activeEvents.values()).filter(event => event.isActive);
    }

    /**
     * Get upcoming events
     */
    getUpcomingEvents() {
        const now = Date.now();
        return Array.from(this.activeEvents.values())
            .filter(event => event.startTime > now)
            .sort((a, b) => a.startTime - b.startTime);
    }

    /**
     * Apply event multipliers to rewards
     */
    applyEventMultipliers(baseReward, eventType = 'general') {
        let multiplier = 1.0;
        
        const activeEvents = this.getActiveEvents();
        
        for (const event of activeEvents) {
            if (event.type === 'multiplier' || event.type === eventType) {
                multiplier *= event.multiplier;
            }
        }

        return Math.floor(baseReward * multiplier);
    }

    /**
     * Calculate streak multiplier
     */
    getStreakMultiplier(streak) {
        if (streak >= 100) return 5.0;
        if (streak >= 50) return 3.0;
        if (streak >= 30) return 2.5;
        if (streak >= 14) return 2.0;
        if (streak >= 7) return 1.5;
        return 1.0;
    }

    /**
     * Start challenge system
     */
    startChallengeSystem() {
        // Check challenges every hour
        setInterval(() => {
            this.checkChallengeExpiration();
        }, 60 * 60 * 1000);

        // Generate new challenges daily
        setInterval(() => {
            this.generateDailyChallenges();
        }, 24 * 60 * 60 * 1000);
    }

    /**
     * Check and remove expired challenges
     */
    checkChallengeExpiration() {
        const now = Date.now();
        
        for (const [id, challenge] of this.challenges.entries()) {
            if (challenge.expiresAt && now > challenge.expiresAt) {
                this.challenges.delete(id);
                this.emit('challengeExpired', challenge);
            }
        }
    }

    /**
     * Generate new daily challenges
     */
    generateDailyChallenges() {
        const dailyTemplates = [
            {
                name: 'Daily Trader',
                description: 'Make 5 trades today',
                type: 'daily',
                target: 5,
                reward: 1500
            },
            {
                name: 'Big Spender',
                description: 'Spend 5,000 Vexium today',
                type: 'daily',
                target: 5000,
                reward: 2000
            },
            {
                name: 'Portfolio Grower',
                description: 'Increase portfolio value by 10%',
                type: 'daily',
                target: 0.1,
                reward: 2500
            }
        ];

        // Generate 1-3 daily challenges
        const numChallenges = Math.floor(Math.random() * 3) + 1;
        
        for (let i = 0; i < numChallenges; i++) {
            const template = dailyTemplates[Math.floor(Math.random() * dailyTemplates.length)];
            const challenge = {
                id: `daily_${Date.now()}_${i}`,
                ...template,
                expiresAt: this.getEndOfDay()
            };
            
            this.challenges.set(challenge.id, challenge);
            this.emit('challengeGenerated', challenge);
        }
    }

    /**
     * Get active challenges
     */
    getActiveChallenges() {
        return Array.from(this.challenges.values());
    }

    /**
     * Helper functions
     */
    getEndOfDay() {
        const now = new Date();
        const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
        return endOfDay.getTime();
    }

    getEndOfWeek() {
        const now = new Date();
        const endOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - now.getDay()));
        return endOfWeek.getTime();
    }

    getNextWeekend() {
        const now = new Date();
        const daysUntilSaturday = 6 - now.getDay();
        const nextSaturday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilSaturday);
        return nextSaturday.getTime();
    }

    /**
     * Get gamification stats
     */
    getGamificationStats() {
        return {
            activeMilestones: this.milestones.size,
            activeEvents: this.getActiveEvents().length,
            upcomingEvents: this.getUpcomingEvents().length,
            activeChallenges: this.getActiveChallenges().length
        };
    }
}

module.exports = GamificationService;