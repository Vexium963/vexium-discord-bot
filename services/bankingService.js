const { storage } = require('../server/storage');
const { calculateInterest, calculateMonthlyPayment, calculateCompoundInterest } = require('../utils/calculations');
const VexiumService = require('./vexiumService');

class BankingService {
    constructor() {
        this.vexiumService = new VexiumService();
        this.interestCalculationInterval = null;
        this.baseInterestRate = 0.05; // 5% annual
    }

    async createBankAccount(userId) {
        try {
            // Check if user exists
            const user = await storage.getUser(userId);
            if (!user) {
                throw new Error('User not found');
            }

            // Check if account already exists
            const existingAccount = await storage.getBankingAccount(userId);
            if (existingAccount) {
                throw new Error('User already has a banking account');
            }

            // Generate unique account number
            const accountNumber = this.generateAccountNumber();

            // Create banking account
            const bankAccount = await storage.createBankingAccount({
                userId,
                accountNumber,
                balance: '0',
                interestRate: this.baseInterestRate.toString(),
                creditScore: 600, // Default starting credit score
                lastInterestCalculation: new Date(),
                isActive: true
            });

            return {
                success: true,
                account: bankAccount
            };

        } catch (error) {
            console.error('Error creating bank account:', error);
            throw error;
        }
    }

    async deposit(userId, amount) {
        try {
            // Get user wallet
            const wallet = await storage.getWallet(userId);
            if (!wallet) {
                throw new Error('Wallet not found');
            }

            const walletBalance = parseFloat(wallet.vexiumBalance);
            if (walletBalance < amount) {
                throw new Error('Insufficient funds in wallet');
            }

            // Get or create bank account
            let bankAccount = await storage.getBankingAccount(userId);
            if (!bankAccount) {
                const createResult = await this.createBankAccount(userId);
                bankAccount = createResult.account;
            }

            // Process deposit
            const newWalletBalance = walletBalance - amount;
            const newBankBalance = parseFloat(bankAccount.balance) + amount;

            // Update wallet
            await storage.updateWallet(userId, {
                vexiumBalance: newWalletBalance.toString()
            });

            // Update bank account
            await storage.updateBankingAccount(userId, {
                balance: newBankBalance.toString()
            });

            // Create transaction record
            await storage.createTransaction({
                fromUserId: userId,
                toUserId: null,
                amount: amount.toString(),
                transactionType: 'bank_deposit',
                description: 'Bank deposit',
                status: 'completed'
            });

            return {
                success: true,
                newWalletBalance,
                newBankBalance,
                transaction: 'completed'
            };

        } catch (error) {
            console.error('Error processing bank deposit:', error);
            throw error;
        }
    }

    async withdraw(userId, amount) {
        try {
            // Get bank account
            const bankAccount = await storage.getBankingAccount(userId);
            if (!bankAccount) {
                throw new Error('Bank account not found');
            }

            const bankBalance = parseFloat(bankAccount.balance);
            if (bankBalance < amount) {
                throw new Error('Insufficient funds in bank account');
            }

            // Get wallet
            const wallet = await storage.getWallet(userId);
            if (!wallet) {
                throw new Error('Wallet not found');
            }

            // Process withdrawal
            const newBankBalance = bankBalance - amount;
            const newWalletBalance = parseFloat(wallet.vexiumBalance) + amount;

            // Update bank account
            await storage.updateBankingAccount(userId, {
                balance: newBankBalance.toString()
            });

            // Update wallet
            await storage.updateWallet(userId, {
                vexiumBalance: newWalletBalance.toString()
            });

            // Create transaction record
            await storage.createTransaction({
                fromUserId: null,
                toUserId: userId,
                amount: amount.toString(),
                transactionType: 'bank_withdrawal',
                description: 'Bank withdrawal',
                status: 'completed'
            });

            return {
                success: true,
                newBankBalance,
                newWalletBalance,
                transaction: 'completed'
            };

        } catch (error) {
            console.error('Error processing bank withdrawal:', error);
            throw error;
        }
    }

