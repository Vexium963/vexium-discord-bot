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

            // Exclude these problematic emoji names - force new search
            const excludeList = [
                'illyastare', 'kurostare', 'stare', 'BlobBanHammer', 'milkShakeKaboom', 'CatDanceFast',
                'MinecraftJump', 'Minecraft', 'DiamondAnimated', 'Rocketleague', 'gaymedal', 'gay',
                'rainbow', 'pride', 'stare_camera_Ben', 'stare_camera', 'Ben', 'stare_camera_1'
            ];

            const targetEmojis = {
                progression: this.findBest(allEmojis, ['stonks', 'stonk', 'chart', 'graph', 'trending'], excludeList),
                level: this.findBest(allEmojis, ['medal', 'badge', 'rank', 'award', 'crown', 'champion'], excludeList),
                boost: this.findBest(allEmojis, ['rocket', 'nitro', 'flames', 'boost', 'speed'], excludeList),
                trophy: this.findBest(allEmojis, ['trophy', 'award', 'winner', 'champion'], excludeList),
                gem: this.findBest(allEmojis, ['treasure', 'gold', 'coins', 'riches', 'wealth'], excludeList),
                link: this.findBest(allEmojis, ['link', 'chain', 'connected', 'hyperlink'], excludeList),
                gift: this.findBest(allEmojis, ['gift', 'present', 'box', 'reward', 'prize'], excludeList),
                timer: this.findBest(allEmojis, ['timer', 'clock', 'time', 'countdown', 'hourglass'], excludeList),
                wallet: this.findBest(allEmojis, ['wallet', 'purse', 'cash', 'dollar', 'coin'], excludeList),
                xp: this.findBest(allEmojis, ['shine', 'glow', 'light', 'flash', 'bright'], excludeList),
                skill: this.findBest(allEmojis, ['wrench', 'tools', 'gear', 'settings', 'mechanical'], excludeList),
                financial: this.findBest(allEmojis, ['coin', 'gold', 'currency', 'dollar', 'money'], excludeList),
                lifestyle: this.findBest(allEmojis, ['heart', 'love', 'pink', 'pulse', 'beating'], excludeList),
                affinity: this.findBest(allEmojis, ['handshake', 'wave', 'people', 'community', 'friends'], excludeList),
                badge: this.findBest(allEmojis, ['badge', 'verified', 'check', 'achievement'], excludeList),
                arrow_right: this.findBest(allEmojis, ['arrow_right', 'arrow', 'right', 'forward'], excludeList),
                verified: this.findBest(allEmojis, ['verified', 'check', 'checkmark', 'correct'], excludeList),
                locked: this.findBest(allEmojis, ['lock', 'locked', 'secure', 'safe'], excludeList),
                unlocked: this.findBest(allEmojis, ['unlock', 'unlocked', 'open', 'key'], excludeList),
                crown: this.findBest(allEmojis, ['crown', 'king', 'royal', 'queen'], excludeList),
                fire: this.findBest(allEmojis, ['fire', 'flame', 'burn', 'hot', 'blaze'], excludeList),
                loading: this.findBest(allEmojis, ['loading', 'spinner', 'spinning', 'dots'], excludeList),
                bank: this.findBest(allEmojis, ['bank', 'vault', 'safe', 'building'], excludeList)
            };

            const emojiCodes = {};

            for (const [key, emojiData] of Object.entries(targetEmojis)) {
                if (!emojiData) continue;

                try {
                    const existing = guild.emojis.cache.find(e => e.name === emojiData.title);
                    
                    // Skip excluded emojis even if they exist
                    if (existing && !excludeList.includes(existing.name)) {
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

    findBest(emojis, keywords, excludeList = []) {
        // Try to find animated emojis first (GIF format)
        for (const keyword of keywords) {
            const animated = emojis.find(e => 
                e.title.toLowerCase().includes(keyword.toLowerCase()) &&
                e.image && e.image.toLowerCase().endsWith('.gif') &&
                !excludeList.includes(e.title) // Skip excluded emojis
            );
            if (animated) return animated;
        }
        
        // Fall back to static emojis if no animated found
        for (const keyword of keywords) {
            const found = emojis.find(e => 
                e.title.toLowerCase().includes(keyword.toLowerCase()) &&
                !excludeList.includes(e.title) // Skip excluded emojis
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