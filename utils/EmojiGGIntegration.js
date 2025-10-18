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
                progression: this.findBest(allEmojis, ['stonks', 'chart_increasing', 'graph', 'trending_up', 'stats']),
                level: this.findBest(allEmojis, ['level_up', 'rank', 'upgrade', 'levelup', 'star']),
                boost: this.findBest(allEmojis, ['rocket', 'boost', 'speed', 'nitro', 'fire']),
                trophy: this.findBest(allEmojis, ['trophy', 'gold', 'award', 'winner', 'champion']),
                gem: this.findBest(allEmojis, ['diamond', 'gem', 'crystal', 'jewel', 'shine']),
                link: this.findBest(allEmojis, ['link', 'chain', 'connected', 'hyperlink']),
                gift: this.findBest(allEmojis, ['gift', 'present', 'reward', 'prize']),
                timer: this.findBest(allEmojis, ['clock', 'timer', 'countdown', 'time']),
                wallet: this.findBest(allEmojis, ['wallet', 'money', 'cash', 'dollar', 'coin']),
                xp: this.findBest(allEmojis, ['sparkle', 'star', 'shine', 'glow', 'flash']),
                skill: this.findBest(allEmojis, ['gear', 'settings', 'tools', 'wrench', 'cog']),
                financial: this.findBest(allEmojis, ['money', 'dollar', 'rich', 'wealth', 'gold']),
                lifestyle: this.findBest(allEmojis, ['heart', 'love', 'life', 'happy', 'smile']),
                affinity: this.findBest(allEmojis, ['handshake', 'friends', 'peace', 'unity', 'together']),
                badge: this.findBest(allEmojis, ['badge', 'medal', 'achievement', 'verified', 'check']),
                arrow_right: this.findBest(allEmojis, ['arrow', 'right', 'next', 'forward']),
                separator: this.findBest(allEmojis, ['line', 'divider', 'separator', 'bar']),
                verified: this.findBest(allEmojis, ['verified', 'check', 'checkmark', 'tick', 'yes']),
                locked: this.findBest(allEmojis, ['lock', 'locked', 'secure', 'protected']),
                unlocked: this.findBest(allEmojis, ['unlock', 'unlocked', 'open']),
                crown: this.findBest(allEmojis, ['crown', 'king', 'royal', 'vip']),
                fire: this.findBest(allEmojis, ['fire', 'flame', 'hot', 'burn']),
                loading: this.findBest(allEmojis, ['loading', 'spinner', 'processing', 'loading_dots']),
                bank: this.findBest(allEmojis, ['bank', 'building', 'vault', 'finance'])
            };

            const emojiCodes = {};

            for (const [key, emojiData] of Object.entries(targetEmojis)) {
                if (!emojiData) continue;

                try {
                    const existing = guild.emojis.cache.find(e => e.name === emojiData.title);
                    
                    if (existing) {
                        emojiCodes[key] = `<:${existing.name}:${existing.id}>`;
                        console.log(`✅ Found existing: ${key} -> ${existing.name}`);
                    } else {
                        const imageResponse = await axios.get(emojiData.image, {
                            responseType: 'arraybuffer',
                            timeout: 5000
                        });

                        const emoji = await guild.emojis.create({
                            attachment: imageResponse.data,
                            name: emojiData.title.substring(0, 32)
                        });

                        emojiCodes[key] = `<:${emoji.name}:${emoji.id}>`;
                        console.log(`✅ Added: ${key} -> ${emoji.name}`);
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