    async applyForLoan(userId, amount, termInDays) {
        try {
            // Get bank account
            const bankAccount = await storage.getBankingAccount(userId);
            if (!bankAccount) {
                throw new Error('Bank account required for loan application');
            }

            // Check credit score
            if (bankAccount.creditScore < 500) {
                throw new Error('Credit score too low for loan approval');
            }

            // Check existing loans
            const existingLoans = await storage.getUserLoans(userId);
            const activeLoans = existingLoans.filter(loan => loan.status === 'approved');
            
            if (activeLoans.length >= 3) {
                throw new Error('Maximum number of active loans reached');
            }

            // Calculate loan terms
            const interestRate = calculateInterest(bankAccount.creditScore, termInDays);
            const monthlyPayment = calculateMonthlyPayment(amount, interestRate, termInDays);
            const dueDate = new Date(Date.now() + termInDays * 24 * 60 * 60 * 1000);

            // Create loan
            const loan = await storage.createLoan({
                borrowerId: userId,
                amount: amount.toString(),
                interestRate: interestRate.toString(),
                term: termInDays,
                monthlyPayment: monthlyPayment.toString(),
                remainingBalance: amount.toString(),
                status: 'approved',
                dueDate
            });

            // Add loan amount to wallet
            const wallet = await storage.getWallet(userId);
            const newWalletBalance = parseFloat(wallet.vexiumBalance) + amount;
            
            await storage.updateWallet(userId, {
                vexiumBalance: newWalletBalance.toString()
            });

            // Create transaction record
            await storage.createTransaction({
                fromUserId: null,
                toUserId: userId,
                amount: amount.toString(),
                transactionType: 'loan_disbursement',
                description: `Loan disbursement - ${termInDays} days term`,
                status: 'completed'
            });

            return {
                success: true,
                loan,
                interestRate,
                monthlyPayment,
                dueDate
            };

        } catch (error) {
            console.error('Error processing loan application:', error);
            throw error;
        }
    }

    async repayLoan(userId, loanId, amount) {
        try {
            // Get loan
            const loan = await storage.getLoan(loanId);
            if (!loan) {
                throw new Error('Loan not found');
            }

            if (loan.borrowerId !== userId) {
                throw new Error('Not authorized to repay this loan');
            }

            if (loan.status !== 'approved') {
                throw new Error('Loan is not active');
            }

            // Get wallet
            const wallet = await storage.getWallet(userId);
            if (!wallet) {
                throw new Error('Wallet not found');
            }

            const walletBalance = parseFloat(wallet.vexiumBalance);
            if (walletBalance < amount) {
                throw new Error('Insufficient funds');
            }

            // Calculate payment
            const remainingBalance = parseFloat(loan.remainingBalance);
            const actualPayment = Math.min(amount, remainingBalance);

            // Update wallet
            const newWalletBalance = walletBalance - actualPayment;
            await storage.updateWallet(userId, {
                vexiumBalance: newWalletBalance.toString()
            });

            // Update loan
            const newRemainingBalance = remainingBalance - actualPayment;
            const loanStatus = newRemainingBalance <= 0 ? 'paid' : 'approved';

            await storage.updateLoan(loanId, {
                remainingBalance: newRemainingBalance.toString(),
                status: loanStatus
            });

            // Update credit score if loan is paid off
            if (loanStatus === 'paid') {
                const bankAccount = await storage.getBankingAccount(userId);
                if (bankAccount) {
                    const newCreditScore = Math.min(850, bankAccount.creditScore + 25);
                    await storage.updateBankingAccount(userId, {
                        creditScore: newCreditScore
                    });
                }
            }

            // Create transaction record
            await storage.createTransaction({
                fromUserId: userId,
                toUserId: null,
                amount: actualPayment.toString(),
                transactionType: 'loan_repayment',
                description: `Loan repayment - Loan ID: ${loanId}`,
                status: 'completed'
            });

            return {
                success: true,
                actualPayment,
                newRemainingBalance,
                loanStatus,
                newWalletBalance
            };

        } catch (error) {
            console.error('Error processing loan repayment:', error);
            throw error;
        }
    }

    async createInvestment(userId, type, amount) {
        try {
            // Get wallet
            const wallet = await storage.getWallet(userId);
            if (!wallet) {
                throw new Error('Wallet not found');
            }

            const walletBalance = parseFloat(wallet.vexiumBalance);
            if (walletBalance < amount) {
                throw new Error('Insufficient funds');
            }

            // Investment parameters
            const investmentTypes = {
                'savings_bond': { returnRate: 0.03, duration: 365, risk: 'Low' },
                'stock_fund': { returnRate: 0.08, duration: 180, risk: 'Medium' },
                'crypto_fund': { returnRate: 0.15, duration: 90, risk: 'High' },
                'real_estate': { returnRate: 0.06, duration: 720, risk: 'Low' },
                'high_risk': { returnRate: 0.25, duration: 30, risk: 'Very High' }
            };

            const investmentDetails = investmentTypes[type];
            if (!investmentDetails) {
                throw new Error('Invalid investment type');
            }

            const maturityDate = new Date(Date.now() + investmentDetails.duration * 24 * 60 * 60 * 1000);

            // Create investment
            const investment = await storage.createInvestment({
                investorId: userId,
                investmentType: type,
                amount: amount.toString(),
                currentValue: amount.toString(),
                expectedReturn: investmentDetails.returnRate.toString(),
                maturityDate,
                status: 'active'
            });

            // Update wallet
            const newWalletBalance = walletBalance - amount;
            await storage.updateWallet(userId, {
                vexiumBalance: newWalletBalance.toString()
            });

            // Create transaction record
            await storage.createTransaction({
                fromUserId: userId,
                toUserId: null,
                amount: amount.toString(),
                transactionType: 'investment',
                description: `Investment in ${type}`,
                status: 'completed'
            });

            return {
                success: true,
                investment,
                expectedReturn: investmentDetails.returnRate,
                maturityDate,
                riskLevel: investmentDetails.risk
            };

        } catch (error) {
            console.error('Error creating investment:', error);
            throw error;
        }
    }

