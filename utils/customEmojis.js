/**
 * Custom Emoji Manager for Vexium Bot
 * Creates and manages custom animated emojis for enhanced user experience
 */

class CustomEmojiManager {
    constructor() {
        // Static emojis (can be uploaded to Discord server)
        this.staticEmojis = {
            vexium: '💎',
            bank: '🏦',
            work: '💼',
            daily: '📅',
            profile: '👤',
            marketplace: '🛒',
            nft: '🎨',
            wallet: '💳',
            success: '✅',
            error: '❌',
            warning: '⚠️',
            loading: '⏳',
            star: '⭐',
            crown: '👑',
            gem: '💎',
            fire: '🔥',
            rocket: '🚀',
            trophy: '🏆',
            medal: '🥇',
            gift: '🎁',
            chart: '📊',
            progress: '📈',
            milestone: '🎯',
            celebration: '🎉',
            sparkles: '✨',
            lightning: '⚡',
            shield: '🛡️',
            key: '🔑',
            lock: '🔒',
            unlock: '🔓'
        };

        // Animated emoji sequences (text-based animations)
        this.animatedSequences = {
            loading: ['⏳', '⌛', '⏳', '⌛', '⏳'],
            sparkle: ['✨', '🌟', '⭐', '🌟', '✨'],
            progress: ['▱▱▱▱▱', '▰▱▱▱▱', '▰▰▱▱▱', '▰▰▰▱▱', '▰▰▰▰▱', '▰▰▰▰▰'],
            celebration: ['🎉', '🎊', '🎉', '🎊', '🎉'],
            fire: ['🔥', '🔥', '🔥', '🔥', '🔥'],
            rocket: ['🚀', '🚀', '🚀', '🚀', '🚀'],
            pulse: ['💎', '💠', '💎', '💠', '💎'],
            wave: ['〰️', '〰️', '〰️', '〰️', '〰️'],
            bounce: ['⬆️', '⬇️', '⬆️', '⬇️', '⬆️'],
            spin: ['◐', '◓', '◑', '◒', '◐'],
            heart: ['💙', '💚', '💛', '🧡', '❤️', '💜'],
            rainbow: ['🔴', '🟠', '🟡', '🟢', '🔵', '🟣'],
            money: ['💰', '💴', '💵', '💶', '💷', '💸'],
            growth: ['📈', '📊', '📉', '📊', '📈'],
            magic: ['🪄', '✨', '🌟', '✨', '🪄']
        };

        // Custom server emojis (will be replaced with actual Discord emoji IDs when available)
        this.serverEmojis = {
            vexium_logo: '💎',
            vexium_animated: '💎',
            loading_dots: '⏳',
            success_check: '✅',
            error_x: '❌',
            coin_flip: '🪙',
            diamond_pulse: '💎',
            fire_animation: '🔥',
            rocket_launch: '🚀',
            sparkle_trail: '✨',
            crown_glow: '👑',
            progress_bar: '📊',
            celebration_burst: '🎉',
            shield_protect: '🛡️',
            key_turn: '🔑',
            wallet_open: '💳',
            chart_rising: '📈',
            milestone_reach: '🎯',
            level_up: '⬆️',
            badge_shine: '🏆'
        };
    }

    /**
     * Get static emoji by name
     */
    getEmoji(name) {
        return this.staticEmojis[name] || this.serverEmojis[name] || '❓';
    }

    /**
     * Create animated text sequence
     */
    createAnimation(type, duration = 2000, frameRate = 500) {
        const sequence = this.animatedSequences[type];
        if (!sequence) return this.getEmoji('loading');

        let currentFrame = 0;
        const frames = [];
        
        const totalFrames = Math.ceil(duration / frameRate);
        for (let i = 0; i < totalFrames; i++) {
            frames.push(sequence[currentFrame % sequence.length]);
            currentFrame++;
        }
        
        return frames;
    }

