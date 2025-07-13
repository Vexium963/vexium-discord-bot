// Banking and financial calculations
function calculateInterest(creditScore, termInDays) {
    // Base interest rate starts at 15%
    let baseRate = 0.15;
    
    // Adjust based on credit score
    if (creditScore >= 750) {
        baseRate = 0.08; // Excellent credit
    } else if (creditScore >= 700) {
        baseRate = 0.10; // Good credit
    } else if (creditScore >= 650) {
        baseRate = 0.12; // Fair credit
    } else if (creditScore >= 600) {
        baseRate = 0.15; // Poor credit
    } else {
        baseRate = 0.20; // Very poor credit
    }
    
    // Adjust based on term length
    const termMultiplier = Math.min(1.5, 1 + (termInDays - 30) / 365);
    
    return baseRate * termMultiplier;
}

function calculateMonthlyPayment(principal, annualRate, termInDays) {
    const monthlyRate = annualRate / 12;
    const numberOfPayments = termInDays / 30; // Approximate months
    
    if (monthlyRate === 0) {
        return principal / numberOfPayments;
    }
    
    const payment = principal * 
        (monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) / 
        (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
    
    return payment;
}

function calculateCreditScore(baseScore, paymentHistory, utilization, accountAge) {
    let score = baseScore;
    
    // Payment history (35% of score)
    if (paymentHistory.onTime > 0.95) {
        score += 50;
    } else if (paymentHistory.onTime > 0.85) {
        score += 25;
    } else if (paymentHistory.onTime > 0.75) {
        score += 10;
    } else {
        score -= 25;
    }
    
    // Credit utilization (30% of score)
    if (utilization < 0.1) {
        score += 40;
    } else if (utilization < 0.3) {
        score += 20;
    } else if (utilization < 0.5) {
        score += 5;
    } else {
        score -= 15;
    }
    
    // Account age (15% of score)
    const ageInMonths = accountAge / (30 * 24 * 60 * 60 * 1000);
    score += Math.min(30, ageInMonths * 2);
    
    return Math.max(300, Math.min(850, Math.round(score)));
}

function calculateCompoundInterest(principal, rate, time, compoundFrequency = 365) {
    return principal * Math.pow(1 + rate / compoundFrequency, compoundFrequency * time);
}

// Risk calculations for illegal activities
function calculateRisk(activity, userWallet, targetWallet = null) {
    const baseRates = {
        'rob': 0.4,      // 40% base success rate
        'heist': 0.3,    // 30% base success rate
        'launder': 0.8,  // 80% base success rate
        'slut': 0.6,     // 60% base success rate
        'steal': 0.3     // 30% base success rate
    };
    
    let successRate = baseRates[activity] || 0.5;
    
    // Adjust based on user's balance (more money = higher risk)
    const userBalance = parseFloat(userWallet.vexiumBalance || '0');
    if (userBalance > 1000) {
        successRate *= 0.8; // Reduce success rate for wealthy users
    } else if (userBalance < 10) {
        successRate *= 1.2; // Increase success rate for poor users
    }
    
    // Adjust based on target's balance (for robbery)
    if (targetWallet && activity === 'rob') {
        const targetBalance = parseFloat(targetWallet.vexiumBalance || '0');
        if (targetBalance > 500) {
            successRate *= 0.9; // Harder to rob wealthy targets
        } else if (targetBalance < 5) {
            successRate *= 0.5; // Not worth robbing poor targets
        }
    }
    
    return Math.max(0.1, Math.min(0.9, successRate));
}

function applyRiskModifiers(baseAmount, activity, userLevel = 1) {
    const modifiers = {
        'rob': {
            min: 0.05,
            max: 0.15,
            levelBonus: 0.01
        },
        'heist': {
            min: 0.2,
            max: 0.8,
            levelBonus: 0.02
        },
        'launder': {
            min: 0.1,
            max: 0.3,
            levelBonus: 0.005
        },
        'slut': {
            min: 0.1,
            max: 0.4,
            levelBonus: 0.01
        },
        'steal': {
            min: 0.05,
            max: 0.3,
            levelBonus: 0.015
        }
    };
    
    const modifier = modifiers[activity] || modifiers.rob;
    const randomFactor = modifier.min + Math.random() * (modifier.max - modifier.min);
    const levelBonus = modifier.levelBonus * (userLevel - 1);
    
    return baseAmount * (randomFactor + levelBonus);
}

// Investment calculations
function calculateInvestmentReturns(principal, investmentType, timeHeld) {
    const investmentParams = {
        'savings_bond': {
            baseReturn: 0.03,
            volatility: 0.01,
            timeMultiplier: 1.0
        },
        'stock_fund': {
            baseReturn: 0.08,
            volatility: 0.15,
            timeMultiplier: 1.2
        },
        'crypto_fund': {
            baseReturn: 0.15,
            volatility: 0.4,
            timeMultiplier: 1.5
        },
        'real_estate': {
            baseReturn: 0.06,
            volatility: 0.05,
            timeMultiplier: 0.8
        },
        'high_risk': {
            baseReturn: 0.25,
            volatility: 0.6,
            timeMultiplier: 2.0
        },
        'staking': {
            baseReturn: 0.1,
            volatility: 0.02,
            timeMultiplier: 1.0
        }
    };
    
    const params = investmentParams[investmentType] || investmentParams.savings_bond;
    
    // Calculate time-based multiplier
    const timeInYears = timeHeld / (365 * 24 * 60 * 60 * 1000);
    const timeBonus = Math.min(2.0, 1 + timeInYears * 0.1);
    
    // Add volatility
    const volatilityFactor = 1 + (Math.random() - 0.5) * 2 * params.volatility;
    
    // Calculate returns
    const totalReturn = params.baseReturn * params.timeMultiplier * timeBonus * volatilityFactor;
    const currentValue = principal * (1 + totalReturn);
    
    return {
        currentValue: Math.max(0, currentValue),
        totalReturn: totalReturn,
        profit: currentValue - principal
    };
}

// Marketplace pricing algorithms
function calculateMarketplaceFees(itemPrice, isAuction = false) {
    const baseFee = 0.05; // 5% base fee
    const auctionFee = isAuction ? 0.02 : 0; // Additional 2% for auctions
    
    const totalFeeRate = baseFee + auctionFee;
    const feeAmount = itemPrice * totalFeeRate;
    
    return {
        feeRate: totalFeeRate,
        feeAmount: feeAmount,
        sellerReceives: itemPrice - feeAmount
    };
}

function calculateAuctionBid(currentBid, minimumIncrement = 0.01) {
    const incrementPercentage = Math.max(0.05, minimumIncrement); // Minimum 5% increase
    const minimumBid = currentBid * (1 + incrementPercentage);
    
    return {
        minimumBid: minimumBid,
        suggestedBid: minimumBid * 1.1 // Suggest 10% above minimum
    };
}

// Utility functions
function formatCurrency(amount, currency = 'Vexium') {
    return `${parseFloat(amount).toFixed(2)} ${currency}`;
}

function calculatePercentage(value, total) {
    if (total === 0) return 0;
    return (value / total) * 100;
}

function generateRandomAmount(min, max) {
    return Math.random() * (max - min) + min;
}

function applyInflation(amount, inflationRate = 0.02, timeInYears = 1) {
    return amount * Math.pow(1 + inflationRate, timeInYears);
}

// Export all functions
module.exports = {
    calculateInterest,
    calculateMonthlyPayment,
    calculateCreditScore,
    calculateCompoundInterest,
    calculateRisk,
    applyRiskModifiers,
    calculateInvestmentReturns,
    calculateMarketplaceFees,
    calculateAuctionBid,
    formatCurrency,
    calculatePercentage,
    generateRandomAmount,
    applyInflation
};
