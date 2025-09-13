const { storage } = require('../server/storage');

class TokenManager {
    constructor(client) {
        this.client = client;
        this.priceService = client.priceService;
        console.log('TokenManager initialized - token contract will handle fees automatically');
        
        // Base USD amounts for economy commands (will be scaled by price)
        this.BASE_USD_REWARDS = {
            DAILY: 0.50,      // $0.50 daily reward
            WORK: {
                BASIC: 0.25,   // $0.25 for basic work
                SKILLED: 0.35, // $0.35 for skilled work
                PREMIUM: 0.50  // $0.50 for premium work
            },
            RISK: {
                ROB: 0.75,     // $0.75 potential rob reward
                HEIST: 2.00,   // $2.00 potential heist reward
                LAUNDER: 0.60, // $0.60 potential launder reward
                SLUT: 0.40,    // $0.40 potential activity reward
                STEAL: 0.30    // $0.30 potential steal reward
            },
            BANKING: {
                INTEREST: 0.10, // $0.10 base interest
                LOAN_BONUS: 0.20 // $0.20 loan approval bonus
            }
        };

        // Dynamic scaling configuration
        this.SCALING_CONFIG = {
            // Price tiers for scaling rewards (price -> scaling factor)
            PRICE_TIERS: [
                { maxPrice: 0.001, scalingFactor: 1.0 },    // Base tier: no scaling
                { maxPrice: 0.005, scalingFactor: 0.85 },   // 15% reduction
                { maxPrice: 0.01,  scalingFactor: 0.70 },   // 30% reduction
                { maxPrice: 0.05,  scalingFactor: 0.55 },   // 45% reduction
                { maxPrice: 0.10,  scalingFactor: 0.40 },   // 60% reduction
                { maxPrice: 0.50,  scalingFactor: 0.25 },   // 75% reduction
                { maxPrice: 1.00,  scalingFactor: 0.15 },   // 85% reduction
                { maxPrice: 5.00,  scalingFactor: 0.10 },   // 90% reduction
                { maxPrice: Infinity, scalingFactor: 0.05 }  // Maximum scaling: 95% reduction
            ],
            // Anti-inflation measures
            PRICE_STABILITY: {
                MAX_PRICE_CHANGE: 0.5,  // Max 50% price change per update for scaling
                SMOOTHING_FACTOR: 0.2,  // 20% weight for new price, 80% for old
                MIN_SCALING_FACTOR: 0.05, // Never scale below 5% of original
                MAX_SCALING_FACTOR: 2.0   // Never scale above 200% of original
            }
        };

        // Price smoothing for stable rewards
        this.smoothedPrice = 0.001;
        this.lastScalingUpdate = Date.now();

        // Legacy compatibility
        this.USD_REWARDS = this.BASE_USD_REWARDS;
    }

    /**
     * Convert USD amount to token amount using current price with scaling
     * @param {number} usdAmount - USD amount to convert
     * @param {boolean} applyScaling - Whether to apply dynamic scaling (default: false for backwards compatibility)
     * @returns {number} - Token amount
     */
    usdToTokens(usdAmount, applyScaling = false) {
        if (!this.priceService) {
            console.warn('Price service not available, using fallback rate');
            return Math.floor(usdAmount * 1000); // Fallback: $0.001 per token
        }
        
        // Apply dynamic scaling if requested
        if (applyScaling) {
            const scaledAmount = this.getScaledReward(usdAmount);
            return this.priceService.usdToTokens(scaledAmount);
        }
        
        return this.priceService.usdToTokens(usdAmount);
    }

    /**
     * Convert token amount to USD using current price
     * @param {number} tokenAmount - Token amount to convert
     * @returns {number} - USD amount
     */
    tokensToUsd(tokenAmount) {
        if (!this.priceService) {
            console.warn('Price service not available, using fallback rate');
            return tokenAmount * 0.001; // Fallback: $0.001 per token
        }
        
        return this.priceService.tokensToUsd(tokenAmount);
    }

    /**
     * Get current Vexium price and status
     * @returns {Object} - Price information
     */
    getPriceInfo() {
        if (!this.priceService) {
            return {
                price: 0.001,
                formattedPrice: '$0.001 (fallback)',
                isFresh: false,
                lastUpdated: null
            };
        }
        
        return this.priceService.getPriceStatus();
    }

