const storage = require('../server/storage');
const { EventEmitter } = require('events');

class SocialTradingService extends EventEmitter {
    constructor() {
        super();
        this.leaderboards = new Map();
        this.tradingGroups = new Map();
        this.followRelationships = new Map();
        this.competitions = new Map();
        this.isInitialized = false;
    }

    async initialize() {
        if (this.isInitialized) return;
        
        try {
            await this.loadLeaderboards();
            this.startPeriodicUpdates();
            
            this.isInitialized = true;
            console.log('👥 Social Trading Service initialized successfully');
        } catch (error) {
            console.error('❌ Failed to initialize Social Trading Service:', error);
        }
    }

    /**
     * Load current leaderboards from database
     */
    async loadLeaderboards() {
        // Load portfolio performance leaderboard
        const portfolioLeaderboard = await this.calculatePortfolioLeaderboard();
        this.leaderboards.set('portfolio', portfolioLeaderboard);

        // Load trading volume leaderboard
        const volumeLeaderboard = await this.calculateVolumeLeaderboard();
        this.leaderboards.set('volume', volumeLeaderboard);

        // Load profit/loss leaderboard
        const profitLeaderboard = await this.calculateProfitLeaderboard();
        this.leaderboards.set('profit', profitLeaderboard);

        // Load streak leaderboard
        const streakLeaderboard = await this.calculateStreakLeaderboard();
        this.leaderboards.set('streak', streakLeaderboard);
    }

    /**
     * Calculate portfolio performance leaderboard
     */
    async calculatePortfolioLeaderboard() {
        try {
            // Get all users with investments - using available storage method
            const users = []; // Placeholder until storage method is implemented
            const leaderboard = [];

            for (const user of users) {
                const portfolio = await this.calculateUserPortfolioValue(user.id);
                const banking = await storage.getBankingByUserId(user.id);
                const wallet = await storage.getWallet(user.id);
                
                const totalValue = portfolio.totalValue + 
                                 parseFloat(banking?.balance || 0) + 
                                 parseFloat(wallet?.vexiumBalance || 0);

                if (totalValue > 0) {
                    leaderboard.push({
                        userId: user.id,
                        username: user.username,
                        totalValue,
                        portfolioValue: portfolio.totalValue,
                        portfolioReturn: portfolio.totalReturn,
                        rank: 0,
                        change: 0 // Will be calculated against previous rankings
                    });
                }
            }

            // Sort by total value
            leaderboard.sort((a, b) => b.totalValue - a.totalValue);
            
            // Assign ranks
            leaderboard.forEach((entry, index) => {
                entry.rank = index + 1;
            });

            return leaderboard.slice(0, 100); // Top 100
        } catch (error) {
            console.error('Error calculating portfolio leaderboard:', error);
            return [];
        }
    }

    /**
     * Calculate trading volume leaderboard
     */
    async calculateVolumeLeaderboard() {
        try {
            // This would query transaction history for volume
            // For now, return empty array
            return [];
        } catch (error) {
            console.error('Error calculating volume leaderboard:', error);
            return [];
        }
    }

    /**
     * Calculate profit/loss leaderboard
     */
    async calculateProfitLeaderboard() {
        try {
            const users = []; // Placeholder until storage method is implemented
            const leaderboard = [];

            for (const user of users) {
                const portfolio = await this.calculateUserPortfolioValue(user.id);
                
                if (portfolio.totalReturn !== 0) {
                    leaderboard.push({
                        userId: user.id,
                        username: user.username,
                        totalReturn: portfolio.totalReturn,
                        returnPercentage: portfolio.returnPercentage,
                        rank: 0
                    });
                }
            }

            // Sort by return percentage
            leaderboard.sort((a, b) => b.returnPercentage - a.returnPercentage);
            
            // Assign ranks
            leaderboard.forEach((entry, index) => {
                entry.rank = index + 1;
            });

            return leaderboard.slice(0, 50); // Top 50
        } catch (error) {
            console.error('Error calculating profit leaderboard:', error);
            return [];
        }
    }

    /**
     * Calculate streak leaderboard
     */
    async calculateStreakLeaderboard() {
        try {
            const users = []; // Placeholder until storage method is implemented
            const leaderboard = [];

            for (const user of users) {
                if (user.dailyStreak > 0) {
                    leaderboard.push({
                        userId: user.id,
                        username: user.username,
                        streak: user.dailyStreak,
                        rank: 0
                    });
                }
            }

            // Sort by streak
            leaderboard.sort((a, b) => b.streak - a.streak);
            
            // Assign ranks
            leaderboard.forEach((entry, index) => {
                entry.rank = index + 1;
            });

            return leaderboard.slice(0, 50); // Top 50
        } catch (error) {
            console.error('Error calculating streak leaderboard:', error);
            return [];
        }
    }

