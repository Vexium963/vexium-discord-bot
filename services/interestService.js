const { storage } = require('../server/storage');

class InterestService {
    constructor(client) {
        this.client = client;
        this.INTEREST_RATE = 0.05; // 5% interest rate
        this.INTEREST_PERIOD = 6 * 30 * 24 * 60 * 60 * 1000; // 6 months in milliseconds
        console.log('InterestService initialized with 5% interest rate every 6 months');
    }

    /**
     * Check and apply interest to all eligible bank accounts
     */
    async processInterestPayments() {
        try {
            console.log('🏦 Processing interest payments...');
            
            // Get all bank accounts
            const accounts = await this.getAllBankAccounts();
            let processedCount = 0;
            
            for (const account of accounts) {
                const applied = await this.applyInterestIfEligible(account);
                if (applied) {
                    processedCount++;
                }
            }
            
            console.log(`✅ Interest processed for ${processedCount} accounts`);
            return processedCount;
            
        } catch (error) {
            console.error('Error processing interest payments:', error);
            return 0;
        }
    }

    /**
     * Apply interest to a specific bank account if eligible
     */
    async applyInterestIfEligible(account) {
        try {
            const now = new Date();
            const lastInterestDate = account.lastInterestDate ? new Date(account.lastInterestDate) : new Date(account.createdAt);
            
            // Check if 6 months have passed since last interest payment
            const timeDiff = now.getTime() - lastInterestDate.getTime();
            if (timeDiff < this.INTEREST_PERIOD) {
                return false; // Not eligible yet
            }
            
            const currentBalance = parseFloat(account.balance);
            if (currentBalance <= 0) {
                return false; // No balance to apply interest to
            }
            
            // Calculate interest amount
            const interestAmount = currentBalance * this.INTEREST_RATE;
            const newBalance = currentBalance + interestAmount;
            
            // Update bank account
            await storage.updateBankingAccount(account.userId, {
                balance: newBalance.toString(),
                lastInterestDate: now.toISOString()
            });
            
            // Create transaction record
            await storage.createTransaction({
                toUserId: account.userId,
                amount: interestAmount.toString(),
                type: 'interest',
                status: 'completed',
                description: `Bank interest payment (5% on ${currentBalance} Vexium)`,
                reference: `interest_${account.userId}_${Date.now()}`,
                createdAt: now,
                updatedAt: now
            });
            
            console.log(`💰 Applied ${interestAmount.toFixed(2)} Vexium interest to account ${account.accountNumber}`);
            return true;
            
        } catch (error) {
            console.error('Error applying interest to account:', error);
            return false;
        }
    }

    /**
     * Get all bank accounts from storage
     */
    async getAllBankAccounts() {
        try {
            // This would need to be implemented in storage.js
            // For now, we'll use a workaround to get all users and their banking accounts
            const users = await this.getAllUsers();
            const accounts = [];
            
            for (const user of users) {
                const bankAccount = await storage.getBankingAccount(user.id);
                if (bankAccount) {
                    accounts.push(bankAccount);
                }
            }
            
            return accounts;
            
        } catch (error) {
            console.error('Error getting bank accounts:', error);
            return [];
        }
    }

    /**
     * Get all users (helper function)
     */
    async getAllUsers() {
        try {
            // This is a simplified approach - in production you'd want pagination
            const { db } = require('../server/db');
            const { users } = require('../shared/schema');
            
            const allUsers = await db.select().from(users);
            return allUsers;
            
        } catch (error) {
            console.error('Error getting all users:', error);
            return [];
        }
    }

    /**
     * Check when next interest payment is due for a specific account
     */
    async getNextInterestDate(userId) {
        try {
            const account = await storage.getBankingAccount(userId);
            if (!account) {
                return null;
            }
            
            const lastInterestDate = account.lastInterestDate ? new Date(account.lastInterestDate) : new Date(account.createdAt);
            const nextInterestDate = new Date(lastInterestDate.getTime() + this.INTEREST_PERIOD);
            
            return nextInterestDate;
            
        } catch (error) {
            console.error('Error calculating next interest date:', error);
            return null;
        }
    }

    /**
     * Calculate potential interest for a specific account
     */
    async calculatePotentialInterest(userId) {
        try {
            const account = await storage.getBankingAccount(userId);
            if (!account) {
                return 0;
            }
            
            const currentBalance = parseFloat(account.balance);
            return currentBalance * this.INTEREST_RATE;
            
        } catch (error) {
            console.error('Error calculating potential interest:', error);
            return 0;
        }
    }

    /**
     * Start automatic interest processing (runs every hour)
     */
    startInterestProcessing() {
        // Check every hour for accounts eligible for interest
        setInterval(async () => {
            await this.processInterestPayments();
        }, 60 * 60 * 1000); // 1 hour
        
        console.log('🏦 Automatic interest processing started (checks every hour)');
    }
}

module.exports = InterestService;