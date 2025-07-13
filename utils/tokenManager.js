const { storage } = require('../server/storage');

class TokenManager {
    constructor(client) {
        this.client = client;
        this.priceService = client.priceService;
        this.BURN_RATE = 0.02; // 2% burn rate
        this.TAX_RATE = 0.03; // 3% tax to treasury
        
        // Fixed USD amounts for economy commands
        this.USD_REWARDS = {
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
    }

    /**
     * Convert USD amount to token amount using current price
     * @param {number} usdAmount - USD amount to convert
     * @returns {number} - Token amount
     */
    usdToTokens(usdAmount) {
        if (!this.priceService) {
            console.warn('Price service not available, using fallback rate');
            return Math.floor(usdAmount * 1000); // Fallback: $0.001 per token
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
     * Add tokens to user's account with USD-based rewards
     * @param {string} userId - User ID
     * @param {number} amount - Token amount to add (will be converted from USD if usdAmount provided)
     * @param {string} reason - Reason for transaction
     * @param {string} type - Transaction type (reward, transfer, etc.)
     * @param {number} usdAmount - USD amount to convert to tokens (optional)
     * @returns {Object} - Success status and transaction details
     */
    async addTokens(userId, amount, reason, type = 'reward', usdAmount = null) {
        try {
            // Convert USD to tokens if USD amount is provided
            if (usdAmount) {
                amount = this.usdToTokens(usdAmount);
            }

            // Get user and wallet
            const user = await storage.getUserByDiscordId(userId);
            if (!user) {
                throw new Error('User not found');
            }

            const wallet = await storage.getWallet(user.id);
            if (!wallet || !wallet.isLinked || !wallet.phantomAddress) {
                throw new Error('User must have a linked wallet to receive tokens');
            }

            // Calculate taxes and burns
            const burnAmount = Math.floor(amount * this.BURN_RATE);
            const taxAmount = Math.floor(amount * this.TAX_RATE);
            const netAmount = amount - burnAmount - taxAmount;

            // Get vexium service from client
            const vexiumService = this.client.vexiumService;
            if (!vexiumService) {
                throw new Error('VexiumService not initialized');
            }

            // Check if in test mode
            const isTestMode = process.env.TEST_MODE === 'true';
            
            let distribution;
            if (isTestMode) {
                // Simulate distribution in test mode
                distribution = {
                    success: true,
                    txHash: 'test_' + Date.now(),
                    message: `Test mode: ${netAmount} Vexium tokens simulated`,
                    explorerUrl: null
                };
                console.log(`🧪 Test mode: Simulating ${netAmount} Vexium distribution to ${wallet.phantomAddress}`);
            } else {
                // Distribute real tokens to user's wallet (net amount)
                distribution = await vexiumService.distributeTokens(wallet.phantomAddress, netAmount);
                
                if (!distribution.success) {
                    throw new Error(`Token distribution failed: ${distribution.error}`);
                }
            }

            // Process burn (remove tokens from supply)
            let burnTxHash = null;
            if (burnAmount > 0) {
                if (isTestMode) {
                    burnTxHash = 'test_burn_' + Date.now();
                    console.log(`🧪 Test mode: Simulating ${burnAmount} Vexium burn`);
                } else {
                    const burnResult = await vexiumService.burnTokens(burnAmount);
                    if (burnResult.success) {
                        burnTxHash = burnResult.txHash;
                    }
                }
            }

            // Process tax (send to treasury)
            let taxTxHash = null;
            if (taxAmount > 0) {
                if (isTestMode) {
                    taxTxHash = 'test_tax_' + Date.now();
                    console.log(`🧪 Test mode: Simulating ${taxAmount} Vexium tax to treasury`);
                } else {
                    const taxResult = await vexiumService.sendToTreasury(taxAmount);
                    if (taxResult.success) {
                        taxTxHash = taxResult.txHash;
                    }
                }
            }

            // Update database balance
            const newBalance = parseFloat(wallet.balance || '0') + netAmount;
            await storage.updateWallet(user.id, {
                balance: newBalance.toString()
            });

            // Create transaction record with USD info
            const priceInfo = this.getPriceInfo();
            const usdValue = usdAmount || this.tokensToUsd(netAmount);
            
            await storage.createTransaction({
                toUserId: user.id,
                amount: netAmount.toString(),
                type: type,
                status: 'completed',
                description: `${reason} (${amount} Vexium ≈ $${usdValue.toFixed(4)} - ${burnAmount} burned - ${taxAmount} tax)`,
                reference: distribution.txHash || `${type}_${user.id}_${Date.now()}`,
                createdAt: new Date(),
                updatedAt: new Date()
            });

            // Create burn record
            if (burnAmount > 0) {
                await storage.createTransaction({
                    amount: burnAmount.toString(),
                    type: 'burn',
                    status: 'completed',
                    description: `Token burn (2% of ${amount} Vexium)`,
                    reference: burnTxHash || `burn_${Date.now()}`,
                    createdAt: new Date(),
                    updatedAt: new Date()
                });
            }

            // Create tax record
            if (taxAmount > 0) {
                await storage.createTransaction({
                    amount: taxAmount.toString(),
                    type: 'tax',
                    status: 'completed',
                    description: `Treasury tax (3% of ${amount} Vexium)`,
                    reference: taxTxHash || `tax_${Date.now()}`,
                    createdAt: new Date(),
                    updatedAt: new Date()
                });
            }

            return {
                success: true,
                newBalance,
                originalAmount: amount,
                netAmount,
                burnAmount,
                taxAmount,
                usdValue: usdAmount || this.tokensToUsd(netAmount),
                priceInfo,
                txHash: distribution.txHash,
                burnTxHash,
                taxTxHash,
                message: `Successfully added ${netAmount} Vexium tokens ≈ $${(usdAmount || this.tokensToUsd(netAmount)).toFixed(4)} (${burnAmount} burned, ${taxAmount} tax)`,
                explorerUrl: distribution.explorerUrl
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
     * Remove tokens from user's account (for purchases, losses, etc.)
     * @param {string} userId - User ID
     * @param {number} amount - Amount to remove
     * @param {string} reason - Reason for transaction
     * @param {string} type - Transaction type (purchase, loss, etc.)
     * @returns {Object} - Success status and transaction details
     */
    async removeTokens(userId, amount, reason, type = 'purchase') {
        try {
            // Get user and wallet
            const user = await storage.getUserByDiscordId(userId);
            if (!user) {
                throw new Error('User not found');
            }

            const wallet = await storage.getWallet(user.id);
            if (!wallet) {
                throw new Error('User wallet not found');
            }

            const currentBalance = parseFloat(wallet.balance || '0');
            
            // Check if user has sufficient balance
            if (currentBalance < amount) {
                throw new Error(`Insufficient balance. You have ${currentBalance.toFixed(2)} Vexium, need ${amount} Vexium`);
            }

            // Calculate taxes and burns on the transaction
            const burnAmount = Math.floor(amount * this.BURN_RATE);
            const taxAmount = Math.floor(amount * this.TAX_RATE);
            const totalDeduction = amount + burnAmount + taxAmount;

            // Check if user has sufficient balance for total deduction
            if (currentBalance < totalDeduction) {
                throw new Error(`Insufficient balance including fees. You have ${currentBalance.toFixed(2)} Vexium, need ${totalDeduction} Vexium (${amount} + ${burnAmount} burn + ${taxAmount} tax)`);
            }

            // Get vexium service from client
            const vexiumService = this.client.vexiumService;
            if (!vexiumService) {
                throw new Error('VexiumService not initialized');
            }

            // Process burn (remove tokens from supply)
            let burnTxHash = null;
            if (burnAmount > 0) {
                const burnResult = await vexiumService.burnTokens(burnAmount);
                if (burnResult.success) {
                    burnTxHash = burnResult.txHash;
                }
            }

            // Process tax (accounting for treasury)
            let taxTxHash = null;
            if (taxAmount > 0) {
                const taxResult = await vexiumService.sendToTreasury(taxAmount);
                if (taxResult.success) {
                    taxTxHash = taxResult.txHash;
                }
            }

            // Update database balance (deduct total amount including fees)
            const newBalance = currentBalance - totalDeduction;
            await storage.updateWallet(user.id, {
                balance: newBalance.toString()
            });

            // Create transaction record
            await storage.createTransaction({
                fromUserId: user.id,
                amount: amount.toString(),
                type: type,
                status: 'completed',
                description: `${reason} (${amount} Vexium + ${burnAmount} burned + ${taxAmount} tax)`,
                reference: `${type}_${user.id}_${Date.now()}`
            });

            // Create burn record
            if (burnAmount > 0) {
                await storage.createTransaction({
                    fromUserId: user.id,
                    amount: burnAmount.toString(),
                    type: 'burn',
                    status: 'completed',
                    description: `Token burn on transaction (2% of ${amount} Vexium)`,
                    reference: burnTxHash || `burn_${Date.now()}`
                });
            }

            // Create tax record
            if (taxAmount > 0) {
                await storage.createTransaction({
                    fromUserId: user.id,
                    amount: taxAmount.toString(),
                    type: 'tax',
                    status: 'completed',
                    description: `Treasury tax on transaction (3% of ${amount} Vexium)`,
                    reference: taxTxHash || `tax_${Date.now()}`
                });
            }

            return {
                success: true,
                newBalance,
                originalAmount: amount,
                burnAmount,
                taxAmount,
                totalDeduction,
                burnTxHash,
                taxTxHash,
                message: `Successfully removed ${amount} Vexium tokens (${burnAmount} burned, ${taxAmount} tax)`
            };

        } catch (error) {
            console.error('Error removing tokens:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Transfer tokens between users
     * @param {string} fromUserId - Sender user ID
     * @param {string} toUserId - Recipient user ID
     * @param {number} amount - Amount to transfer
     * @param {string} reason - Reason for transaction
     * @returns {Object} - Success status and transaction details
     */
    async transferTokens(fromUserId, toUserId, amount, reason) {
        try {
            // Remove tokens from sender
            const removal = await this.removeTokens(fromUserId, amount, reason, 'transfer_out');
            if (!removal.success) {
                return removal;
            }

            // Add tokens to recipient
            const addition = await this.addTokens(toUserId, amount, reason, 'transfer_in');
            if (!addition.success) {
                // Rollback - add tokens back to sender
                await this.addTokens(fromUserId, amount, 'Transfer rollback', 'rollback');
                return addition;
            }

            return {
                success: true,
                senderBalance: removal.newBalance,
                recipientBalance: addition.newBalance,
                txHash: addition.txHash,
                message: `Successfully transferred ${amount} Vexium tokens`,
                explorerUrl: addition.explorerUrl
            };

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
            const user = await storage.getUserByDiscordId(userId);
            if (!user) {
                throw new Error('User not found');
            }

            const wallet = await storage.getWallet(user.id);
            if (!wallet) {
                return {
                    success: true,
                    balance: 0,
                    isLinked: false,
                    phantomAddress: null
                };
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