    /**
     * Calculate user's total portfolio value
     */
    async calculateUserPortfolioValue(userId) {
        try {
            // Get user's marketplace listings (real estate investments)
            const realEstateInvestments = await storage.getUserListings(userId) || [];
            
            // Get user's other investments (using available methods)
            const investments = await storage.getUserInvestments(userId) || [];
            const stakes = await storage.getUserStakes(userId) || [];
            
            let totalValue = 0;
            let totalCost = 0;
            
            // Calculate real estate value (with market dynamics)
            for (const investment of realEstateInvestments) {
                const originalPrice = parseFloat(investment.price);
                // Apply market multiplier here when integrated
                const currentValue = originalPrice * 1.0; // Will be dynamic
                
                totalValue += currentValue;
                totalCost += originalPrice;
            }
            
            // Add other investments
            for (const investment of investments) {
                const value = parseFloat(investment.currentValue || investment.amount);
                totalValue += value;
                totalCost += parseFloat(investment.amount);
            }
            
            // Add stakes
            for (const stake of stakes) {
                const value = parseFloat(stake.currentValue || stake.amount);
                totalValue += value;
                totalCost += parseFloat(stake.amount);
            }
            
            return {
                totalValue,
                totalCost,
                totalReturn: totalValue - totalCost,
                returnPercentage: totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0
            };
        } catch (error) {
            console.error('Error calculating portfolio value:', error);
            return { totalValue: 0, totalCost: 0, totalReturn: 0, returnPercentage: 0 };
        }
    }

    /**
     * Get leaderboard by type
     */
    getLeaderboard(type = 'portfolio', limit = 20) {
        const leaderboard = this.leaderboards.get(type) || [];
        return leaderboard.slice(0, limit);
    }

    /**
     * Get user's rank in specific leaderboard
     */
    getUserRank(userId, type = 'portfolio') {
        const leaderboard = this.leaderboards.get(type) || [];
        const entry = leaderboard.find(e => e.userId === userId);
        return entry ? entry.rank : null;
    }

    /**
     * Start following another user's trades
     */
    async followUser(followerId, targetUserId, copyPercentage = 10) {
        try {
            if (!this.followRelationships.has(followerId)) {
                this.followRelationships.set(followerId, new Map());
            }
            
            const followerMap = this.followRelationships.get(followerId);
            followerMap.set(targetUserId, {
                copyPercentage,
                startDate: Date.now(),
                isActive: true
            });
            
            // Store in database (would need to implement this storage method)
            // await storage.createFollowRelationship(followerId, targetUserId, copyPercentage);
            
            this.emit('userFollowed', { followerId, targetUserId, copyPercentage });
            
            return true;
        } catch (error) {
            console.error('Error following user:', error);
            return false;
        }
    }

    /**
     * Stop following a user
     */
    async unfollowUser(followerId, targetUserId) {
        try {
            const followerMap = this.followRelationships.get(followerId);
            if (followerMap) {
                followerMap.delete(targetUserId);
            }
            
            // Remove from database (would need to implement this storage method)
            // await storage.removeFollowRelationship(followerId, targetUserId);
            
            this.emit('userUnfollowed', { followerId, targetUserId });
            
            return true;
        } catch (error) {
            console.error('Error unfollowing user:', error);
            return false;
        }
    }

    /**
     * Get users that a user is following
     */
    getFollowing(userId) {
        const followerMap = this.followRelationships.get(userId);
        if (!followerMap) return [];
        
        return Array.from(followerMap.entries()).map(([targetId, data]) => ({
            targetUserId: targetId,
            ...data
        }));
    }

