const { storage } = require('../server/storage');
const BlockchainHandler = require('../handlers/blockchainHandler');
const { validateTransactionAmount } = require('../utils/security');

class VexiumService {
    constructor() {
        this.blockchainHandler = new BlockchainHandler();
        this.transactionQueue = [];
        this.processingQueue = false;
    }

    async processTransaction(fromUserId, toUserId, amount, type, description = '') {
        try {
            // Validate transaction
            const fromUser = await storage.getUser(fromUserId);
            const toUser = toUserId ? await storage.getUser(toUserId) : null;
            
            if (!fromUser || (toUserId && !toUser)) {
                throw new Error('Invalid user(s) for transaction');
            }

            // Get wallets
            const fromWallet = await storage.getWallet(fromUserId);
            const toWallet = toUserId ? await storage.getWallet(toUserId) : null;

            if (!fromWallet || (toUserId && !toWallet)) {
                throw new Error('Wallet not found for user(s)');
            }

            // Validate amount
            const validation = validateTransactionAmount(amount, fromWallet.vexiumBalance);
            if (!validation.valid) {
                throw new Error(validation.error);
            }

            // Create transaction record
            const transaction = await storage.createTransaction({
                fromUserId,
                toUserId,
                amount: amount.toString(),
                transactionType: type,
                description,
                status: 'pending'
            });

            // Process on blockchain if wallets are linked
            let blockchainHash = null;
            if (fromWallet.isLinked && (!toWallet || toWallet.isLinked)) {
                const blockchainResult = await this.blockchainHandler.processVexiumTransaction(
                    fromWallet.phantomAddress,
                    toWallet?.phantomAddress || this.blockchainHandler.treasuryWallet,
                    amount,
                    description
                );

                if (blockchainResult.success) {
                    blockchainHash = blockchainResult.transactionHash;
                }
            }

            // Update balances
            const newFromBalance = parseFloat(fromWallet.vexiumBalance) - amount;
            await storage.updateWallet(fromUserId, {
                vexiumBalance: newFromBalance.toString(),
                lastTransactionHash: blockchainHash
            });

            if (toUserId && toWallet) {
                const newToBalance = parseFloat(toWallet.vexiumBalance) + amount;
                await storage.updateWallet(toUserId, {
                    vexiumBalance: newToBalance.toString(),
                    lastTransactionHash: blockchainHash
                });
            }

            // Update transaction record
            await storage.updateTransaction(transaction.id, {
                status: 'completed',
                blockchainHash
            });

            return {
                success: true,
                transaction,
                blockchainHash,
                newFromBalance,
                newToBalance: toWallet ? parseFloat(toWallet.vexiumBalance) + amount : null
            };

        } catch (error) {
            console.error('Error processing VXM transaction:', error);
            throw error;
        }
    }

    async mintVexium(userId, amount, reason = 'admin_mint') {
        try {
            const user = await storage.getUser(userId);
            if (!user) {
                throw new Error('User not found');
            }

            const wallet = await storage.getWallet(userId);
            if (!wallet) {
                throw new Error('Wallet not found');
            }

            // Update balance
            const newBalance = parseFloat(wallet.vexiumBalance) + amount;
            await storage.updateWallet(userId, {
                vexiumBalance: newBalance.toString()
            });

            // Create transaction record
            const transaction = await storage.createTransaction({
                fromUserId: null,
                toUserId: userId,
                amount: amount.toString(),
                transactionType: 'mint',
                description: `Minted VXM: ${reason}`,
                status: 'completed'
            });

            return {
                success: true,
                transaction,
                newBalance
            };

        } catch (error) {
            console.error('Error minting VXM:', error);
            throw error;
        }
    }

    async burnVexium(userId, amount, reason = 'admin_burn') {
        try {
            const user = await storage.getUser(userId);
            if (!user) {
                throw new Error('User not found');
            }

            const wallet = await storage.getWallet(userId);
            if (!wallet) {
                throw new Error('Wallet not found');
            }

            const currentBalance = parseFloat(wallet.vexiumBalance);
            if (currentBalance < amount) {
                throw new Error('Insufficient balance to burn');
            }

            // Update balance
            const newBalance = currentBalance - amount;
            await storage.updateWallet(userId, {
                vexiumBalance: newBalance.toString()
            });

            // Create transaction record
            const transaction = await storage.createTransaction({
                fromUserId: userId,
                toUserId: null,
                amount: amount.toString(),
                transactionType: 'burn',
                description: `Burned VXM: ${reason}`,
                status: 'completed'
            });

            return {
                success: true,
                transaction,
                newBalance
            };

        } catch (error) {
            console.error('Error burning VXM:', error);
            throw error;
        }
    }

    async getTransactionHistory(userId, limit = 50, offset = 0) {
        try {
            const transactions = await storage.getUserTransactions(userId, limit);
            
            const formattedTransactions = transactions.map(tx => ({
                id: tx.id,
                type: tx.transactionType,
                amount: parseFloat(tx.amount),
                description: tx.description,
                status: tx.status,
                blockchainHash: tx.blockchainHash,
                createdAt: tx.createdAt,
                isIncoming: tx.toUserId === userId,
                isOutgoing: tx.fromUserId === userId
            }));

            return {
                success: true,
                transactions: formattedTransactions,
                total: transactions.length
            };

        } catch (error) {
            console.error('Error getting transaction history:', error);
            throw error;
        }
    }

