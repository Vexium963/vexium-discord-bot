// Animated Emojis for Banking System - emoji.gg
module.exports = {
    ANIMATED_EMOJIS: {
        // Currency and Money
        COIN: '<a:Coin:1429253214917624020>',
        MONEYBAG: '<a:moneybag:1394060071041765456>',
        PIXEL_COIN: '<a:PixelCoin:1394060459950342325>',
        COIN_SPIN: '<a:GD_SecretCoinSpin:1394060531148783717>',
        DIAMOND: '<a:DiamondAnimated:1429253206042476665>',
        GAME_MONEY: '<a:gamemoney:1429253210715066539>',
        
        // Loading and Processing
        LOADING: '<a:thinkloading:1429253226510946436>',
        SAFETY_JIM: '<a:SafetyJimAnimated:1429253227811180575>',
        
        // Effects
        SPARKLES: '<a:SparkleStars:1394051209580773396>',
        FIREWORKS: '<a:FireworkStars:1394054510216872088>',
        
        // Credit Score Indicators (with color coding)
        CREDIT_EXCELLENT: '🟢', // 750+
        CREDIT_GOOD: '🟡',      // 650-749
        CREDIT_FAIR: '🟠',      // 550-649
        CREDIT_POOR: '🔴',      // Below 550
        
        // Progress Bars
        PROGRESS_FULL: '█',
        PROGRESS_EMPTY: '░',
        
        // Banking Actions
        DEPOSIT_ARROW: '⬇️',
        WITHDRAW_ARROW: '⬆️',
        TRANSFER_ARROW: '↔️',
        LOAN_ICON: '📋',
        INTEREST_ICON: '📈',
        HISTORY_ICON: '📜',
        CALCULATOR_ICON: '🧮'
    },
    
    // Helper function to get credit score color
    getCreditScoreIndicator(score) {
        if (score >= 750) return this.ANIMATED_EMOJIS.CREDIT_EXCELLENT;
        if (score >= 650) return this.ANIMATED_EMOJIS.CREDIT_GOOD;
        if (score >= 550) return this.ANIMATED_EMOJIS.CREDIT_FAIR;
        return this.ANIMATED_EMOJIS.CREDIT_POOR;
    },
    
    // Helper function to create progress bar
    createProgressBar(current, max, length = 10) {
        const filled = Math.floor((current / max) * length);
        const empty = length - filled;
        return this.ANIMATED_EMOJIS.PROGRESS_FULL.repeat(filled) + 
               this.ANIMATED_EMOJIS.PROGRESS_EMPTY.repeat(empty);
    },
    
    // Format balance with animated emojis
    formatBalance(amount) {
        return `${this.ANIMATED_EMOJIS.COIN} **${amount.toLocaleString()}** VEX`;
    },
    
    // Format loading message
    getLoadingMessage(action = 'Processing') {
        return `${this.ANIMATED_EMOJIS.LOADING} ${action}...`;
    },
    
    // Format success message with effects
    getSuccessMessage(message) {
        return `${this.ANIMATED_EMOJIS.SPARKLES} ${message} ${this.ANIMATED_EMOJIS.FIREWORKS}`;
    }
};