    /**
     * Get animated emoji for Discord messages
     */
    getAnimatedEmoji(name) {
        // Try server emojis first (animated)
        if (this.serverEmojis[name]) {
            return this.serverEmojis[name];
        }
        
        // Fall back to static emoji
        return this.getEmoji(name);
    }

    /**
     * Create progress bar animation
     */
    createProgressBar(current, total, length = 10, style = 'modern') {
        const percentage = Math.min(Math.max(current / total, 0), 1);
        const filled = Math.round(percentage * length);
        const empty = length - filled;

        const styles = {
            modern: { filled: '▰', empty: '▱' },
            classic: { filled: '█', empty: '░' },
            dots: { filled: '●', empty: '○' },
            arrows: { filled: '▶', empty: '▷' },
            blocks: { filled: '■', empty: '□' },
            circles: { filled: '🔵', empty: '⚪' },
            fire: { filled: '🔥', empty: '⚫' },
            gems: { filled: '💎', empty: '◇' }
        };

        const selectedStyle = styles[style] || styles.modern;
        return selectedStyle.filled.repeat(filled) + selectedStyle.empty.repeat(empty);
    }

    /**
     * Create milestone indicators
     */
    createMilestones(milestones, currentProgress) {
        return milestones.map((milestone, index) => {
            const isCompleted = currentProgress >= milestone.required;
            const isCurrent = !isCompleted && 
                (index === 0 || currentProgress >= milestones[index - 1].required);
            
            let indicator;
            if (isCompleted) {
                indicator = this.getAnimatedEmoji('success_check') || '✅';
            } else if (isCurrent) {
                indicator = this.getAnimatedEmoji('progress_bar') || '🔄';
            } else {
                indicator = '⚪';
            }
            
            return `${indicator} ${milestone.name}`;
        });
    }

    /**
     * Create celebration effects
     */
    createCelebration(type = 'default') {
        const celebrations = {
            default: ['🎉', '🎊', '✨', '🌟', '🎉'],
            levelup: ['🚀', '⭐', '🌟', '✨', '🎯'],
            badge: ['🏆', '🥇', '👑', '💎', '🌟'],
            milestone: ['🎯', '🚀', '⚡', '🔥', '💫'],
            completion: ['👑', '🎊', '🎉', '✨', '🌟']
        };
        
        return celebrations[type] || celebrations.default;
    }

    /**
     * Create typing indicator
     */
    createTypingIndicator() {
        return ['●', '●●', '●●●', '●●', '●'];
    }

    /**
     * Create heartbeat animation
     */
    createHeartbeat() {
        return ['💙', '💙', '💙', '💙', '💙'];
    }

    /**
     * Create coin flip animation
     */
    createCoinFlip() {
        return ['🪙', '🪙', '🪙', '🪙', '🪙'];
    }

    /**
     * Format emoji for Discord message
     */
    formatForDiscord(emoji) {
        // If it's already a Discord emoji format, return as-is
        if (emoji.startsWith('<') && emoji.endsWith('>')) {
            return emoji;
        }
        
        // Return Unicode emoji
        return emoji;
    }

    /**
     * Create animated status message
     */
    createStatusMessage(type, message, animated = false) {
        const icons = {
            success: animated ? this.getAnimatedEmoji('success_check') : '✅',
            error: animated ? this.getAnimatedEmoji('error_x') : '❌',
            warning: animated ? this.getAnimatedEmoji('warning') : '⚠️',
            info: animated ? this.getAnimatedEmoji('info') : 'ℹ️',
            loading: animated ? this.getAnimatedEmoji('loading_dots') : '⏳',
            celebration: animated ? this.getAnimatedEmoji('celebration_burst') : '🎉'
        };
        
        const icon = icons[type] || icons.info;
        return `${icon} ${message}`;
    }