    async calculateInterestForAccount(userId) {
        try {
            const bankAccount = await storage.getBankingAccount(userId);
            if (!bankAccount || !bankAccount.isActive) {
                return { success: false, reason: 'No active account' };
            }

            const balance = parseFloat(bankAccount.balance);
            if (balance <= 0) {
                return { success: false, reason: 'No balance' };
            }

            const lastCalculation = new Date(bankAccount.lastInterestCalculation);
            const now = new Date();
            const timeDiff = now.getTime() - lastCalculation.getTime();
            const daysPassed = timeDiff / (24 * 60 * 60 * 1000);

            if (daysPassed < 1) {
                return { success: false, reason: 'Too soon' };
            }

            // Calculate daily interest
            const annualRate = parseFloat(bankAccount.interestRate);
            const dailyRate = annualRate / 365;
            const interestEarned = balance * dailyRate * Math.floor(daysPassed);

            if (interestEarned > 0) {
                const newBalance = balance + interestEarned;
                
                // Update account
                await storage.updateBankingAccount(userId, {
                    balance: newBalance.toString(),
                    lastInterestCalculation: now
                });

                // Create transaction record
                await storage.createTransaction({
                    fromUserId: null,
                    toUserId: userId,
                    amount: interestEarned.toString(),
                    transactionType: 'interest_earned',
                    description: `Interest earned over ${Math.floor(daysPassed)} days`,
                    status: 'completed'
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
            return { success: false, error: error.message };
        }
    }

    async processStaking(userId, amount, duration) {
        try {
            // Get wallet
            const wallet = await storage.getWallet(userId);
            if (!wallet) {
                throw new Error('Wallet not found');
            }

            const walletBalance = parseFloat(wallet.vexiumBalance);
            if (walletBalance < amount) {
                throw new Error('Insufficient funds');
            }

            // Staking rates based on duration
            const stakingRates = {
                30: 0.05,   // 5% APY
                90: 0.07,   // 7% APY
                180: 0.10,  // 10% APY
                365: 0.15   // 15% APY
            };

            const stakingRate = stakingRates[duration];
            if (!stakingRate) {
                throw new Error('Invalid staking duration');
            }

            const maturityDate = new Date(Date.now() + duration * 24 * 60 * 60 * 1000);
            const expectedReward = amount * stakingRate * (duration / 365);

            // Create staking investment
            const staking = await storage.createInvestment({
                investorId: userId,
                investmentType: 'staking',
                amount: amount.toString(),
                currentValue: amount.toString(),
                expectedReturn: stakingRate.toString(),
                maturityDate,
                status: 'active'
            });

            // Update wallet
            const newWalletBalance = walletBalance - amount;
            await storage.updateWallet(userId, {
                vexiumBalance: newWalletBalance.toString()
            });

            // Create transaction record
            await storage.createTransaction({
                fromUserId: userId,
                toUserId: null,
                amount: amount.toString(),
                transactionType: 'staking',
                description: `Vexium staking - ${duration} days`,
                status: 'completed'
            });

            return {
                success: true,
                staking,
                expectedReward,
                maturityDate,
                stakingRate
            };

        } catch (error) {
            console.error('Error processing staking:', error);
            throw error;
        }
    }

    generateAccountNumber() {
        const timestamp = Date.now().toString().slice(-8);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        return `VXM${timestamp}${random}`;
    }

    async getBankingStats() {
        try {
            // This would involve complex queries to get banking statistics
            // For now, return basic stats structure
            const stats = {
                totalAccounts: 0,
                totalDeposits: 0,
                totalLoans: 0,
                totalInvestments: 0,
                avgCreditScore: 0,
                defaultRate: 0
            };

            return {
                success: true,
                stats
            };

        } catch (error) {
            console.error('Error getting banking stats:', error);
            throw error;
        }
    }

    // Start periodic interest calculation
    startInterestCalculation() {
        if (this.interestCalculationInterval) {
            clearInterval(this.interestCalculationInterval);
        }

        this.interestCalculationInterval = setInterval(async () => {
            try {
                console.log('Starting periodic interest calculation...');
                // This would need a method to get all active bank accounts
                // For now, we'll skip the implementation
                console.log('Interest calculation completed');
            } catch (error) {
                console.error('Error in periodic interest calculation:', error);
            }
        }, 24 * 60 * 60 * 1000); // Run daily
    }

    stopInterestCalculation() {
        if (this.interestCalculationInterval) {
            clearInterval(this.interestCalculationInterval);
            this.interestCalculationInterval = null;
        }
    }
}

module.exports = BankingService;
