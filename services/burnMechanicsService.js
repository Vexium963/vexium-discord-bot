const { EmbedBuilder } = require('discord.js');

/**
 * Universal Transaction Fee Service
 * 
 * Applies consistent fees to ALL token transactions:
 * - 2% Burn Rate (removed from supply)
 * - 2% Tax to Treasury
 * - 1% to Liquidity Pool
 * - Total: 5% fee on all transactions
 */
class BurnMechanicsService {
    constructor(client) {
        this.client = client;
        this.vexiumService = client.vexiumService;
        this.tokenManager = client.tokenManager;
        
        // Universal Transaction Fee Configuration
        this.feeConfig = {
            // Fixed fee rates applied to ALL transactions
            burnRate: 0.02,      // 2% burn (removed from supply)
            treasuryTax: 0.02,   // 2% tax to treasury
            liquidityFee: 0.01,  // 1% to liquidity pool
            totalFeeRate: 0.05   // Total 5% fee
        };
        
        // Fee Statistics Tracking
        this.feeStats = {
            totalBurned: 0,
            totalTreasuryTax: 0,
            totalLiquidityFee: 0,
            transactionCount: 0,
            feeHistory: []
        };
        
        this.initialized = false;
    }
    
    /**
     * Initialize transaction fee service
     */
    async initialize() {
        if (this.initialized) return;
        
        console.log('💰 Universal Transaction Fee Service initializing...');
        console.log(`🔥 Burn Rate: ${(this.feeConfig.burnRate * 100)}%`);
        console.log(`🏦 Treasury Tax: ${(this.feeConfig.treasuryTax * 100)}%`);
        console.log(`💧 Liquidity Fee: ${(this.feeConfig.liquidityFee * 100)}%`);
        console.log(`📊 Total Fee Rate: ${(this.feeConfig.totalFeeRate * 100)}%`);
        
        try {
            // Load existing fee statistics
            await this.loadFeeStatistics();
            
            this.initialized = true;
            console.log('✅ Universal Transaction Fee Service initialized successfully');
            
        } catch (error) {
            console.error('❌ Transaction Fee Service initialization failed:', error);
            throw error;
        }
    }
    
    /**
     * Calculate transaction fees for any token amount
     * @param {number} transactionAmount - Amount in tokens
     * @returns {Object} Fee breakdown with amounts
     */
    calculateTransactionFees(transactionAmount) {
        const burnAmount = transactionAmount * this.feeConfig.burnRate;
        const treasuryAmount = transactionAmount * this.feeConfig.treasuryTax;
        const liquidityAmount = transactionAmount * this.feeConfig.liquidityFee;
        const totalFees = burnAmount + treasuryAmount + liquidityAmount;
        const netAmount = transactionAmount - totalFees;
        
        return {
            originalAmount: transactionAmount,
            netAmount: netAmount,
            totalFees: totalFees,
            burnAmount: burnAmount,
            treasuryAmount: treasuryAmount,
            liquidityAmount: liquidityAmount,
            feeRate: this.feeConfig.totalFeeRate
        };
    }
    
