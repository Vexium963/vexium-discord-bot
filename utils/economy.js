// Economy utilities for the Vexium Discord Bot
class EconomyUtils {
    static calculateInterest(principal, dailyRate, days) {
        let amount = principal;
        for (let i = 0; i < days; i++) {
            amount *= (1 + dailyRate);
        }
        return Math.floor(amount) - principal;
    }
    
    static formatCurrency(amount, currency = 'VXM') {
        return `${amount.toLocaleString()} ${currency}`;
    }
    
    static calculateCreditScore(bankBalance, totalTransactions, defaults = 0) {
        let score = 300; // Base score
        
        // Bank balance impact (max +300 points)
        score += Math.min(Math.floor(bankBalance / 1000), 300);
        
        // Transaction history impact (max +200 points)
        score += Math.min(Math.floor(totalTransactions / 10), 200);
        
        // Defaults penalty (-50 points each)
        score -= defaults * 50;
        
        // Cap at 850
        return Math.min(Math.max(score, 300), 850);
    }
    
    static getTierFromWealth(totalWealth) {
        if (totalWealth >= 10000000) return { tier: '👑 VIP Elite', color: 0x9945ff };
        if (totalWealth >= 5000000) return { tier: '💎 Premium', color: 0x00d4aa };
        if (totalWealth >= 1000000) return { tier: '🥇 Gold', color: 0xffd700 };
        if (totalWealth >= 100000) return { tier: '🥈 Silver', color: 0xc0c0c0 };
        if (totalWealth >= 10000) return { tier: '🥉 Bronze', color: 0xcd7f32 };
        return { tier: '⭐ Standard', color: 0x5865f2 };
    }
}

module.exports = EconomyUtils;