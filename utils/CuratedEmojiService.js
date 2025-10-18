class CuratedEmojiService {
    constructor() {
        this.customEmojiManager = null;
        this.emojiGGEmojis = {};
        
        this.fallbackEmojis = {
            progression: '📊',
            level: '🎖️',
            xp: '⚡',
            wallet: '💳',
            linked: '✅',
            unlinked: '❌',
            skill: '⚙️',
            financial: '💎',
            lifestyle: '🌟',
            affinity: '🤝',
            boost: '🚀',
            timer: '⏰',
            gift: '🎁',
            trophy: '🏆',
            link: '🔗',
            bank: '🏛️',
            chart: '📈',
            coin: '🪙',
            diamond: '💎',
            fire: '🔥',
            crown: '👑',
            sparkle: '✨',
            stats: '📊',
            target: '🎯',
            money: '💰',
            trending: '📈',
            work: '💼',
            daily: '📅',
            badge: '🎖️',
            lock: '🔒',
            unlock: '🔓',
            percent: '📊'
        };
    }

    setCustomEmojiManager(manager) {
        this.customEmojiManager = manager;
    }

    setEmojiGGEmojis(emojiCodes) {
        this.emojiGGEmojis = emojiCodes;
        console.log('✅ CuratedEmojiService loaded emoji.gg emojis:', Object.keys(emojiCodes));
    }

    get(key, useCustom = true) {
        // Priority 1: emoji.gg custom emojis
        if (this.emojiGGEmojis[key]) {
            return this.emojiGGEmojis[key];
        }

        // Priority 2: bot's existing custom emojis
        if (useCustom && this.customEmojiManager) {
            const customEmoji = this.getCustomEmoji(key);
            if (customEmoji) return customEmoji;
        }
        
        // Priority 3: fallback Unicode emojis
        return this.fallbackEmojis[key] || '❓';
    }

    getCustomEmoji(key) {
        if (!this.customEmojiManager) return null;

        const emojiMap = {
            wallet: 'Cash',
            money: 'MoneySoaring',
            bank: 'icon_bank',
            chart: 'StocksPepe',
            sparkle: 'SparkleStars',
            crown: 'Crown',
            coin: 'PixelCoin',
            diamond: 'diamond',
            fire: 'red_fire'
        };

        const emojiName = emojiMap[key];
        if (!emojiName) return null;

        try {
            return this.customEmojiManager.getCustomEmoji(emojiName) || null;
        } catch (error) {
            return null;
        }
    }

    getAll() {
        return { ...this.fallbackEmojis, ...this.emojiGGEmojis };
    }
}

const curatedEmojis = new CuratedEmojiService();

module.exports = curatedEmojis;