    /**
     * Create command-specific emoji sets
     */
    getCommandEmojis() {
        return {
            daily: {
                main: this.getAnimatedEmoji('coin_flip') || '🪙',
                streak: this.getAnimatedEmoji('fire_animation') || '🔥',
                reward: this.getAnimatedEmoji('sparkle_trail') || '✨',
                calendar: '📅'
            },
            work: {
                main: this.getAnimatedEmoji('progress_bar') || '💼',
                tools: '🔧',
                success: this.getAnimatedEmoji('success_check') || '✅',
                coins: this.getAnimatedEmoji('coin_flip') || '🪙'
            },
            banking: {
                main: this.getAnimatedEmoji('wallet_open') || '🏦',
                deposit: '💳',
                withdraw: '💰',
                interest: this.getAnimatedEmoji('chart_rising') || '📈'
            },
            profile: {
                main: this.getAnimatedEmoji('badge_shine') || '👤',
                customize: '✨',
                badges: this.getAnimatedEmoji('crown_glow') || '🏆',
                stats: '📊'
            },
            onboarding: {
                main: this.getAnimatedEmoji('rocket_launch') || '🚀',
                progress: this.getAnimatedEmoji('progress_bar') || '📊',
                milestone: this.getAnimatedEmoji('milestone_reach') || '🎯',
                celebration: this.getAnimatedEmoji('celebration_burst') || '🎉',
                badge: this.getAnimatedEmoji('badge_shine') || '🏆'
            },
            marketplace: {
                main: this.getAnimatedEmoji('diamond_pulse') || '🛒',
                buy: '💰',
                sell: '💸',
                trending: this.getAnimatedEmoji('chart_rising') || '📈'
            }
        };
    }

    /**
     * Update server emoji IDs (call this when bot joins servers with custom emojis)
     */
    updateServerEmojis(emojiMap) {
        Object.assign(this.serverEmojis, emojiMap);
    }

    /**
     * Create text-based animated emoji sequence
     */
    createAnimatedSequence(name, duration = 3000) {
        const sequences = {
            loading: ['⏳', '⌛', '⏳', '⌛', '⏳'],
            celebration: ['🎉', '🎊', '✨', '🌟', '🎉', '🎊', '✨'],
            coin_flip: ['🪙', '🥈', '🥉', '🪙', '🥇', '🪙'],
            fire: ['🔥', '🔥', '🔥', '🔥', '🔥'],
            sparkle: ['✨', '🌟', '⭐', '💫', '✨', '🌟'],
            progress: ['▱▱▱▱▱', '▰▱▱▱▱', '▰▰▱▱▱', '▰▰▰▱▱', '▰▰▰▰▱', '▰▰▰▰▰'],
            pulse: ['💎', '💠', '🔹', '💠', '💎'],
            rocket: ['🚀', '🌟', '💫', '⭐', '🚀'],
            crown: ['👑', '✨', '🌟', '✨', '👑'],
            shield: ['🛡️', '⚔️', '🛡️', '⚔️', '🛡️'],
            wallet: ['💳', '💰', '💵', '💰', '💳'],
            chart: ['📊', '📈', '📉', '📈', '📊'],
            badge: ['🏆', '🥇', '🏅', '🥇', '🏆']
        };
        
        return sequences[name] || sequences.loading;
    }

    /**
     * Create animated status with emoji sequence
     */
    async createAnimatedStatus(name, message, callback) {
        const sequence = this.createAnimatedSequence(name);
        let currentFrame = 0;
        
        const interval = setInterval(() => {
            const emoji = sequence[currentFrame % sequence.length];
            if (callback) {
                callback(`${emoji} ${message}`);
            }
            currentFrame++;
        }, 500);
        
        // Stop after 3 seconds
        setTimeout(() => {
            clearInterval(interval);
        }, 3000);
        
        return interval;
    }

    /**
     * Get all available emojis
     */
    getAllEmojis() {
        return {
            static: this.staticEmojis,
            animated: this.animatedSequences,
            server: this.serverEmojis
        };
    }
}

module.exports = CustomEmojiManager;