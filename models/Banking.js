const { storage } = require('../server/storage');
const { calculateInterest, calculateMonthlyPayment } = require('../utils/calculations');

class Banking {
    constructor(data) {
        this.id = data.id;
        this.userId = data.userId;
        this.accountNumber = data.accountNumber;
        this.balance = data.balance;
        this.interestRate = data.interestRate;
        this.creditScore = data.creditScore;
        this.lastInterestCalculation = data.lastInterestCalculation;
        this.isActive = data.isActive;
        this.createdAt = data.createdAt;
        this.updatedAt = data.updatedAt;
    }

    static async findByUserId(userId) {
        try {
            const bankingData = await storage.getBankingAccount(userId);
            return bankingData ? new Banking(bankingData) : null;
        } catch (error) {
            console.error('Error finding banking account by user ID:', error);
            return null;
        }
    }

    static async findByAccountNumber(accountNumber) {
        try {
            // This would need a custom method in storage
            // For now, we'll return null
            return null;
        } catch (error) {
            console.error('Error finding banking account by account number:', error);
            return null;
        }
    }

    static async create(bankingData) {
        try {
            const createdAccount = await storage.createBankingAccount(bankingData);
            return new Banking(createdAccount);
        } catch (error) {
            console.error('Error creating banking account:', error);
            throw error;
        }
    }

    async update(updates) {
        try {
            const updatedAccount = await storage.updateBankingAccount(this.userId, updates);
            if (updatedAccount) {
                // Update current instance
                Object.assign(this, updatedAccount);
                return this;
            }
            return null;
        } catch (error) {
            console.error('Error updating banking account:', error);
            throw error;
        }
    }

    async getUser() {
        try {
            return await storage.getUser(this.userId);
        } catch (error) {
            console.error('Error getting banking account user:', error);
            return null;
        }
    }

    async getLoans() {
        try {
            return await storage.getUserLoans(this.userId);
        } catch (error) {
            console.error('Error getting user loans:', error);
            return [];
        }
    }

    async getInvestments() {
        try {
            return await storage.getUserInvestments(this.userId);
        } catch (error) {
            console.error('Error getting user investments:', error);
            return [];
        }
    }

    getBalance() {
        return parseFloat(this.balance);
    }

    getInterestRate() {
        return parseFloat(this.interestRate);
    }

    getCreditScore() {
        return this.creditScore;
    }

    isAccountActive() {
        return this.isActive;
    }

    async deposit(amount) {
        try {
            if (amount <= 0) {
                throw new Error('Deposit amount must be positive');
            }

            const newBalance = this.getBalance() + amount;
            await this.update({ balance: newBalance.toString() });

            return {
                success: true,
                previousBalance: this.getBalance(),
                newBalance,
                depositAmount: amount
            };
        } catch (error) {
            console.error('Error processing deposit:', error);
            throw error;
        }
    }

    async withdraw(amount) {
        try {
            if (amount <= 0) {
                throw new Error('Withdrawal amount must be positive');
            }

            const currentBalance = this.getBalance();
            if (currentBalance < amount) {
                throw new Error('Insufficient funds');
            }

            const newBalance = currentBalance - amount;
            await this.update({ balance: newBalance.toString() });

            return {
                success: true,
                previousBalance: currentBalance,
                newBalance,
                withdrawalAmount: amount
            };
        } catch (error) {
            console.error('Error processing withdrawal:', error);
            throw error;
        }
    }

    async calculateInterest() {
        try {
            const currentBalance = this.getBalance();
            if (currentBalance <= 0) {
                return { success: false, reason: 'No balance to calculate interest' };
            }

            const lastCalculation = new Date(this.lastInterestCalculation);
            const now = new Date();
            const timeDiff = now.getTime() - lastCalculation.getTime();
            const daysPassed = timeDiff / (24 * 60 * 60 * 1000);

            if (daysPassed < 1) {
                return { success: false, reason: 'Interest already calculated today' };
            }

            // Calculate daily interest
            const annualRate = this.getInterestRate();
            const dailyRate = annualRate / 365;
            const interestEarned = currentBalance * dailyRate * Math.floor(daysPassed);

            if (interestEarned > 0) {
                const newBalance = currentBalance + interestEarned;
                
                await this.update({
                    balance: newBalance.toString(),
                    lastInterestCalculation: now
                });

                return {
                    success: true,
                    interestEarned,
                    newBalance,
                    daysPassed: Math.floor(daysPassed)
                };
            }

            return { success: false, reason: 'No interest earned' };
        } catch (error) {
            console.error('Error calculating interest:', error);
            throw error;
        }
    }

    async updateCreditScore(newScore) {
        try {
            const clampedScore = Math.max(300, Math.min(850, newScore));
            await this.update({ creditScore: clampedScore });
            return clampedScore;
        } catch (error) {
            console.error('Error updating credit score:', error);
            throw error;
        }
    }

    async adjustCreditScore(adjustment) {
        try {
            const newScore = this.getCreditScore() + adjustment;
            return await this.updateCreditScore(newScore);
        } catch (error) {
            console.error('Error adjusting credit score:', error);
            throw error;
        }
    }

