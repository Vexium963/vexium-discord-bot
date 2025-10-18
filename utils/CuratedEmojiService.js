class CuratedEmojiService {
    constructor() {
        this.customEmojiManager = null;
        
        this.emojis = {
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

    get(key, useCustom = true) {
        if (useCustom && this.customEmojiManager) {
            const customEmoji = this.getCustomEmoji(key);
            if (customEmoji) return customEmoji;
        }
        
        return this.emojis[key] || '❓';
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
        return this.emojis;
    }
}

const curatedEmojis = new CuratedEmojiService();

module.exports = curatedEmojis;