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
                progression: this.findBest(allEmojis, ['chart_increasing', 'stonks', 'graph', 'trending_up']),
                level: this.findBest(allEmojis, ['level_up', 'rank', 'upgrade', 'star_badge']),
                boost: this.findBest(allEmojis, ['rocket', 'speed', 'boost', 'nitro']),
                trophy: this.findBest(allEmojis, ['trophy', 'gold_trophy', 'award', 'winner']),
                gem: this.findBest(allEmojis, ['gem', 'diamond', 'crystal']),
                link: this.findBest(allEmojis, ['link', 'chain', 'connected']),
                gift: this.findBest(allEmojis, ['gift', 'present', 'reward']),
                timer: this.findBest(allEmojis, ['clock', 'timer', 'countdown'])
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