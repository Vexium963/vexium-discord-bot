/**
 * Emoji Manager for Discord Bot
 * Handles custom server emojis and fallback to Unicode emojis
 */

class EmojiManager {
    constructor(client) {
        this.client = client;
        this.customEmojis = new Map();
        this.fallbackEmojis = {
            // Currency & Economy
            vexium: '💎',
            coins: '🪙',
            gem: '💎',
            treasure: '🏆',
            bank: '🏦',
            vault: '🔒',
            wallet: '💳',
            
            // Actions & Activities
            daily: '📅',
            work: '💼',
            gamble: '🎲',
            invest: '📈',
            trade: '🔄',
            
            // Status & Indicators
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️',
            loading: '⏳',
            
            // Special effects
            sparkle: '✨',
            fire: '🔥',
            star: '⭐',
            rocket: '🚀',
            crown: '👑',
            shield: '🛡️',
            
            // UI Elements
            arrow_right: '▶️',
            arrow_left: '◀️',
            arrow_up: '⬆️',
            arrow_down: '⬇️',
            button: '🔘',
            settings: '⚙️',
            
            // Ranks & Levels
            bronze: '🥉',
            silver: '🥈',
            gold: '🥇',
            diamond: '💎',
            master: '👑',
            legend: '🌟'
        };
    }

    /**
     * Initialize custom emojis from all guilds
     */
    initialize() {
        this.customEmojis.clear();
        
        this.client.guilds.cache.forEach(guild => {
            guild.emojis.cache.forEach(emoji => {
                this.customEmojis.set(emoji.name, emoji);
            });
        });
        
        console.log(`Loaded ${this.customEmojis.size} custom emojis from ${this.client.guilds.cache.size} guilds`);
    }

    /**
     * Get emoji by name - returns custom emoji if available, fallback to Unicode
     * @param {string} name - Emoji name
     * @returns {string} - Emoji string
     */
    get(name) {
        const customEmoji = this.customEmojis.get(name);
        if (customEmoji) {
            return `<${customEmoji.animated ? 'a' : ''}:${customEmoji.name}:${customEmoji.id}>`;
        }
        
        return this.fallbackEmojis[name] || '❓';
    }

    /**
     * Get all available custom emojis
     * @returns {Map} - Map of custom emojis
     */
    getCustomEmojis() {
        return this.customEmojis;
    }

    /**
     * Check if custom emoji exists
     * @param {string} name - Emoji name
     * @returns {boolean} - Whether emoji exists
     */
    hasCustomEmoji(name) {
        return this.customEmojis.has(name);
    }

    /**
     * Get emoji info including whether it's custom or fallback
     * @param {string} name - Emoji name
     * @returns {Object} - Emoji info
     */
    getEmojiInfo(name) {
        const customEmoji = this.customEmojis.get(name);
        if (customEmoji) {
            return {
                emoji: `<${customEmoji.animated ? 'a' : ''}:${customEmoji.name}:${customEmoji.id}>`,
                isCustom: true,
                animated: customEmoji.animated,
                name: customEmoji.name,
                id: customEmoji.id
            };
        }
        
        return {
            emoji: this.fallbackEmojis[name] || '❓',
            isCustom: false,
            animated: false,
            name: name,
            id: null
        };
    }

    /**
     * Get formatted emoji list for help or debugging
     * @returns {Array} - Array of emoji info
     */
    getEmojiList() {
        const list = [];
        
        // Add custom emojis
        this.customEmojis.forEach((emoji, name) => {
            list.push({
                name: name,
                emoji: `<${emoji.animated ? 'a' : ''}:${emoji.name}:${emoji.id}>`,
                type: 'custom',
                animated: emoji.animated
            });
        });
        
        // Add fallback emojis that don't have custom versions
        Object.entries(this.fallbackEmojis).forEach(([name, emoji]) => {
            if (!this.customEmojis.has(name)) {
                list.push({
                    name: name,
                    emoji: emoji,
                    type: 'fallback',
                    animated: false
                });
            }
        });
        
        return list.sort((a, b) => a.name.localeCompare(b.name));
    }
}

module.exports = EmojiManager;