    /**
     * Create a trading competition
     */
    async createCompetition(name, description, duration, entryFee, prizePool) {
        try {
            const competitionId = `comp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            
            const competition = {
                id: competitionId,
                name,
                description,
                startTime: Date.now(),
                endTime: Date.now() + duration,
                entryFee,
                prizePool,
                participants: new Map(),
                leaderboard: [],
                status: 'active',
                prizes: this.calculatePrizes(prizePool)
            };
            
            this.competitions.set(competitionId, competition);
            
            this.emit('competitionCreated', competition);
            
            return competitionId;
        } catch (error) {
            console.error('Error creating competition:', error);
            return null;
        }
    }

    /**
     * Join a trading competition
     */
    async joinCompetition(competitionId, userId) {
        try {
            const competition = this.competitions.get(competitionId);
            if (!competition) return false;
            
            if (competition.status !== 'active') return false;
            
            // Check if user can afford entry fee
            const wallet = await storage.getWallet(userId);
            const balance = parseFloat(wallet?.vexiumBalance || 0);
            
            if (balance < competition.entryFee) return false;
            
            // Deduct entry fee (using available storage method)
            const newBalance = parseFloat(wallet.vexiumBalance) - competition.entryFee;
            await storage.updateWallet(userId, { vexiumBalance: newBalance.toString() });
            
            // Add to participants
            competition.participants.set(userId, {
                joinedAt: Date.now(),
                startingBalance: balance - competition.entryFee,
                currentBalance: balance - competition.entryFee,
                trades: []
            });
            
            this.emit('competitionJoined', { competitionId, userId });
            
            return true;
        } catch (error) {
            console.error('Error joining competition:', error);
            return false;
        }
    }

    /**
     * Get active competitions
     */
    getActiveCompetitions() {
        const now = Date.now();
        const active = [];
        
        for (const [id, competition] of this.competitions.entries()) {
            if (competition.endTime > now) {
                active.push({
                    id,
                    name: competition.name,
                    description: competition.description,
                    entryFee: competition.entryFee,
                    prizePool: competition.prizePool,
                    participants: competition.participants.size,
                    timeLeft: competition.endTime - now,
                    status: competition.status
                });
            }
        }
        
        return active;
    }

    /**
     * Calculate prize distribution
     */
    calculatePrizes(prizePool) {
        return {
            first: Math.floor(prizePool * 0.5),
            second: Math.floor(prizePool * 0.3),
            third: Math.floor(prizePool * 0.2)
        };
    }

    /**
     * Start periodic updates
     */
    startPeriodicUpdates() {
        // Update leaderboards every 5 minutes
        setInterval(() => {
            this.loadLeaderboards();
        }, 5 * 60 * 1000);

        // Check competitions every minute
        setInterval(() => {
            this.checkCompetitions();
        }, 60 * 1000);
    }

    /**
     * Check and end competitions
     */
    checkCompetitions() {
        const now = Date.now();
        
        for (const [id, competition] of this.competitions.entries()) {
            if (competition.endTime <= now && competition.status === 'active') {
                this.endCompetition(id);
            }
        }
    }

    /**
     * End a competition and distribute prizes
     */
    async endCompetition(competitionId) {
        try {
            const competition = this.competitions.get(competitionId);
            if (!competition) return;
            
            competition.status = 'ended';
            
            // Calculate final standings
            const standings = [];
            for (const [userId, data] of competition.participants.entries()) {
                const currentPortfolio = await this.calculateUserPortfolioValue(userId);
                const totalReturn = currentPortfolio.totalReturn;
                
                standings.push({
                    userId,
                    return: totalReturn,
                    percentage: ((totalReturn / data.startingBalance) * 100).toFixed(2)
                });
            }
            
            // Sort by return
            standings.sort((a, b) => b.return - a.return);
            
            // Distribute prizes (using available storage method)
            const prizes = competition.prizes;
            if (standings.length >= 1) {
                const wallet1 = await storage.getWallet(standings[0].userId);
                const newBalance1 = parseFloat(wallet1.vexiumBalance) + prizes.first;
                await storage.updateWallet(standings[0].userId, { vexiumBalance: newBalance1.toString() });
            }
            if (standings.length >= 2) {
                const wallet2 = await storage.getWallet(standings[1].userId);
                const newBalance2 = parseFloat(wallet2.vexiumBalance) + prizes.second;
                await storage.updateWallet(standings[1].userId, { vexiumBalance: newBalance2.toString() });
            }
            if (standings.length >= 3) {
                const wallet3 = await storage.getWallet(standings[2].userId);
                const newBalance3 = parseFloat(wallet3.vexiumBalance) + prizes.third;
                await storage.updateWallet(standings[2].userId, { vexiumBalance: newBalance3.toString() });
            }
            
            competition.leaderboard = standings;
            
            this.emit('competitionEnded', { competitionId, standings });
            
        } catch (error) {
            console.error('Error ending competition:', error);
        }
    }

    /**
     * Get competition details
     */
    getCompetition(competitionId) {
        return this.competitions.get(competitionId);
    }

    /**
     * Get social trading statistics
     */
    getSocialStats() {
        const totalUsers = this.leaderboards.get('portfolio')?.length || 0;
        const totalFollowRelationships = Array.from(this.followRelationships.values())
            .reduce((sum, map) => sum + map.size, 0);
        const activeCompetitions = this.getActiveCompetitions().length;
        
        return {
            totalUsers,
            totalFollowRelationships,
            activeCompetitions,
            totalCompetitions: this.competitions.size
        };
    }
}

module.exports = SocialTradingService;