    /**
     * Process deposit from wallet to bank account
     * @param {string} userId - User ID
     * @param {number} amount - Amount to deposit
     * @returns {Object} - Success status
     */
    async processDeposit(userId, amount) {
        try {
            // For now, we'll handle this as a simple balance transfer
            // In a real implementation, this would interact with the blockchain
            let user = await storage.getUserByDiscordId(userId);
            if (!user) {
                // Create user if they don't exist
                user = await storage.createUser({
                    discordId: userId,
                    username: 'Unknown',
                    discriminator: '0000',
                    isVerified: false
                });
            }

            // Check if user has sufficient balance
            const balanceResult = await this.getBalance(userId);
            if (!balanceResult.success || balanceResult.balance < amount) {
                return {
                    success: false,
                    error: 'Insufficient balance'
                };
            }

            // Get wallet and deduct balance
            const wallet = await storage.getWallet(user.id);
            const currentBalance = parseFloat(wallet?.balance) || 0;
            const newBalance = currentBalance - amount;
            
            // Only update if balance actually changed
            if (newBalance !== currentBalance) {
                await storage.updateUserBalance(user.id, newBalance);
            }

            return {
                success: true,
                amount: amount,
                newBalance: newBalance
            };
        } catch (error) {
            console.error('Error processing deposit:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Add tokens to user's account with USD-based rewards and optional transaction burn
     * @param {string} userId - User ID
     * @param {number} usdAmount - USD amount to convert to tokens (REQUIRED for consistency)
     * @param {string} reason - Reason for transaction
     * @param {string} type - Transaction type (reward, transfer, etc.)
     * @param {boolean} applyTransactionBurn - Whether to apply transaction burn (default: false for rewards)
     * @returns {Object} - Success status and transaction details
     */
    async addTokens(userId, usdAmount, reason, type = 'reward', applyTransactionBurn = false) {
        try {
            // Convert USD to tokens with single authoritative conversion
            const amount = this.usdToTokens(usdAmount);
            const capturedPrice = this.priceService?.getCurrentPrice() || 0.001;

            // Get user and wallet
            let user = await storage.getUserByDiscordId(userId);
            if (!user) {
                // Create user if they don't exist
                user = await storage.createUser({
                    discordId: userId,
                    username: 'Unknown',
                    discriminator: '0000',
                    isVerified: false
                });
            }

            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                wallet = await storage.createWallet({
                    userId: user.id,
                    phantomAddress: null,
                    balance: '0',
                    isLinked: false
                });
            }

            // Allow off-chain accrual for unlinked users (they can claim when they link later)
            const isLinked = wallet.isLinked && wallet.phantomAddress;
            if (!isLinked) {
                console.log(`📝 Off-chain accrual for user ${userId}: ${amount} tokens (${usdAmount} USD)`);
            }

            // Note: Transaction burns are handled later in this method (line ~299)
            // This prevents double burning

            // Token contract will handle fees automatically
            const netAmount = amount;

            // Get vexium service from client
            const vexiumService = this.client.vexiumService;
            if (!vexiumService) {
                throw new Error('VexiumService not initialized');
            }

            // Handle distribution based on wallet status
            let distribution;
            const isTestMode = process.env.TEST_MODE === 'true';
            
            if (!isLinked) {
                // Off-chain accrual - store in database only
                distribution = {
                    success: true,
                    txHash: `offchain_${Date.now()}`,
                    message: `Off-chain accrual: ${netAmount} Vexium tokens (link wallet to claim on-chain)`,
                    explorerUrl: null,
                    isOffChain: true
                };
                console.log(`📝 Off-chain accrual: ${netAmount} Vexium tokens for user ${userId}`);
            } else if (isTestMode) {
                // Simulate distribution in test mode
                distribution = {
                    success: true,
                    txHash: 'test_' + Date.now(),
                    message: `Test mode: ${netAmount} Vexium tokens simulated`,
                    explorerUrl: null
                };
                console.log(`🧪 Test mode: Simulating ${netAmount} Vexium distribution to ${wallet.phantomAddress}`);
            } else {
                // Distribute real tokens to user's wallet
                distribution = await vexiumService.distributeTokens(wallet.phantomAddress, netAmount);
                
                if (!distribution.success) {
                    throw new Error(`Token distribution failed: ${distribution.error}`);
                }
                
                // Ensure we have a valid amount
                if (!netAmount || netAmount <= 0) {
                    throw new Error('Invalid token amount for distribution');
                }
            }

            // Apply Enhanced Burn Mechanics for deflationary economics (user-funded)
            let burnResult = null;
            const burnMechanicsService = this.client.burnMechanicsService;
            
            // Only apply transaction burn for self-initiated actions where user is the actor
            // DO NOT charge recipients burn fees for transfers, marketplace, investment, or gambling
            // The SPENDER should pay burns, not the recipient
            const selfInitiatedTypes = ['reward', 'daily_reward', 'work']; // Types where recipient IS the actor
            const shouldApplyBurn = applyTransactionBurn && selfInitiatedTypes.includes(type);
            
            if (burnMechanicsService && type !== 'claim' && type !== 'rollback' && type !== 'activity_burn' && type !== 'transaction_burn' && shouldApplyBurn && usdAmount >= 0.10) { // Min $0.10 for burns
                try {
                    // Map transaction types to burn categories
                    const burnTypeMap = {
                        'reward': 'base',
                        'daily_reward': 'base', 
                        'work': 'base'
                    };
                    
                    const burnType = burnTypeMap[type] || 'base';
                    
                    // Execute transaction burn (user-funded - burns based on USD amount)
                    burnResult = await burnMechanicsService.executeTransactionBurn(
                        this.usdToTokens(usdAmount), // Convert USD to tokens for burn calculation
                        burnType,
                        userId,
                        reason
                    );
                    
                    if (burnResult.success && burnResult.burnAmount > 0) {
                        console.log(`🔥 User-funded transaction burn: ${burnResult.burnAmount.toFixed(6)} VXM deducted from user (${(burnResult.burnRate * 100).toFixed(2)}% rate)`);
                    }
                } catch (error) {
                    console.error('⚠️ Burn mechanics failed (non-critical):', error.message);
                }
            }

            // Ensure netAmount is a valid number
            if (isNaN(netAmount) || netAmount <= 0) {
                throw new Error('Invalid token amount calculated');
            }
            
            // Update database balance
            const newBalance = parseFloat(wallet.balance || '0') + netAmount;
            await storage.updateWallet(user.id, {
                balance: newBalance.toString()
            });

            // Create transaction record with USD info using captured price
            const priceInfo = this.getPriceInfo();
            const usdValue = usdAmount; // Use the provided USD amount for consistency
            
            await storage.createTransaction({
                toUserId: user.id,
                amount: netAmount.toString(),
                type: type,
                status: distribution.isOffChain ? 'pending_wallet_link' : 'completed',
                description: `${reason} (${netAmount} Vexium ≈ $${usdValue.toFixed(4)} @ $${capturedPrice.toFixed(6)})`,
                reference: distribution.txHash || `${type}_${user.id}_${Date.now()}`,
                createdAt: new Date(),
                updatedAt: new Date()
            });

            return {
                success: true,
                newBalance,
                originalAmount: amount,
                netAmount,
                usdValue: usdValue,
                capturedPrice: capturedPrice,
                priceInfo,
                txHash: distribution.txHash,
                isOffChain: distribution.isOffChain || false,
                message: distribution.isOffChain 
                    ? `Off-chain accrual: ${netAmount} Vexium tokens ≈ $${usdValue.toFixed(4)} (link wallet to claim on-chain)`
                    : `Successfully added ${netAmount} Vexium tokens ≈ $${usdValue.toFixed(4)}`,
                explorerUrl: distribution.explorerUrl,
                burnResult: burnResult // Include burn information for commands to display
            };

        } catch (error) {
            console.error('Error adding tokens:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Add direct token amounts to user's account (for transfers, sales, loans, etc.)
     * @param {string} userId - User ID
     * @param {number} tokenAmount - Token amount to add directly
     * @param {string} reason - Reason for transaction
     * @param {string} type - Transaction type (sale, loan, transfer, etc.)
     * @returns {Object} - Success status and transaction details
     */
    async addDirectTokens(userId, tokenAmount, reason, type = 'transfer') {
        try {
            const amount = tokenAmount;
            const capturedPrice = this.priceService?.getCurrentPrice() || 0.001;

            // Get user and wallet
            let user = await storage.getUserByDiscordId(userId);
            if (!user) {
                user = await storage.createUser({
                    discordId: userId,
                    username: 'Unknown',
                    discriminator: '0000',
                    isVerified: false
                });
            }

            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                wallet = await storage.createWallet({
                    userId: user.id,
                    phantomAddress: null,
                    balance: '0',
                    isLinked: false
                });
            }

            // Allow off-chain accrual for unlinked users
            const isLinked = wallet.isLinked && wallet.phantomAddress;
            if (!isLinked) {
                console.log(`📝 Off-chain accrual for user ${userId}: ${amount} tokens (direct transfer)`);
            }

            const netAmount = amount;

            // Get vexium service from client  
            const vexiumService = this.client.vexiumService;
            if (!vexiumService && isLinked && process.env.TEST_MODE !== 'true') {
                throw new Error('VexiumService not initialized');
            }

            // Handle distribution based on wallet status
            let distribution;
            const isTestMode = process.env.TEST_MODE === 'true';
            
            if (!isLinked) {
                // Off-chain accrual - store in database only
                distribution = {
                    success: true,
                    txHash: `offchain_direct_${Date.now()}`,
                    message: `Off-chain accrual: ${netAmount} Vexium tokens (link wallet to claim on-chain)`,
                    explorerUrl: null,
                    isOffChain: true
                };
                console.log(`📝 Off-chain direct transfer: ${netAmount} Vexium tokens for user ${userId}`);
            } else if (isTestMode) {
                // Simulate distribution in test mode
                distribution = {
                    success: true,
                    txHash: 'test_direct_' + Date.now(),
                    message: `Test mode: ${netAmount} Vexium tokens simulated`,
                    explorerUrl: null
                };
                console.log(`🧪 Test mode: Simulating ${netAmount} Vexium direct transfer to ${wallet.phantomAddress}`);
            } else {
                // Distribute real tokens to user's wallet
                distribution = await vexiumService.distributeTokens(wallet.phantomAddress, netAmount);
                
                if (!distribution.success) {
                    throw new Error(`Token distribution failed: ${distribution.error}`);
                }
                
                if (!netAmount || netAmount <= 0) {
                    throw new Error('Invalid token amount for distribution');
                }
            }

            // Ensure netAmount is a valid number
            if (isNaN(netAmount) || netAmount <= 0) {
                throw new Error('Invalid token amount calculated');
            }
            
            // Update database balance
            const newBalance = parseFloat(wallet.balance || '0') + netAmount;
            await storage.updateWallet(user.id, {
                balance: newBalance.toString()
            });

            // Create transaction record
            const usdValue = this.tokensToUsd(netAmount);
            
            await storage.createTransaction({
                toUserId: user.id,
                amount: netAmount.toString(),
                type: type,
                status: distribution.isOffChain ? 'pending_wallet_link' : 'completed',
                description: `${reason} (${netAmount} Vexium ≈ $${usdValue.toFixed(4)} @ $${capturedPrice.toFixed(6)})`,
                reference: distribution.txHash || `${type}_${user.id}_${Date.now()}`,
                createdAt: new Date(),
                updatedAt: new Date()
            });

            return {
                success: true,
                newBalance,
                originalAmount: tokenAmount,
                netAmount,
                usdValue: usdValue,
                capturedPrice: capturedPrice,
                priceInfo: this.getPriceInfo(),
                txHash: distribution.txHash,
                isOffChain: distribution.isOffChain || false,
                message: distribution.isOffChain 
                    ? `Off-chain accrual: ${netAmount} Vexium tokens ≈ $${usdValue.toFixed(4)} (link wallet to claim on-chain)`
                    : `Successfully added ${netAmount} Vexium tokens ≈ $${usdValue.toFixed(4)}`,
                explorerUrl: distribution.explorerUrl
            };

        } catch (error) {
            console.error('Error adding direct tokens:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Remove tokens from user's account (for purchases, losses, etc.) with spend-side burn
     * @param {string} userId - User ID
     * @param {number} amount - Amount to remove
     * @param {string} reason - Reason for transaction
     * @param {string} type - Transaction type (purchase, loss, etc.)
     * @param {boolean} applyBurn - Whether to apply transaction burn (default: true for spend operations)
     * @returns {Object} - Success status and transaction details
     */
    async removeTokens(userId, amount, reason, type = 'purchase', applyBurn = true) {
        try {
            // Get user and wallet
            let user = await storage.getUserByDiscordId(userId);
            if (!user) {
                // Create user if they don't exist
                user = await storage.createUser({
                    discordId: userId,
                    username: 'Unknown',
                    discriminator: '0000',
                    isVerified: false
                });
            }

            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                wallet = await storage.createWallet({
                    userId: user.id,
                    phantomAddress: null,
                    balance: '0',
                    isLinked: false
                });
            }

            const currentBalance = parseFloat(wallet.balance || '0');
            
            // Apply Enhanced Burn Mechanics for spend-side operations (user-funded)
            let burnResult = null;
            let totalAmountNeeded = amount;
            const burnMechanicsService = this.client?.burnMechanicsService;
            
            // Apply transaction burn for spend operations where user is the spender
            const spendTypes = ['purchase', 'marketplace_buy', 'investment', 'gambling', 'marketplace_sell', 'laundering', 'real_estate', 'portfolio_investment'];
            const shouldApplyBurn = applyBurn && spendTypes.includes(type) && this.tokensToUsd(amount) >= 0.10; // Min $0.10 for burns
            
            if (burnMechanicsService && shouldApplyBurn) {
                try {
                    // Map transaction types to burn categories
                    const burnTypeMap = {
                        'purchase': 'base',
                        'marketplace_buy': 'marketplace',
                        'marketplace_sell': 'marketplace',
                        'investment': 'investment',
                        'gambling': 'gambling',
                        'laundering': 'gambling', // Laundering is high-risk like gambling
                        'real_estate': 'investment', // Real estate is investment-like
                        'portfolio_investment': 'investment'
                    };
                    
                    const burnType = burnTypeMap[type] || 'base';
                    
                    // Calculate approximate burn amount for balance check
                    // Get burn rate from configuration
                    const burnRates = burnMechanicsService.burnConfig?.transactionBurn || {};
                    const burnRate = burnRates[burnType] || burnRates.base || 0.02; // Default 2%
                    const estimatedBurnAmount = amount * burnRate;
                    
                    totalAmountNeeded += estimatedBurnAmount;
                    
                    // Check if user has sufficient balance for BOTH main amount AND estimated burn fee
                    if (currentBalance < totalAmountNeeded) {
                        throw new Error(`Insufficient balance. You have ${currentBalance.toFixed(6)} VXM, need approximately ${totalAmountNeeded.toFixed(6)} VXM (${amount.toFixed(6)} + ~${estimatedBurnAmount.toFixed(6)} burn fee)`);
                    }
                    
                    // Execute the actual burn (user-funded)
                    burnResult = await burnMechanicsService.executeTransactionBurn(
                        amount,
                        burnType,
                        userId,
                        `Spend burn: ${reason}`
                    );
                    
                    if (burnResult.success && burnResult.burnAmount > 0) {
                        console.log(`🔥 Spend-side transaction burn: ${burnResult.burnAmount.toFixed(6)} VXM deducted from spender (${(burnResult.burnRate * 100).toFixed(2)}% rate)`);
                    }
                } catch (error) {
                    console.error('⚠️ Spend-side burn failed:', error.message);
                    throw error; // Fail the entire operation if burn fails
                }
            } else {
                // Check if user has sufficient balance for main amount only
                if (currentBalance < amount) {
                    throw new Error(`Insufficient balance. You have ${currentBalance.toFixed(6)} VXM, need ${amount.toFixed(6)} VXM`);
                }
            }

            // Update database balance (remove main amount only - burn was already deducted)
            const newBalance = currentBalance - amount;
            await storage.updateWallet(user.id, {
                balance: newBalance.toString()
            });

            // Create transaction record for main removal
            await storage.createTransaction({
                fromUserId: user.id,
                amount: amount.toString(),
                type: type,
                status: 'completed',
                description: `${reason} (${amount.toFixed(6)} VXM)`,
                reference: `${type}_${user.id}_${Date.now()}`
            });

            const result = {
                success: true,
                newBalance,
                originalAmount: amount,
                txHash: `removal_${user.id}_${Date.now()}`,
                message: `Successfully removed ${amount.toFixed(6)} VXM tokens`
            };
            
            // Add burn information if burn was executed
            if (burnResult && burnResult.success && burnResult.burnAmount > 0) {
                result.transactionBurn = {
                    burnAmount: burnResult.burnAmount,
                    burnRate: burnResult.burnRate,
                    burnUsd: this.tokensToUsd(burnResult.burnAmount),
                    userFunded: burnResult.userFunded || true
                };
                result.message += ` (+ ${burnResult.burnAmount.toFixed(6)} VXM burn fee)`;
            }
            
            return result;

        } catch (error) {
            console.error('Error removing tokens:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Transfer tokens between users with transaction burn mechanics
     * @param {string} fromUserId - Sender user ID
     * @param {string} toUserId - Recipient user ID
     * @param {number} amount - Amount to transfer (in tokens)
     * @param {string} reason - Reason for transaction
     * @param {string} transactionType - Type for burn calculation ('transfer', 'marketplace', 'investment', etc.)
     * @returns {Object} - Success status and transaction details
     */
    async transferTokens(fromUserId, toUserId, amount, reason, transactionType = 'transfer') {
        try {
            // Execute transaction burn first (user-funded)
            let transactionBurn = null;
            const burnMechanicsService = this.client?.burnMechanicsService;
            if (burnMechanicsService) {
                try {
                    transactionBurn = await burnMechanicsService.executeTransactionBurn(
                        amount,
                        transactionType,
                        fromUserId,
                        `Transfer burn: ${reason}`
                    );
                    
                    if (transactionBurn.success && transactionBurn.burnAmount > 0) {
                        console.log(`🔥 Transfer transaction burn: ${transactionBurn.burnAmount.toFixed(6)} VXM deducted from sender`);
                    }
                } catch (error) {
                    console.warn('⚠️ Transaction burn failed (non-critical):', error.message);
                    // Continue with transfer even if burn fails
                }
            }
            
            // Remove tokens from sender (applyBurn = false to prevent double-charging since we already applied burn above)
            const removal = await this.removeTokens(fromUserId, amount, reason, 'transfer_out', false);
            if (!removal.success) {
                return removal;
            }

            // Add tokens to recipient (convert amount to USD for consistency)
            const usdAmount = this.tokensToUsd(amount);
            const addition = await this.addTokens(toUserId, usdAmount, reason, 'transfer_in');
            if (!addition.success) {
                // Rollback - add tokens back to sender
                await this.addTokens(fromUserId, this.tokensToUsd(amount), 'Transfer rollback', 'rollback');
                return addition;
            }

            const result = {
                success: true,
                senderBalance: removal.newBalance,
                recipientBalance: addition.newBalance,
                txHash: addition.txHash,
                message: `Successfully transferred ${amount} Vexium tokens`,
                explorerUrl: addition.explorerUrl,
                transferredAmount: amount
            };
            
            // Add burn information if burn was executed
            if (transactionBurn && transactionBurn.success && transactionBurn.burnAmount > 0) {
                result.transactionBurn = {
                    burnAmount: transactionBurn.burnAmount,
                    burnRate: transactionBurn.burnRate,
                    burnUsd: this.tokensToUsd(transactionBurn.burnAmount),
                    userFunded: transactionBurn.userFunded || false
                };
            }
            
            return result;

        } catch (error) {
            console.error('Error transferring tokens:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get user's token balance
     * @param {string} userId - User ID
     * @returns {Object} - Balance information
     */
    async getBalance(userId) {
        try {
            let user = await storage.getUserByDiscordId(userId);
            if (!user) {
                // Create user if they don't exist
                user = await storage.createUser({
                    discordId: userId,
                    username: 'Unknown',
                    discriminator: '0000',
                    isVerified: false
                });
            }

            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                wallet = await storage.createWallet({
                    userId: user.id,
                    phantomAddress: null,
                    balance: '0',
                    isLinked: false
                });
            }

            return {
                success: true,
                balance: parseFloat(wallet.balance || '0'),
                isLinked: wallet.isLinked,
                phantomAddress: wallet.phantomAddress
            };

        } catch (error) {
            console.error('Error getting balance:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get dynamically scaled reward amount based on current token price
     * @param {number} baseUsdAmount - Base USD reward amount
     * @returns {number} - Scaled USD reward amount
     */
    getScaledReward(baseUsdAmount) {
        try {
            const currentPrice = this.priceService?.getCurrentPrice() || 0.001;
            
            // Update smoothed price for stability
            this.updateSmoothedPrice(currentPrice);
            
            // Get scaling factor based on smoothed price
            const scalingFactor = this.getScalingFactor(this.smoothedPrice);
            
            // Apply scaling with bounds checking
            const scaledAmount = baseUsdAmount * scalingFactor;
            
            // Ensure scaled amount is within acceptable bounds
            const minAmount = baseUsdAmount * this.SCALING_CONFIG.PRICE_STABILITY.MIN_SCALING_FACTOR;
            const maxAmount = baseUsdAmount * this.SCALING_CONFIG.PRICE_STABILITY.MAX_SCALING_FACTOR;
            
            return Math.max(minAmount, Math.min(scaledAmount, maxAmount));
            
        } catch (error) {
            console.warn('Error calculating scaled reward, using base amount:', error.message);
            return baseUsdAmount;
        }
    }

    /**
     * Update smoothed price for stable reward calculations
     * @param {number} currentPrice - Current market price
     */
    updateSmoothedPrice(currentPrice) {
        const now = Date.now();
        const timeSinceLastUpdate = now - this.lastScalingUpdate;
        
        // Only update every 30 seconds to prevent rapid fluctuations
        if (timeSinceLastUpdate < 30000 && this.smoothedPrice > 0) {
            return;
        }
        
        if (this.smoothedPrice <= 0) {
            // Initialize smoothed price
            this.smoothedPrice = currentPrice;
        } else {
            // Apply smoothing formula with max change protection
            const maxChange = this.smoothedPrice * this.SCALING_CONFIG.PRICE_STABILITY.MAX_PRICE_CHANGE;
            const priceChange = Math.max(
                -maxChange, 
                Math.min(maxChange, currentPrice - this.smoothedPrice)
            );
            
            const smoothingFactor = this.SCALING_CONFIG.PRICE_STABILITY.SMOOTHING_FACTOR;
            this.smoothedPrice += priceChange * smoothingFactor;
        }
        
        this.lastScalingUpdate = now;
    }

    /**
     * Get scaling factor based on token price tier
     * @param {number} price - Current token price
     * @returns {number} - Scaling factor (0.05 to 2.0)
     */
    getScalingFactor(price) {
        const priceTiers = this.SCALING_CONFIG.PRICE_TIERS;
        
        // Find appropriate price tier
        for (const tier of priceTiers) {
            if (price <= tier.maxPrice) {
                return tier.scalingFactor;
            }
        }
        
        // Default to minimum scaling factor
        return this.SCALING_CONFIG.PRICE_STABILITY.MIN_SCALING_FACTOR;
    }

    /**
     * Get reward information with scaling details
     * @param {number} baseUsdAmount - Base reward amount
     * @returns {Object} - Detailed reward information
     */
    getRewardInfo(baseUsdAmount) {
        const scaledAmount = this.getScaledReward(baseUsdAmount);
        const currentPrice = this.priceService?.getCurrentPrice() || 0.001;
        const scalingFactor = this.getScalingFactor(this.smoothedPrice);
        
        return {
            baseUsdAmount,
            scaledUsdAmount: scaledAmount,
            tokenAmount: this.usdToTokens(scaledAmount),
            currentPrice,
            smoothedPrice: this.smoothedPrice,
            scalingFactor,
            reductionPercent: Math.round((1 - scalingFactor) * 100),
            priceInfo: this.getPriceInfo()
        };
    }

    /**
     * Check if user has sufficient balance for a transaction
     * @param {string} userId - User ID
     * @param {number} amount - Amount to check
     * @returns {Object} - Check result
     */
    async hasBalance(userId, amount) {
        const balanceInfo = await this.getBalance(userId);
        
        if (!balanceInfo.success) {
            return balanceInfo;
        }

        return {
            success: true,
            hasBalance: balanceInfo.balance >= amount,
            currentBalance: balanceInfo.balance,
            required: amount,
            deficit: Math.max(0, amount - balanceInfo.balance)
        };
    }

    /**
     * Apply gambling/risk result (win or lose tokens)
     * @param {string} userId - User ID
     * @param {number} amount - Amount won (positive) or lost (negative)
     * @param {string} activity - Activity name (rob, heist, etc.)
     * @returns {Object} - Result of gambling transaction
     */
    async applyGamblingResult(userId, amount, activity) {
        if (amount > 0) {
            return await this.addTokens(userId, amount, `${activity} - Won`, 'gambling_win');
        } else if (amount < 0) {
            return await this.removeTokens(userId, Math.abs(amount), `${activity} - Lost`, 'gambling_loss');
        } else {
            return {
                success: true,
                message: 'No tokens won or lost'
            };
        }
    }
}

module.exports = TokenManager;