    getCreditRating() {
        const score = this.getCreditScore();
        
        if (score >= 800) return 'Excellent';
        if (score >= 740) return 'Very Good';
        if (score >= 670) return 'Good';
        if (score >= 580) return 'Fair';
        if (score >= 300) return 'Poor';
        return 'Unknown';
    }

    getCreditRatingColor() {
        const rating = this.getCreditRating();
        
        switch (rating) {
            case 'Excellent': return 0x00ff00;
            case 'Very Good': return 0x7fff00;
            case 'Good': return 0xffff00;
            case 'Fair': return 0xff9900;
            case 'Poor': return 0xff0000;
            default: return 0x808080;
        }
    }

    getMaxLoanAmount() {
        const creditScore = this.getCreditScore();
        const balance = this.getBalance();
        
        // Base loan amount calculation
        const baseAmount = 1000;
        const scoreMultiplier = creditScore / 300;
        const balanceMultiplier = Math.max(1, balance / 100);
        
        return Math.floor(baseAmount * scoreMultiplier * balanceMultiplier);
    }

    getEstimatedInterestRate() {
        const creditScore = this.getCreditScore();
        
        if (creditScore >= 750) return 0.08;
        if (creditScore >= 700) return 0.10;
        if (creditScore >= 650) return 0.12;
        if (creditScore >= 600) return 0.15;
        return 0.20;
    }

    async getLoanEligibility(amount) {
        try {
            const maxLoanAmount = this.getMaxLoanAmount();
            const creditScore = this.getCreditScore();
            const loans = await this.getLoans();
            const activeLoans = loans.filter(loan => loan.status === 'approved');

            if (creditScore < 500) {
                return {
                    eligible: false,
                    reason: 'Credit score too low (minimum 500)',
                    creditScore
                };
            }

            if (activeLoans.length >= 3) {
                return {
                    eligible: false,
                    reason: 'Too many active loans (maximum 3)',
                    activeLoans: activeLoans.length
                };
            }

            if (amount > maxLoanAmount) {
                return {
                    eligible: false,
                    reason: `Amount exceeds maximum (${maxLoanAmount} VXM)`,
                    maxLoanAmount
                };
            }

            return {
                eligible: true,
                maxLoanAmount,
                estimatedRate: this.getEstimatedInterestRate(),
                creditScore,
                activeLoans: activeLoans.length
            };
        } catch (error) {
            console.error('Error checking loan eligibility:', error);
            throw error;
        }
    }

    async getAccountSummary() {
        try {
            const loans = await this.getLoans();
            const investments = await this.getInvestments();
            
            return {
                accountNumber: this.accountNumber,
                balance: this.getBalance(),
                interestRate: this.getInterestRate(),
                creditScore: this.getCreditScore(),
                creditRating: this.getCreditRating(),
                isActive: this.isAccountActive(),
                maxLoanAmount: this.getMaxLoanAmount(),
                estimatedInterestRate: this.getEstimatedInterestRate(),
                totalLoans: loans.length,
                activeLoans: loans.filter(l => l.status === 'approved').length,
                totalInvestments: investments.length,
                activeInvestments: investments.filter(i => i.status === 'active').length,
                accountAge: Math.floor((Date.now() - new Date(this.createdAt).getTime()) / (24 * 60 * 60 * 1000)),
                lastInterestCalculation: this.lastInterestCalculation
            };
        } catch (error) {
            console.error('Error getting account summary:', error);
            throw error;
        }
    }

    async deactivateAccount() {
        try {
            await this.update({ isActive: false });
            return true;
        } catch (error) {
            console.error('Error deactivating account:', error);
            throw error;
        }
    }

    async reactivateAccount() {
        try {
            await this.update({ isActive: true });
            return true;
        } catch (error) {
            console.error('Error reactivating account:', error);
            throw error;
        }
    }

    generateAccountEmbed() {
        const embed = {
            title: '🏦 Banking Account',
            fields: [
                { name: 'Account Number', value: this.accountNumber, inline: true },
                { name: 'Balance', value: `${this.getBalance()} VXM`, inline: true },
                { name: 'Interest Rate', value: `${(this.getInterestRate() * 100).toFixed(2)}%`, inline: true },
                { name: 'Credit Score', value: `${this.getCreditScore()}`, inline: true },
                { name: 'Credit Rating', value: this.getCreditRating(), inline: true },
                { name: 'Status', value: this.isAccountActive() ? '✅ Active' : '❌ Inactive', inline: true }
            ],
            color: this.getCreditRatingColor(),
            timestamp: new Date().toISOString()
        };

        embed.footer = {
            text: `Account created: ${new Date(this.createdAt).toLocaleDateString()}`
        };

        return embed;
    }

    toJSON() {
        return {
            id: this.id,
            userId: this.userId,
            accountNumber: this.accountNumber,
            balance: this.balance,
            interestRate: this.interestRate,
            creditScore: this.creditScore,
            lastInterestCalculation: this.lastInterestCalculation,
            isActive: this.isActive,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt
        };
    }

    toString() {
        return `Banking(${this.id}, ${this.accountNumber}, ${this.getBalance()} VXM, Score: ${this.getCreditScore()})`;
    }
}

module.exports = Banking;
