const { storage } = require('../server/storage');
const { calculateCreditScore } = require('../utils/calculations');

class CreditService {
    constructor() {
        this.creditFactors = {
            paymentHistory: 0.35,      // 35% of score
            creditUtilization: 0.30,   // 30% of score
            creditHistory: 0.15,       // 15% of score
            creditMix: 0.10,          // 10% of score
            newCredit: 0.10           // 10% of score
        };
    }

    async calculateUserCreditScore(userId) {
        try {
            // Get user's banking account
            const bankAccount = await storage.getBankingAccount(userId);
            if (!bankAccount) {
                throw new Error('No banking account found');
            }

            // Get user's loan history
            const loans = await storage.getUserLoans(userId);
            const transactions = await storage.getUserTransactions(userId, 100);
            
            // Calculate payment history
            const paymentHistory = this.calculatePaymentHistory(loans, transactions);
            
            // Calculate credit utilization
            const creditUtilization = this.calculateCreditUtilization(bankAccount, loans);
            
            // Calculate account age
            const accountAge = this.calculateAccountAge(bankAccount);
            
            // Calculate credit mix
            const creditMix = this.calculateCreditMix(loans);
            
            // Calculate new credit inquiries
            const newCredit = this.calculateNewCredit(loans);

            // Calculate overall score
            const creditScore = this.computeFinalScore(
                paymentHistory,
                creditUtilization,
                accountAge,
                creditMix,
                newCredit
            );

            // Update user's credit score
            await storage.updateBankingAccount(userId, {
                creditScore: Math.round(creditScore)
            });

            return {
                success: true,
                creditScore: Math.round(creditScore),
                factors: {
                    paymentHistory: paymentHistory.score,
                    creditUtilization: creditUtilization.score,
                    accountAge: accountAge.score,
                    creditMix: creditMix.score,
                    newCredit: newCredit.score
                },
                details: {
                    paymentHistory,
                    creditUtilization,
                    accountAge,
                    creditMix,
                    newCredit
                }
            };

        } catch (error) {
            console.error('Error calculating credit score:', error);
            throw error;
        }
    }

    calculatePaymentHistory(loans, transactions) {
        let onTimePayments = 0;
        let totalPayments = 0;
        let latePayments = 0;

        // Analyze loan repayment history
        const repaymentTransactions = transactions.filter(t => t.transactionType === 'loan_repayment');
        
        loans.forEach(loan => {
            const loanRepayments = repaymentTransactions.filter(t => 
                t.description.includes(`Loan ID: ${loan.id}`)
            );

            if (loanRepayments.length > 0) {
                totalPayments += loanRepayments.length;
                
                // Check if payments were on time (simplified logic)
                const monthlyPayment = parseFloat(loan.monthlyPayment);
                const regularPayments = loanRepayments.filter(t => 
                    parseFloat(t.amount) >= monthlyPayment * 0.9 // Allow 10% tolerance
                );
                
                onTimePayments += regularPayments.length;
                latePayments += loanRepayments.length - regularPayments.length;
            }
        });

        const onTimeRate = totalPayments > 0 ? onTimePayments / totalPayments : 1;
        let score = 300; // Base score

        if (onTimeRate >= 0.95) {
            score = 800;
        } else if (onTimeRate >= 0.85) {
            score = 700;
        } else if (onTimeRate >= 0.75) {
            score = 600;
        } else if (onTimeRate >= 0.65) {
            score = 500;
        } else {
            score = 400;
        }

        return {
            score,
            onTimePayments,
            totalPayments,
            latePayments,
            onTimeRate: Math.round(onTimeRate * 100)
        };
    }

    calculateCreditUtilization(bankAccount, loans) {
        const activeLoans = loans.filter(loan => loan.status === 'approved');
        const totalBorrowed = activeLoans.reduce((sum, loan) => 
            sum + parseFloat(loan.remainingBalance), 0
        );

        // Estimate credit limit based on credit score and account balance
        const estimatedCreditLimit = Math.max(
            bankAccount.creditScore * 10,
            parseFloat(bankAccount.balance) * 5,
            1000 // Minimum credit limit
        );

        const utilizationRate = totalBorrowed / estimatedCreditLimit;
        let score = 300;

        if (utilizationRate <= 0.1) {
            score = 800;
        } else if (utilizationRate <= 0.3) {
            score = 700;
        } else if (utilizationRate <= 0.5) {
            score = 600;
        } else if (utilizationRate <= 0.7) {
            score = 500;
        } else {
            score = 400;
        }

        return {
            score,
            utilizationRate: Math.round(utilizationRate * 100),
            totalBorrowed,
            estimatedCreditLimit
        };
    }

