// Validation utilities for the Vexium Discord Bot
class ValidationUtils {
    static validateAmount(amount, min = 1, max = 10000000) {
        if (typeof amount !== 'number' || isNaN(amount)) {
            throw new Error('Amount must be a valid number');
        }
        
        if (amount < min) {
            throw new Error(`Amount must be at least ${min.toLocaleString()}`);
        }
        
        if (amount > max) {
            throw new Error(`Amount cannot exceed ${max.toLocaleString()}`);
        }
        
        return true;
    }
    
    static validateBankDeposit(amount, currentBalance, maxBalance) {
        const newBalance = currentBalance + amount;
        
        if (newBalance > maxBalance) {
            const remaining = maxBalance - currentBalance;
            throw new Error(`This deposit would exceed the maximum bank balance of ${maxBalance.toLocaleString()}. You can only deposit ${remaining.toLocaleString()} more.`);
        }
        
        return true;
    }
    
    static validateWithdrawal(amount, currentBalance, dailyLimit = null) {
        if (amount > currentBalance) {
            throw new Error(`Insufficient funds. You only have ${currentBalance.toLocaleString()} available.`);
        }
        
        if (dailyLimit && amount > dailyLimit) {
            throw new Error(`Daily withdrawal limit of ${dailyLimit.toLocaleString()} exceeded.`);
        }
        
        return true;
    }
}

module.exports = ValidationUtils;