    /**
     * Execute universal transaction fees
     * @param {number} transactionAmount - Amount in tokens
     * @param {string} userId - User ID for tracking
     * @param {string} transactionType - Type of transaction for logging
     * @param {string} reason - Transaction reason
     * @returns {Object} Fee execution result
     */
    async executeTransactionFees(transactionAmount, userId, transactionType, reason) {
        if (!this.initialized) await this.initialize();
        
        try {
            // Calculate fee breakdown
            const feeBreakdown = this.calculateTransactionFees(transactionAmount);
            
            // Skip fees for very small amounts (< 0.01 tokens)
            if (feeBreakdown.totalFees < 0.01) {
                return {
                    success: true,
                    feeBreakdown: {
                        ...feeBreakdown,
                        burnAmount: 0,
                        treasuryAmount: 0,
                        liquidityAmount: 0,
                        totalFees: 0,
                        netAmount: transactionAmount
                    },
                    reason: 'Below minimum fee threshold'
                };
            }
            
            let executionResults = {
                burn: { success: false },
                treasury: { success: false },
                liquidity: { success: false }
            };
            
            // 1. Execute burn (2% removed from supply)
            if (feeBreakdown.burnAmount > 0) {
                try {
                    executionResults.burn = await this.vexiumService.burnTokens(feeBreakdown.burnAmount);
                    if (executionResults.burn.success) {
                        console.log(`🔥 Burned ${feeBreakdown.burnAmount.toFixed(6)} VXM from supply`);
                    }
                } catch (error) {
                    console.error('⚠️ Burn execution failed (non-critical):', error.message);
                    executionResults.burn = { success: false, error: error.message };
                }
            }
            
            // 2. Send to treasury (2% tax)
            if (feeBreakdown.treasuryAmount > 0) {
                try {
                    // In production, this would transfer to treasury wallet
                    // For now, simulate successful treasury transfer
                    executionResults.treasury = {
                        success: true,
                        txHash: `treasury_${Date.now()}`,
                        message: `Treasury tax: ${feeBreakdown.treasuryAmount.toFixed(6)} VXM`
                    };
                    console.log(`🏦 Treasury tax: ${feeBreakdown.treasuryAmount.toFixed(6)} VXM`);
                } catch (error) {
                    console.error('⚠️ Treasury transfer failed (non-critical):', error.message);
                    executionResults.treasury = { success: false, error: error.message };
                }
            }
            
            // 3. Send to liquidity pool (1% fee)
            if (feeBreakdown.liquidityAmount > 0) {
                try {
                    // In production, this would add to liquidity pool
                    // For now, simulate successful liquidity addition
                    executionResults.liquidity = {
                        success: true,
                        txHash: `liquidity_${Date.now()}`,
                        message: `Liquidity fee: ${feeBreakdown.liquidityAmount.toFixed(6)} VXM`
                    };
                    console.log(`💧 Liquidity fee: ${feeBreakdown.liquidityAmount.toFixed(6)} VXM`);
                } catch (error) {
                    console.error('⚠️ Liquidity pool failed (non-critical):', error.message);
                    executionResults.liquidity = { success: false, error: error.message };
                }
            }
            
            // Track fee statistics
            await this.trackFees(feeBreakdown, userId, transactionType, reason, executionResults);
            
            return {
                success: true,
                feeBreakdown: feeBreakdown,
                executionResults: executionResults,
                message: `Universal fees applied: ${(this.feeConfig.totalFeeRate * 100)}% total`
            };
            
        } catch (error) {
            console.error('❌ Universal transaction fees failed:', error);
            return {
                success: false,
                error: error.message,
                feeBreakdown: this.calculateTransactionFees(transactionAmount)
            };
        }
    }
    
    /**
     * Track fee statistics
     */
    async trackFees(feeBreakdown, userId, transactionType, reason, executionResults) {
        try {
            // Update totals
            if (executionResults.burn.success) {
                this.feeStats.totalBurned += feeBreakdown.burnAmount;
            }
            if (executionResults.treasury.success) {
                this.feeStats.totalTreasuryTax += feeBreakdown.treasuryAmount;
            }
            if (executionResults.liquidity.success) {
                this.feeStats.totalLiquidityFee += feeBreakdown.liquidityAmount;
            }
            
            this.feeStats.transactionCount += 1;
            
            // Add to history
            const feeRecord = {
                timestamp: new Date().toISOString(),
                userId,
                transactionType,
                reason,
                ...feeBreakdown,
                executionResults
            };
            
            this.feeStats.feeHistory.push(feeRecord);
            
            // Keep history manageable (last 1000 transactions)
            if (this.feeStats.feeHistory.length > 1000) {
                this.feeStats.feeHistory = this.feeStats.feeHistory.slice(-1000);
            }
            
            // Persist statistics
            await this.saveFeeStatistics();
            
        } catch (error) {
            console.error('Error tracking fees:', error);
        }
    }
    
    /**
     * Get fee analytics
     */
    getFeeAnalytics() {
        return {
            totalTransactions: this.feeStats.transactionCount,
            totalBurned: this.feeStats.totalBurned,
            totalTreasuryTax: this.feeStats.totalTreasuryTax,
            totalLiquidityFee: this.feeStats.totalLiquidityFee,
            feeRates: {
                burn: this.feeConfig.burnRate,
                treasury: this.feeConfig.treasuryTax,
                liquidity: this.feeConfig.liquidityFee,
                total: this.feeConfig.totalFeeRate
            }
        };
    }
    
