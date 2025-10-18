const axios = require('axios');

class EmojiGGIntegration {
    constructor() {
        this.emojiCache = null;
        this.selectedEmojis = {};
    }

    async fetchAndAddEmojis(guild) {
        try {
            console.log('🎨 Fetching custom emojis from emoji.gg...');
            const response = await axios.get('https://emoji.gg/api', {
                timeout: 10000,
                headers: {
                    'User-Agent': 'Vexium-Discord-Bot/1.0'
                }
            });

            const allEmojis = response.data;
            console.log(`✅ Found ${allEmojis.length} emojis from emoji.gg`);

            const targetEmojis = {
                progression: this.findBest(allEmojis, ['stonks', 'stonk', 'chart', 'graph', 'trending', 'up_arrow']),
                level: this.findBest(allEmojis, ['levelup', 'level_up', 'rank_up', 'upgrade', 'star', 'rank']),
                boost: this.findBest(allEmojis, ['rocket', 'boost', 'nitro', 'speed', 'fast', 'zoom']),
                trophy: this.findBest(allEmojis, ['trophy', 'award', 'winner', 'gold', 'champion', 'medal']),
                gem: this.findBest(allEmojis, ['diamond', 'gem', 'jewel', 'crystal', 'sparkle', 'shine']),
                link: this.findBest(allEmojis, ['link', 'chain', 'connected', 'hyperlink']),
                gift: this.findBest(allEmojis, ['gift', 'present', 'box', 'reward', 'prize']),
                timer: this.findBest(allEmojis, ['timer', 'clock', 'time', 'countdown', 'hourglass']),
                wallet: this.findBest(allEmojis, ['money', 'cash', 'dollar', 'wallet', 'coin', 'rich']),
                xp: this.findBest(allEmojis, ['sparkle', 'star', 'shine', 'glow', 'twinkle', 'flash']),
                skill: this.findBest(allEmojis, ['gear', 'cog', 'settings', 'tools', 'wrench']),
                financial: this.findBest(allEmojis, ['coin', 'gold', 'money_bag', 'dollar', 'currency']),
                lifestyle: this.findBest(allEmojis, ['heart', 'love', 'pink', 'pulse', 'beating']),
                affinity: this.findBest(allEmojis, ['handshake', 'shake', 'friends', 'wave', 'hi']),
                badge: this.findBest(allEmojis, ['badge', 'verified', 'check', 'achievement', 'medal']),
                arrow_right: this.findBest(allEmojis, ['arrow_right', 'arrow', 'right', 'forward', 'next']),
                verified: this.findBest(allEmojis, ['verified', 'check', 'checkmark', 'yes', 'correct']),
                locked: this.findBest(allEmojis, ['lock', 'locked', 'secure', 'safe']),
                unlocked: this.findBest(allEmojis, ['unlock', 'unlocked', 'open', 'key']),
                crown: this.findBest(allEmojis, ['crown', 'king', 'royal', 'queen', 'gold']),
                fire: this.findBest(allEmojis, ['fire', 'flame', 'burn', 'hot', 'blaze']),
                loading: this.findBest(allEmojis, ['loading', 'spinner', 'spinning', 'dots', 'processing']),
                bank: this.findBest(allEmojis, ['bank', 'vault', 'safe', 'building', 'finance'])
            };

            const emojiCodes = {};

            for (const [key, emojiData] of Object.entries(targetEmojis)) {
                if (!emojiData) continue;

                try {
                    const existing = guild.emojis.cache.find(e => e.name === emojiData.title);
                    
                    if (existing) {
                        const prefix = existing.animated ? 'a' : '';
                        emojiCodes[key] = `<${prefix}:${existing.name}:${existing.id}>`;
                        console.log(`✅ Found existing: ${key} -> ${existing.name} ${existing.animated ? '(animated)' : ''}`);
                    } else {
                        const imageResponse = await axios.get(emojiData.image, {
                            responseType: 'arraybuffer',
                            timeout: 5000
                        });

                        const emoji = await guild.emojis.create({
                            attachment: imageResponse.data,
                            name: emojiData.title.substring(0, 32)
                        });

                        const prefix = emoji.animated ? 'a' : '';
                        emojiCodes[key] = `<${prefix}:${emoji.name}:${emoji.id}>`;
                        console.log(`✅ Added: ${key} -> ${emoji.name} ${emoji.animated ? '(animated)' : ''}`);
                    }
                } catch (err) {
                    console.log(`⚠️ Failed to add ${key}: ${err.message}`);
                }
            }

            this.selectedEmojis = emojiCodes;
            return emojiCodes;
        } catch (error) {
            console.error('❌ Failed to fetch emoji.gg emojis:', error.message);
            return {};
        }
    }

    findBest(emojis, keywords) {
        // Try to find animated emojis first (GIF format)
        for (const keyword of keywords) {
            const animated = emojis.find(e => 
                e.title.toLowerCase().includes(keyword.toLowerCase()) &&
                e.image && e.image.toLowerCase().endsWith('.gif')
            );
            if (animated) return animated;
        }
        
        // Fall back to static emojis if no animated found
        for (const keyword of keywords) {
            const found = emojis.find(e => 
                e.title.toLowerCase().includes(keyword.toLowerCase())
            );
            if (found) return found;
        }
        return null;
    }

    get(key) {
        return this.selectedEmojis[key] || null;
    }

    getAll() {
        return this.selectedEmojis;
    }
}

const emojiGGIntegration = new EmojiGGIntegration();

module.exports = emojiGGIntegration;