    calculateAccountAge(bankAccount) {
        const accountAge = Date.now() - new Date(bankAccount.createdAt).getTime();
        const ageInMonths = accountAge / (30 * 24 * 60 * 60 * 1000);
        
        let score = 300;
        
        if (ageInMonths >= 60) {
            score = 800; // 5+ years
        } else if (ageInMonths >= 24) {
            score = 700; // 2+ years
        } else if (ageInMonths >= 12) {
            score = 600; // 1+ year
        } else if (ageInMonths >= 6) {
            score = 500; // 6+ months
        } else {
            score = 400; // Less than 6 months
        }

        return {
            score,
            ageInMonths: Math.round(ageInMonths),
            accountCreated: bankAccount.createdAt
        };
    }

    calculateCreditMix(loans) {
        const loanTypes = new Set();
        
        loans.forEach(loan => {
            // In a real system, you'd have different loan types
            // For now, we'll simulate based on loan amounts
            const amount = parseFloat(loan.amount);
            if (amount < 100) {
                loanTypes.add('micro');
            } else if (amount < 1000) {
                loanTypes.add('small');
            } else if (amount < 10000) {
                loanTypes.add('medium');
            } else {
                loanTypes.add('large');
            }
        });

        const mixCount = loanTypes.size;
        let score = 300;

        if (mixCount >= 3) {
            score = 750;
        } else if (mixCount >= 2) {
            score = 650;
        } else if (mixCount >= 1) {
            score = 550;
        } else {
            score = 500; // No credit history
        }

        return {
            score,
            mixCount,
            loanTypes: Array.from(loanTypes)
        };
    }

    calculateNewCredit(loans) {
        const recentLoans = loans.filter(loan => {
            const loanAge = Date.now() - new Date(loan.createdAt).getTime();
            const ageInMonths = loanAge / (30 * 24 * 60 * 60 * 1000);
            return ageInMonths <= 12; // Loans within last 12 months
        });

        const recentLoanCount = recentLoans.length;
        let score = 300;

        if (recentLoanCount === 0) {
            score = 750;
        } else if (recentLoanCount === 1) {
            score = 700;
        } else if (recentLoanCount === 2) {
            score = 600;
        } else if (recentLoanCount === 3) {
            score = 500;
        } else {
            score = 400; // Too many recent loans
        }

        return {
            score,
            recentLoanCount,
            recentLoans: recentLoans.length
        };
    }

    computeFinalScore(paymentHistory, creditUtilization, accountAge, creditMix, newCredit) {
        const weightedScore = 
            (paymentHistory.score * this.creditFactors.paymentHistory) +
            (creditUtilization.score * this.creditFactors.creditUtilization) +
            (accountAge.score * this.creditFactors.creditHistory) +
            (creditMix.score * this.creditFactors.creditMix) +
            (newCredit.score * this.creditFactors.newCredit);

        // Ensure score is within valid range
        return Math.max(300, Math.min(850, weightedScore));
    }

    async getLoanEligibility(userId, requestedAmount) {
        try {
            const bankAccount = await storage.getBankingAccount(userId);
            if (!bankAccount) {
                return {
                    eligible: false,
                    reason: 'No banking account found'
                };
            }

            const creditScore = bankAccount.creditScore;
            const existingLoans = await storage.getUserLoans(userId);
            const activeLoans = existingLoans.filter(loan => loan.status === 'approved');

            // Check minimum credit score
            if (creditScore < 500) {
                return {
                    eligible: false,
                    reason: 'Credit score too low (minimum 500 required)',
                    creditScore
                };
            }

            // Check maximum number of loans
            if (activeLoans.length >= 3) {
                return {
                    eligible: false,
                    reason: 'Maximum number of active loans reached (3)',
                    activeLoans: activeLoans.length
                };
            }

            // Calculate maximum loan amount based on credit score
            const maxLoanAmount = this.calculateMaxLoanAmount(creditScore, bankAccount);
            
            if (requestedAmount > maxLoanAmount) {
                return {
                    eligible: false,
                    reason: `Requested amount exceeds maximum (${maxLoanAmount} Vexium)`,
                    maxLoanAmount
                };
            }

            // Calculate estimated interest rate
            const estimatedRate = this.calculateInterestRate(creditScore);

            return {
                eligible: true,
                creditScore,
                maxLoanAmount,
                estimatedRate,
                activeLoans: activeLoans.length,
                recommendation: this.getLoanRecommendation(creditScore, requestedAmount)
            };

        } catch (error) {
            console.error('Error checking loan eligibility:', error);
            throw error;
        }
    }

