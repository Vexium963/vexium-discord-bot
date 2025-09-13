const { EmbedBuilder } = require('discord.js');

/**
 * Enhanced Burn Mechanics Service - Comprehensive Deflationary System
 * 
 * This service implements advanced token burning mechanisms including:
 * - Transaction-based burns (percentage of all transfers)
 * - Activity-based burns (high-value actions consume tokens)
 * - Progressive burn rates (adaptive based on supply/market)
 * - Burn tracking and analytics for transparency
 * - Visual feedback system for user engagement
 */
class BurnMechanicsService {
    constructor(client) {
        this.client = client;
        this.vexiumService = client.vexiumService;
        this.tokenManager = client.tokenManager;
        
        // Enhanced Burn Configuration
        this.burnConfig = {
            // Transaction Burn Rates (percentage of transaction amount)
            transactionBurn: {
                base: 0.02,        // 2% base burn rate
                marketplace: 0.03,  // 3% for marketplace transactions
                investment: 0.015,  // 1.5% for investments
                gambling: 0.05,     // 5% for high-risk activities
                transfer: 0.01      // 1% for direct transfers
            },
            
            // Activity-Based Burns (fixed amounts in USD) - User-funded
            activityBurn: {
                heist: 0.50,        // $0.50 burn for heist attempts (reduced for economic balance)
                rob: 0.25,          // $0.25 burn for rob attempts (reduced for economic balance)
                launder: 1.0,       // $1 burn for money laundering
                largeInvestment: 5.0, // $5 burn for investments >$50
                nftMint: 3.0        // $3 burn for NFT minting
            },
            
            // Progressive Burn Multipliers
            progressiveMultipliers: {
                lowSupply: 0.5,     // 50% burn reduction when supply is low
                highSupply: 2.0,    // 2x burn rate when supply is high
                bullMarket: 1.5,    // 1.5x burn during bull markets
                bearMarket: 0.8     // 20% burn reduction during bear markets
            },
            
            // Economic Thresholds
            thresholds: {
                lowSupplyThreshold: 100000,    // tokens
                highSupplyThreshold: 10000000, // tokens
                largeTransactionUsd: 50        // USD
            }
        };
        
        // Burn Statistics Tracking
        this.burnStats = {
            totalBurned: 0,
            burnsByCategory: {
                transaction: 0,
                activity: 0,
                progressive: 0
            },
            burnHistory: [],
            dailyBurns: new Map(), // Date -> amount
            weeklyBurns: new Map()
        };
        
        this.initialized = false;
    }
    
    /**
     * Initialize burn mechanics service
     */
    async initialize() {
        if (this.initialized) return;
        
        console.log('🔥 Enhanced Burn Mechanics Service initializing...');
        
        try {
            // Load existing burn statistics
            await this.loadBurnStatistics();
            
            // Start periodic burn analytics
            this.startBurnAnalytics();
            
            this.initialized = true;
            console.log('🔥 Enhanced Burn Mechanics Service initialized successfully');
            console.log(`📊 Total tokens burned to date: ${this.burnStats.totalBurned.toFixed(2)} VXM`);
            
        } catch (error) {
            console.error('❌ Enhanced Burn Mechanics Service initialization failed:', error);
            throw error;
        }
    }
    
