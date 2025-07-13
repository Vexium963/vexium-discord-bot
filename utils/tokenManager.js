const { storage } = require('../server/storage');

class TokenManager {
    constructor(client) {
        this.client = client;
        this.vexiumService = client.vexiumService;
        this.BURN_RATE = 0.02; // 2% burn rate
        this.TAX_RATE = 0.03; // 3% tax to treasury
    }

    /**
     * Add tokens to user's account (for earnings, rewards, etc.)
     * @param {string} userId - User ID
     * @param {number} amount - Amount to add
     * @param {string} reason - Reason for transaction
     * @param {string} type - Transaction type (reward, transfer, etc.)
     * @returns {Object} - Success status and transaction details
     */
    async addTokens(userId, amount, reason, type = 'reward') {
        try {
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

            // Distribute real tokens to user's wallet (net amount)
            const distribution = await this.vexiumService.distributeTokens(wallet.phantomAddress, netAmount);
            
            if (!distribution.success) {
                throw new Error(`Token distribution failed: ${distribution.error}`);
            }

            // Process burn (remove tokens from supply)
            let burnTxHash = null;
            if (burnAmount > 0) {
                const burnResult = await this.vexiumService.burnTokens(burnAmount);
                if (burnResult.success) {
                    burnTxHash = burnResult.txHash;
                }
            }

            // Process tax (send to treasury)
            let taxTxHash = null;
            if (taxAmount > 0) {
                const taxResult = await this.vexiumService.sendToTreasury(taxAmount);
                if (taxResult.success) {
                    taxTxHash = taxResult.txHash;
                }
            }

            // Update database balance
            const newBalance = parseFloat(wallet.balance || '0') + netAmount;
            await storage.updateWallet(user.id, {
                balance: newBalance.toString()
            });

            // Create transaction record
            await storage.createTransaction({
                toUserId: user.id,
                amount: netAmount.toString(),
                type: type,
                status: 'completed',
                description: `${reason} (${amount} VXM - ${burnAmount} burned - ${taxAmount} tax)`,
                reference: distribution.txHash || `${type}_${user.id}_${Date.now()}`
            });

            // Create burn record
            if (burnAmount > 0) {
                await storage.createTransaction({
                    amount: burnAmount.toString(),
                    type: 'burn',
                    status: 'completed',
                    description: `Token burn (2% of ${amount} VXM)`,
                    reference: burnTxHash || `burn_${Date.now()}`
                });
            }

            // Create tax record
            if (taxAmount > 0) {
                await storage.createTransaction({
                    amount: taxAmount.toString(),
                    type: 'tax',
                    status: 'completed',
                    description: `Treasury tax (3% of ${amount} VXM)`,
                    reference: taxTxHash || `tax_${Date.now()}`
                });
            }

            return {
                success: true,
                newBalance,
                originalAmount: amount,
                netAmount,
                burnAmount,
                taxAmount,
                txHash: distribution.txHash,
                burnTxHash,
                taxTxHash,
                message: `Successfully added ${netAmount} VXM tokens (${burnAmount} burned, ${taxAmount} tax)`,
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
                throw new Error(`Insufficient balance. You have ${currentBalance.toFixed(2)} VXM, need ${amount} VXM`);
            }

            // Calculate taxes and burns on the transaction
            const burnAmount = Math.floor(amount * this.BURN_RATE);
            const taxAmount = Math.floor(amount * this.TAX_RATE);
            const totalDeduction = amount + burnAmount + taxAmount;

            // Check if user has sufficient balance for total deduction
            if (currentBalance < totalDeduction) {
                throw new Error(`Insufficient balance including fees. You have ${currentBalance.toFixed(2)} VXM, need ${totalDeduction} VXM (${amount} + ${burnAmount} burn + ${taxAmount} tax)`);
            }

            // Process burn (remove tokens from supply)
            let burnTxHash = null;
            if (burnAmount > 0) {
                const burnResult = await this.vexiumService.burnTokens(burnAmount);
                if (burnResult.success) {
                    burnTxHash = burnResult.txHash;
                }
            }

            // Process tax (accounting for treasury)
            let taxTxHash = null;
            if (taxAmount > 0) {
                const taxResult = await this.vexiumService.sendToTreasury(taxAmount);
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
                description: `${reason} (${amount} VXM + ${burnAmount} burned + ${taxAmount} tax)`,
                reference: `${type}_${user.id}_${Date.now()}`
            });

            // Create burn record
            if (burnAmount > 0) {
                await storage.createTransaction({
                    fromUserId: user.id,
                    amount: burnAmount.toString(),
                    type: 'burn',
                    status: 'completed',
                    description: `Token burn on transaction (2% of ${amount} VXM)`,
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
                    description: `Treasury tax on transaction (3% of ${amount} VXM)`,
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
                message: `Successfully removed ${amount} VXM tokens (${burnAmount} burned, ${taxAmount} tax)`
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
                message: `Successfully transferred ${amount} VXM tokens`,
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