    /**
     * Create transaction fee notification embed
     */
    createFeeNotification(feeBreakdown) {
        const embed = new EmbedBuilder()
            .setTitle('💰 Universal Transaction Fees Applied')
            .setDescription('All token transactions include fees for economic sustainability')
            .setColor('#ffa500')
            .setTimestamp();
        
        embed.addFields(
            { name: '🔥 Burned', value: `${feeBreakdown.burnAmount.toFixed(4)} VXM (${(this.feeConfig.burnRate * 100)}%)`, inline: true },
            { name: '🏦 Treasury Tax', value: `${feeBreakdown.treasuryAmount.toFixed(4)} VXM (${(this.feeConfig.treasuryTax * 100)}%)`, inline: true },
            { name: '💧 Liquidity Fee', value: `${feeBreakdown.liquidityAmount.toFixed(4)} VXM (${(this.feeConfig.liquidityFee * 100)}%)`, inline: true },
            { name: '📊 Total Fees', value: `${feeBreakdown.totalFees.toFixed(4)} VXM (${(this.feeConfig.totalFeeRate * 100)}%)`, inline: true },
            { name: '💎 Net Amount', value: `${feeBreakdown.netAmount.toFixed(4)} VXM`, inline: true },
            { name: '📈 Fee Rate', value: `${(this.feeConfig.totalFeeRate * 100)}% on all transactions`, inline: true }
        );
        
        embed.setFooter({
            text: `Total Burned: ${this.feeStats.totalBurned.toFixed(2)} VXM | Transactions: ${this.feeStats.transactionCount}`
        });
        
        return embed;
    }
    
    /**
     * Helper methods for statistics persistence
     */
    async loadFeeStatistics() {
        // In production, load from database
        console.log('📊 Fee statistics loaded from memory');
    }
    
    async saveFeeStatistics() {
        // In production, save to database
        return true;
    }
    
    /**
     * Execute activity-based burn for risk activities (heist, rob, etc.)
     * @param {string} activityType - Type of activity (heist, rob, etc.)
     * @param {string} userId - User performing the activity
     * @param {Object} options - Activity options (target, riskLevel, etc.)
     * @returns {Object} Activity burn result
     */
    async executeActivityBurn(activityType, userId, options = {}) {
        try {
            // Activity burn rates based on risk level
            const activityBurnRates = {
                heist: { 
                    high: { baseFee: 5.0, burnUsd: 0.10 },    // $0.10 burn fee
                    medium: { baseFee: 3.0, burnUsd: 0.05 },  // $0.05 burn fee
                    low: { baseFee: 1.0, burnUsd: 0.02 }      // $0.02 burn fee
                },
                rob: {
                    high: { baseFee: 3.0, burnUsd: 0.05 },    // $0.05 burn fee
                    medium: { baseFee: 2.0, burnUsd: 0.03 },  // $0.03 burn fee
                    low: { baseFee: 1.0, burnUsd: 0.02 }      // $0.02 burn fee
                },
                launder: {
                    high: { baseFee: 4.0, burnUsd: 0.08 },    // $0.08 burn fee
                    medium: { baseFee: 2.5, burnUsd: 0.04 },  // $0.04 burn fee
                    low: { baseFee: 1.5, burnUsd: 0.025 }     // $0.025 burn fee
                }
            };
            
            const riskLevel = options.riskLevel || 'medium';
            const activity = activityBurnRates[activityType] || activityBurnRates.rob;
            const burnConfig = activity[riskLevel] || activity.medium;
            
            // Calculate burn amount in tokens based on current price
            const currentPrice = this.client.priceService?.getCurrentPrice() || 0.001;
            const burnAmount = burnConfig.burnUsd / currentPrice;
            
            // Get user's current balance
            const tokenManager = this.client.tokenManager;
            const userBalance = await tokenManager.getBalance(userId);
            
            if (!userBalance.success || userBalance.balance < burnAmount) {
                return {
                    success: false,
                    error: 'Insufficient balance for activity burn fee',
                    burnAmount: burnAmount,
                    burnUsd: burnConfig.burnUsd,
                    requiredBalance: burnAmount,
                    userBalance: userBalance.balance || 0
                };
            }
            
            // Execute the burn by deducting from user's balance
            const deductResult = await tokenManager.removeTokens(
                userId, 
                burnAmount, 
                `${activityType} activity burn fee`
            );
            
            if (!deductResult.success) {
                return {
                    success: false,
                    error: deductResult.error || 'Failed to deduct burn fee',
                    burnAmount: burnAmount,
                    burnUsd: burnConfig.burnUsd
                };
            }
            
            // Track the burned tokens in statistics
            this.feeStats.totalBurned += burnAmount;
            this.feeStats.transactionCount += 1;
            
            return {
                success: true,
                burnAmount: burnAmount,
                burnUsd: burnConfig.burnUsd,
                activityType: activityType,
                riskLevel: riskLevel,
                userBalance: deductResult.newBalance || (userBalance.balance - burnAmount),
                message: `Activity burn executed: ${burnAmount.toFixed(6)} VXM ($${burnConfig.burnUsd}) for ${activityType}`
            };
            
        } catch (error) {
            console.error(`⚠️ Activity burn failed for ${activityType}:`, error.message);
            return {
                success: false,
                error: error.message,
                burnAmount: 0,
                burnUsd: 0
            };
        }
    }
}

module.exports = BurnMechanicsService;