    /**
     * Execute transaction-based burn (user-funded)
     * @param {number} transactionAmount - Amount in tokens
     * @param {string} transactionType - Type of transaction
     * @param {string} userId - User ID for tracking
     * @param {string} reason - Burn reason for logging
     * @returns {Object} Burn result with amount burned and multipliers applied
     */
    async executeTransactionBurn(transactionAmount, transactionType, userId, reason) {
        if (!this.initialized) await this.initialize();
        
        try {
            // Get base burn rate for transaction type
            const baseBurnRate = this.burnConfig.transactionBurn[transactionType] || 
                                this.burnConfig.transactionBurn.base;
            
            // Apply progressive multipliers
            const multiplier = await this.calculateProgressiveMultiplier();
            const effectiveBurnRate = baseBurnRate * multiplier;
            
            // Calculate burn amount
            const burnAmount = transactionAmount * effectiveBurnRate;
            
            if (burnAmount < 0.000001) { // Minimum burn threshold
                return {
                    success: true,
                    burnAmount: 0,
                    burnRate: effectiveBurnRate,
                    multiplier: multiplier,
                    reason: 'Below minimum burn threshold',
                    userFunded: false
                };
            }
            
            // Check user balance for burn amount
            const balanceResult = await this.tokenManager.getBalance(userId);
            if (!balanceResult.success) {
                console.warn(`⚠️ Could not check balance for transaction burn (user: ${userId}): ${balanceResult.error}`);
                // Continue without burn if balance check fails
                return {
                    success: true,
                    burnAmount: 0,
                    burnRate: effectiveBurnRate,
                    multiplier: multiplier,
                    reason: 'Balance check failed - skipping burn',
                    userFunded: false
                };
            }
            
            // Only execute burn if user has sufficient balance
            if (balanceResult.balance >= burnAmount) {
                // Deduct burn amount from user's balance (user-funded burn)
                const deductResult = await this.tokenManager.removeTokens(
                    userId,
                    burnAmount,
                    `Transaction burn: ${reason}`,
                    'transaction_burn'
                );
                
                if (deductResult.success) {
                    // Track burn statistics
                    await this.trackBurn(burnAmount, 'transaction', {
                        userId,
                        transactionType,
                        transactionAmount,
                        burnRate: effectiveBurnRate,
                        multiplier,
                        reason,
                        userFunded: true,
                        newUserBalance: deductResult.newBalance
                    });
                    
                    console.log(`🔥 User-funded transaction burn: ${burnAmount.toFixed(6)} VXM (${(effectiveBurnRate * 100).toFixed(2)}% rate)`);
                    
                    return {
                        success: true,
                        burnAmount: burnAmount,
                        burnRate: effectiveBurnRate,
                        multiplier: multiplier,
                        txHash: deductResult.txHash,
                        newUserBalance: deductResult.newBalance,
                        userFunded: true
                    };
                } else {
                    console.warn(`⚠️ Failed to deduct transaction burn from user ${userId}: ${deductResult.error}`);
                    return {
                        success: true,
                        burnAmount: 0,
                        burnRate: effectiveBurnRate,
                        multiplier: multiplier,
                        reason: 'Deduction failed - skipping burn',
                        userFunded: false
                    };
                }
            } else {
                console.log(`ℹ️ User ${userId} has insufficient balance for transaction burn (${burnAmount.toFixed(6)} VXM required, ${balanceResult.balance.toFixed(6)} VXM available)`);
                return {
                    success: true,
                    burnAmount: 0,
                    burnRate: effectiveBurnRate,
                    multiplier: multiplier,
                    reason: 'Insufficient user balance - skipping burn',
                    userFunded: false
                };
            }
            
        } catch (error) {
            console.error('❌ Transaction burn failed:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    /**
     * Execute activity-based burn (user-funded)
     * @param {string} activity - Activity type (heist, rob, etc.)
     * @param {string} userId - User ID for tracking
     * @param {Object} context - Additional context for burn calculation
     * @returns {Object} Burn result
     */
    async executeActivityBurn(activity, userId, context = {}) {
        if (!this.initialized) await this.initialize();
        
        try {
            // Get base burn amount in USD
            const burnUsd = this.burnConfig.activityBurn[activity];
            if (!burnUsd) {
                return {
                    success: false,
                    error: `Unknown activity: ${activity}`
                };
            }
            
            // Convert USD to tokens
            const burnTokens = this.tokenManager.usdToTokens(burnUsd);
            
            // Apply progressive multipliers
            const multiplier = await this.calculateProgressiveMultiplier();
            const effectiveBurnTokens = burnTokens * multiplier;
            
            // Check user balance before proceeding
            const balanceResult = await this.tokenManager.getBalance(userId);
            if (!balanceResult.success) {
                return {
                    success: false,
                    error: `Failed to check user balance: ${balanceResult.error}`
                };
            }
            
            if (balanceResult.balance < effectiveBurnTokens) {
                return {
                    success: false,
                    error: `Insufficient balance for ${activity} burn. Required: ${effectiveBurnTokens.toFixed(6)} VXM, Available: ${balanceResult.balance.toFixed(6)} VXM`,
                    burnAmount: effectiveBurnTokens,
                    burnUsd: burnUsd,
                    multiplier: multiplier,
                    requiredBalance: effectiveBurnTokens
                };
            }
            
            // Deduct burn amount from user's balance (user-funded burn)
            const deductResult = await this.tokenManager.removeTokens(
                userId, 
                effectiveBurnTokens, 
                `${activity} activity burn`,
                'activity_burn'
            );
            
            if (!deductResult.success) {
                return {
                    success: false,
                    error: `Failed to deduct burn amount: ${deductResult.error}`,
                    burnAmount: effectiveBurnTokens,
                    burnUsd: burnUsd,
                    multiplier: multiplier
                };
            }
            
            // Track burn statistics
            await this.trackBurn(effectiveBurnTokens, 'activity', {
                userId,
                activity,
                burnUsd,
                multiplier,
                context,
                userFunded: true,
                newUserBalance: deductResult.newBalance
            });
            
            console.log(`🔥 User-funded activity burn: ${effectiveBurnTokens.toFixed(6)} VXM deducted from user ${userId} for ${activity}`);
            
            return {
                success: true,
                burnAmount: effectiveBurnTokens,
                burnUsd: burnUsd,
                multiplier: multiplier,
                newUserBalance: deductResult.newBalance,
                txHash: deductResult.txHash,
                userFunded: true
            };
            
        } catch (error) {
            console.error('❌ Activity burn failed:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
    
    /**
     * Calculate progressive multiplier based on market conditions
     * @returns {number} Multiplier to apply to burn rates
     */
    async calculateProgressiveMultiplier() {
        try {
            let multiplier = 1.0;
            
            // Get current token supply (simulated for now)
            const currentSupply = await this.estimateCurrentSupply();
            const { lowSupplyThreshold, highSupplyThreshold } = this.burnConfig.thresholds;
            
            // Supply-based multiplier
            if (currentSupply < lowSupplyThreshold) {
                multiplier *= this.burnConfig.progressiveMultipliers.lowSupply;
            } else if (currentSupply > highSupplyThreshold) {
                multiplier *= this.burnConfig.progressiveMultipliers.highSupply;
            }
            
            // Market condition multiplier (could integrate with market dynamics service)
            const marketCondition = await this.getMarketCondition();
            if (marketCondition === 'bull') {
                multiplier *= this.burnConfig.progressiveMultipliers.bullMarket;
            } else if (marketCondition === 'bear') {
                multiplier *= this.burnConfig.progressiveMultipliers.bearMarket;
            }
            
            // Ensure multiplier stays within reasonable bounds
            multiplier = Math.max(0.1, Math.min(5.0, multiplier));
            
            return multiplier;
            
        } catch (error) {
            console.error('Error calculating progressive multiplier:', error);
            return 1.0; // Default multiplier
        }
    }
    
    /**
     * Track burn statistics
     * @param {number} amount - Amount burned in tokens
     * @param {string} category - Burn category
     * @param {Object} metadata - Additional tracking data
     */
    async trackBurn(amount, category, metadata) {
        try {
            // Update total burned
            this.burnStats.totalBurned += amount;
            
            // Update category stats
            this.burnStats.burnsByCategory[category] += amount;
            
            // Add to burn history
            const burnRecord = {
                timestamp: new Date().toISOString(),
                amount,
                category,
                metadata
            };
            
            this.burnStats.burnHistory.push(burnRecord);
            
            // Update daily/weekly tracking
            const today = new Date().toDateString();
            const currentDaily = this.burnStats.dailyBurns.get(today) || 0;
            this.burnStats.dailyBurns.set(today, currentDaily + amount);
            
            // Keep burn history manageable (last 1000 burns)
            if (this.burnStats.burnHistory.length > 1000) {
                this.burnStats.burnHistory = this.burnStats.burnHistory.slice(-1000);
            }
            
            // Persist statistics (in production, would save to database)
            await this.saveBurnStatistics();
            
        } catch (error) {
            console.error('Error tracking burn:', error);
        }
    }
    
    /**
     * Get burn analytics and statistics
     * @param {string} period - Time period ('daily', 'weekly', 'monthly', 'all')
     * @returns {Object} Burn analytics data
     */
    getBurnAnalytics(period = 'all') {
        const now = new Date();
        const analytics = {
            totalBurned: this.burnStats.totalBurned,
            burnsByCategory: { ...this.burnStats.burnsByCategory },
            burnRate: 0,
            supplyReduction: 0
        };
        
        try {
            let relevantBurns = this.burnStats.burnHistory;
            
            // Filter by time period
            if (period !== 'all') {
                const cutoffDays = {
                    daily: 1,
                    weekly: 7,
                    monthly: 30
                }[period] || 30;
                
                const cutoffDate = new Date();
                cutoffDate.setDate(cutoffDate.getDate() - cutoffDays);
                
                relevantBurns = this.burnStats.burnHistory.filter(
                    burn => new Date(burn.timestamp) >= cutoffDate
                );
            }
            
            // Calculate burn rate (tokens per day)
            if (relevantBurns.length > 0) {
                const totalAmount = relevantBurns.reduce((sum, burn) => sum + burn.amount, 0);
                const oldestBurn = new Date(relevantBurns[0].timestamp);
                const daysDiff = Math.max(1, (now - oldestBurn) / (1000 * 60 * 60 * 24));
                analytics.burnRate = totalAmount / daysDiff;
            }
            
            // Estimate supply reduction percentage
            const estimatedSupply = 1000000; // Placeholder - would get from token contract
            analytics.supplyReduction = (analytics.totalBurned / estimatedSupply) * 100;
            
            return analytics;
            
        } catch (error) {
            console.error('Error calculating burn analytics:', error);
            return analytics;
        }
    }
    
    /**
     * Create visual burn notification embed
     * @param {number} burnAmount - Amount burned
     * @param {string} burnType - Type of burn
     * @param {Object} context - Additional context
     * @returns {EmbedBuilder} Discord embed
     */
    createBurnNotification(burnAmount, burnType, context = {}) {
        const embed = new EmbedBuilder()
            .setTitle('🔥 Tokens Burned - Deflationary Action')
            .setDescription('Vexium tokens have been permanently removed from circulation, increasing scarcity!')
            .setColor('#ff4500')
            .setTimestamp();
        
        // Format burn amount
        const formattedAmount = burnAmount >= 1 
            ? burnAmount.toFixed(2)
            : burnAmount.toFixed(6);
        
        embed.addFields(
            { name: '🔥 Amount Burned', value: `${formattedAmount} VXM`, inline: true },
            { name: '⚡ Burn Type', value: burnType.charAt(0).toUpperCase() + burnType.slice(1), inline: true },
            { name: '📉 Supply Impact', value: 'Decreased', inline: true }
        );
        
        // Add context-specific information
        if (context.burnRate) {
            embed.addFields({
                name: '📊 Burn Rate',
                value: `${(context.burnRate * 100).toFixed(2)}%`,
                inline: true
            });
        }
        
        if (context.multiplier && context.multiplier !== 1.0) {
            embed.addFields({
                name: '🎯 Market Multiplier',
                value: `${context.multiplier.toFixed(2)}x`,
                inline: true
            });
        }
        
        // Add total burned footer
        embed.setFooter({
            text: `Total Burned: ${this.burnStats.totalBurned.toFixed(2)} VXM | Deflationary Economics Active`
        });
        
        return embed;
    }
    
    /**
     * Helper methods
     */
    
    async estimateCurrentSupply() {
        // In production, this would query the token contract
        // For now, return a simulated supply based on activity
        return 1000000 - this.burnStats.totalBurned;
    }
    
    async getMarketCondition() {
        // In production, this would check market dynamics service
        // For now, return neutral condition
        return 'neutral';
    }
    
    async loadBurnStatistics() {
        // In production, load from database
        // For now, keep in memory
        console.log('📊 Burn statistics loaded from memory');
    }
    
    async saveBurnStatistics() {
        // In production, save to database
        // For now, keep in memory
        return true;
    }
    
    startBurnAnalytics() {
        // Start periodic analytics reporting
        setInterval(() => {
            const analytics = this.getBurnAnalytics('daily');
            if (analytics.burnRate > 0) {
                console.log(`🔥 Daily burn rate: ${analytics.burnRate.toFixed(2)} VXM/day | Total burned: ${analytics.totalBurned.toFixed(2)} VXM`);
            }
        }, 60 * 60 * 1000); // Every hour
    }
}

module.exports = BurnMechanicsService;