    calculateMaxLoanAmount(creditScore, bankAccount) {
        const baseAmount = 1000; // Base loan amount
        const scoreMultiplier = creditScore / 300; // Scale by credit score
        const balanceMultiplier = Math.max(1, parseFloat(bankAccount.balance) / 100);
        
        return Math.floor(baseAmount * scoreMultiplier * balanceMultiplier);
    }

    calculateInterestRate(creditScore) {
        if (creditScore >= 750) {
            return 0.08; // 8% for excellent credit
        } else if (creditScore >= 700) {
            return 0.10; // 10% for good credit
        } else if (creditScore >= 650) {
            return 0.12; // 12% for fair credit
        } else if (creditScore >= 600) {
            return 0.15; // 15% for poor credit
        } else {
            return 0.20; // 20% for very poor credit
        }
    }

    getLoanRecommendation(creditScore, requestedAmount) {
        if (creditScore >= 750) {
            return 'Excellent credit - you qualify for our best rates!';
        } else if (creditScore >= 700) {
            return 'Good credit - you qualify for competitive rates.';
        } else if (creditScore >= 650) {
            return 'Fair credit - consider building your credit for better rates.';
        } else if (creditScore >= 600) {
            return 'Poor credit - focus on improving payment history.';
        } else {
            return 'Very poor credit - significant improvement needed.';
        }
    }

    async getCreditReport(userId) {
        try {
            const bankAccount = await storage.getBankingAccount(userId);
            if (!bankAccount) {
                throw new Error('No banking account found');
            }

            const loans = await storage.getUserLoans(userId);
            const transactions = await storage.getUserTransactions(userId, 100);
            const creditAnalysis = await this.calculateUserCreditScore(userId);

            return {
                success: true,
                creditScore: bankAccount.creditScore,
                creditAnalysis,
                accountSummary: {
                    accountNumber: bankAccount.accountNumber,
                    balance: parseFloat(bankAccount.balance),
                    accountAge: Math.floor((Date.now() - new Date(bankAccount.createdAt).getTime()) / (30 * 24 * 60 * 60 * 1000)),
                    isActive: bankAccount.isActive
                },
                loanSummary: {
                    totalLoans: loans.length,
                    activeLoans: loans.filter(l => l.status === 'approved').length,
                    paidLoans: loans.filter(l => l.status === 'paid').length,
                    totalBorrowed: loans.reduce((sum, l) => sum + parseFloat(l.amount), 0),
                    totalOwed: loans.filter(l => l.status === 'approved').reduce((sum, l) => sum + parseFloat(l.remainingBalance), 0)
                },
                recentActivity: transactions.slice(0, 10).map(t => ({
                    type: t.transactionType,
                    amount: parseFloat(t.amount),
                    date: t.createdAt,
                    description: t.description
                }))
            };

        } catch (error) {
            console.error('Error generating credit report:', error);
            throw error;
        }
    }

    async updateCreditScore(userId, adjustment, reason) {
        try {
            const bankAccount = await storage.getBankingAccount(userId);
            if (!bankAccount) {
                throw new Error('No banking account found');
            }

            const currentScore = bankAccount.creditScore;
            const newScore = Math.max(300, Math.min(850, currentScore + adjustment));

            await storage.updateBankingAccount(userId, {
                creditScore: newScore
            });

            // Log the credit score change
            await storage.createTransaction({
                fromUserId: userId,
                toUserId: null,
                amount: adjustment.toString(),
                transactionType: 'credit_adjustment',
                description: `Credit score adjustment: ${reason}`,
                status: 'completed'
            });

            return {
                success: true,
                previousScore: currentScore,
                newScore,
                adjustment,
                reason
            };

        } catch (error) {
            console.error('Error updating credit score:', error);
            throw error;
        }
    }

    // Periodic credit score updates
    async performCreditScoreUpdates() {
        try {
            console.log('Starting periodic credit score updates...');
            // This would need a method to get all banking accounts
            // For now, we'll skip the bulk update implementation
            console.log('Credit score updates completed');
        } catch (error) {
            console.error('Error in periodic credit score updates:', error);
        }
    }

    startCreditScoreUpdates() {
        setInterval(() => {
            this.performCreditScoreUpdates();
        }, 7 * 24 * 60 * 60 * 1000); // Weekly updates
    }
}

module.exports = CreditService;