    async getVexiumStats() {
        try {
            // This would query the database for overall statistics
            const stats = {
                totalSupply: 0,
                circulatingSupply: 0,
                totalTransactions: 0,
                totalUsers: 0,
                avgTransactionAmount: 0,
                dailyVolume: 0
            };

            // These would be real database queries
            // For now, return mock stats
            return {
                success: true,
                stats: {
                    totalSupply: 10000000,
                    circulatingSupply: 2500000,
                    totalTransactions: 15420,
                    totalUsers: 1250,
                    avgTransactionAmount: 45.7,
                    dailyVolume: 125000
                }
            };

        } catch (error) {
            console.error('Error getting VXM stats:', error);
            throw error;
        }
    }

    async processRewards(userId, amount, type = 'daily_reward') {
        try {
            const result = await this.processTransaction(
                null,
                userId,
                amount,
                type,
                `Reward: ${type}`
            );

            return result;

        } catch (error) {
            console.error('Error processing rewards:', error);
            throw error;
        }
    }

    async processPenalty(userId, amount, type = 'penalty') {
        try {
            const result = await this.processTransaction(
                userId,
                null,
                amount,
                type,
                `Penalty: ${type}`
            );

            return result;

        } catch (error) {
            console.error('Error processing penalty:', error);
            throw error;
        }
    }

    async validateTransaction(transactionId) {
        try {
            const transaction = await storage.getTransaction(transactionId);
            if (!transaction) {
                throw new Error('Transaction not found');
            }

            if (transaction.blockchainHash) {
                const verification = await this.blockchainHandler.verifyTransaction(
                    transaction.blockchainHash
                );

                if (verification.success) {
                    const newStatus = verification.transaction.status === 'success' ? 'completed' : 'failed';
                    
                    if (transaction.status !== newStatus) {
                        await storage.updateTransaction(transactionId, {
                            status: newStatus
                        });
                    }
                }

                return {
                    success: true,
                    transaction,
                    blockchainVerification: verification
                };
            }

            return {
                success: true,
                transaction,
                blockchainVerification: null
            };

        } catch (error) {
            console.error('Error validating transaction:', error);
            throw error;
        }
    }

    async getWalletBalance(userId) {
        try {
            const wallet = await storage.getWallet(userId);
            if (!wallet) {
                throw new Error('Wallet not found');
            }

            const balance = parseFloat(wallet.vexiumBalance);
            
            // Sync with blockchain if wallet is linked
            if (wallet.isLinked && wallet.phantomAddress) {
                const syncResult = await this.blockchainHandler.syncWalletBalance(userId);
                if (syncResult.success) {
                    return {
                        success: true,
                        balance: syncResult.balance,
                        synced: true
                    };
                }
            }

            return {
                success: true,
                balance: balance,
                synced: false
            };

        } catch (error) {
            console.error('Error getting wallet balance:', error);
            throw error;
        }
    }

    async estimateTransactionFee(fromUserId, toUserId, amount) {
        try {
            const fromWallet = await storage.getWallet(fromUserId);
            const toWallet = toUserId ? await storage.getWallet(toUserId) : null;

            if (!fromWallet || (toUserId && !toWallet)) {
                throw new Error('Wallet not found');
            }

            // Calculate fees
            let fee = 0;
            
            // Base fee for internal transactions
            if (!fromWallet.isLinked || (toWallet && !toWallet.isLinked)) {
                fee = amount * 0.001; // 0.1% internal fee
            } else {
                // Blockchain transaction fee
                const feeEstimate = await this.blockchainHandler.estimateTransactionFee(
                    fromWallet.phantomAddress,
                    toWallet?.phantomAddress || this.blockchainHandler.treasuryWallet,
                    amount
                );

                if (feeEstimate.success) {
                    fee = feeEstimate.totalFee;
                }
            }

            return {
                success: true,
                fee: fee,
                total: amount + fee
            };

        } catch (error) {
            console.error('Error estimating transaction fee:', error);
            throw error;
        }
    }

    // Queue management for high-volume transactions
    async queueTransaction(transactionData) {
        this.transactionQueue.push({
            ...transactionData,
            queuedAt: Date.now()
        });

        if (!this.processingQueue) {
            this.processTransactionQueue();
        }
    }

    async processTransactionQueue() {
        if (this.processingQueue) {
            return;
        }

        this.processingQueue = true;

        while (this.transactionQueue.length > 0) {
            const transaction = this.transactionQueue.shift();
            
            try {
                await this.processTransaction(
                    transaction.fromUserId,
                    transaction.toUserId,
                    transaction.amount,
                    transaction.type,
                    transaction.description
                );
            } catch (error) {
                console.error('Error processing queued transaction:', error);
                // Handle failed transaction
            }

            // Add small delay to prevent overwhelming the system
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        this.processingQueue = false;
    }

    // Periodic cleanup and maintenance
    async performMaintenance() {
        try {
            // Clean up old pending transactions
            console.log('Performing VXM service maintenance...');
            
            // Monitor blockchain transactions
            await this.blockchainHandler.monitorPendingTransactions();

            // Other maintenance tasks...
            
            console.log('VXM service maintenance completed');

        } catch (error) {
            console.error('Error during VXM service maintenance:', error);
        }
    }

    // Start maintenance interval
    startMaintenanceInterval() {
        setInterval(() => {
            this.performMaintenance();
        }, 300000); // Every 5 minutes
    }
}

module.exports = VexiumService;
