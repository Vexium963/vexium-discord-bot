const { EmbedBuilder } = require('discord.js');

class SoundEffects {
    constructor() {
        this.sounds = {
            // Achievement sounds
            LEVEL_UP: {
                text: '🎵 *Level Up Fanfare* 🎵',
                description: 'Triumphant ascending chimes',
                emoji: '🎊',
                duration: 2000,
                animation: ['🎵', '🎶', '🎵', '🎶', '🎵']
            },
            ACHIEVEMENT_UNLOCK: {
                text: '✨ *Achievement Unlocked* ✨',
                description: 'Magical chime with sparkles',
                emoji: '🏆',
                duration: 1500,
                animation: ['✨', '🌟', '✨', '🌟', '✨']
            },
            MILESTONE_REACHED: {
                text: '🎯 *Milestone Celebration* 🎯',
                description: 'Celebratory bell sequence',
                emoji: '🎉',
                duration: 2500,
                animation: ['🎯', '🎊', '🎉', '🎊', '🎯']
            },
            
            // Economy sounds
            COIN_COLLECT: {
                text: '💰 *Cha-ching!* 💰',
                description: 'Classic coin collection sound',
                emoji: '💸',
                duration: 800,
                animation: ['💰', '💸', '💰', '💸', '💰']
            },
            BONUS_EARNED: {
                text: '🎁 *Bonus Chime* 🎁',
                description: 'Bright bonus reward sound',
                emoji: '💎',
                duration: 1200,
                animation: ['🎁', '💎', '🎁', '💎', '🎁']
            },
            DAILY_CLAIM: {
                text: '☀️ *Daily Reward* ☀️',
                description: 'Cheerful morning bell',
                emoji: '🌅',
                duration: 1000,
                animation: ['☀️', '🌅', '☀️', '🌅', '☀️']
            },
            
            // Banking sounds
            DEPOSIT_SUCCESS: {
                text: '🏦 *Deposit Confirmed* 🏦',
                description: 'Secure vault closing sound',
                emoji: '💳',
                duration: 1500,
                animation: ['🏦', '💳', '🏦', '💳', '🏦']
            },
            WITHDRAWAL_SUCCESS: {
                text: '💵 *Withdrawal Complete* 💵',
                description: 'Cash register opening',
                emoji: '💸',
                duration: 1200,
                animation: ['💵', '💸', '💵', '💸', '💵']
            },
            INTEREST_EARNED: {
                text: '📈 *Interest Earned* 📈',
                description: 'Growing wealth sound',
                emoji: '💹',
                duration: 2000,
                animation: ['📈', '💹', '📈', '💹', '📈']
            },
            
            // Action sounds
            BUTTON_CLICK: {
                text: '🔘 *Click* 🔘',
                description: 'Satisfying button press',
                emoji: '👆',
                duration: 300,
                animation: ['🔘', '👆', '🔘']
            },
            SUCCESS_CHIME: {
                text: '✅ *Success!* ✅',
                description: 'Positive confirmation tone',
                emoji: '🎯',
                duration: 1000,
                animation: ['✅', '🎯', '✅', '🎯', '✅']
            },
            ERROR_BUZZ: {
                text: '❌ *Error Buzz* ❌',
                description: 'Gentle error notification',
                emoji: '⚠️',
                duration: 800,
                animation: ['❌', '⚠️', '❌']
            },
            
            // Special events
            STREAK_MILESTONE: {
                text: '🔥 *Streak Fire* 🔥',
                description: 'Blazing streak celebration',
                emoji: '🚀',
                duration: 2000,
                animation: ['🔥', '🚀', '🔥', '🚀', '🔥']
            },
            FIRST_TIME: {
                text: '🌟 *First Time Magic* 🌟',
                description: 'Welcoming sparkle sound',
                emoji: '✨',
                duration: 1800,
                animation: ['🌟', '✨', '🌟', '✨', '🌟']
            },
            BIG_WIN: {
                text: '🎰 *JACKPOT!* 🎰',
                description: 'Massive celebration fanfare',
                emoji: '💥',
                duration: 3000,
                animation: ['🎰', '💥', '🎊', '💥', '🎰']
            }
        };
    }

    /**
     * Play a sound effect with animation
     */
    async playSound(interaction, soundType, context = {}) {
        const sound = this.sounds[soundType];
        if (!sound) {
            console.error(`Sound type ${soundType} not found`);
            return;
        }

        try {
            // Create initial sound message
            const soundEmbed = new EmbedBuilder()
                .setDescription(`${sound.text}\n*${sound.description}*`)
                .setColor('#FFD700')
                .setTimestamp();

            // Add context if provided
            if (context.title) {
                soundEmbed.setTitle(context.title);
            }
            if (context.description) {
                soundEmbed.addFields({
                    name: 'Details',
                    value: context.description,
                    inline: false
                });
            }

            // Send initial sound
            const message = await interaction.followUp({
                embeds: [soundEmbed],
                ephemeral: context.ephemeral || false
            });

            // Animate the sound effect
            if (sound.animation && sound.animation.length > 0) {
                await this.animateSound(message, sound);
            }

        } catch (error) {
            console.error('Error playing sound effect:', error);
        }
    }

    /**
     * Animate sound effect emojis
     */
    async animateSound(message, sound) {
        const animationDelay = sound.duration / sound.animation.length;
        
        for (let i = 0; i < sound.animation.length; i++) {
            await new Promise(resolve => setTimeout(resolve, animationDelay));
            
            try {
                const animatedEmbed = new EmbedBuilder()
                    .setDescription(`${sound.animation[i]} ${sound.text} ${sound.animation[i]}\n*${sound.description}*`)
                    .setColor('#FFD700')
                    .setTimestamp();

                await message.edit({ embeds: [animatedEmbed] });
            } catch (error) {
                // Ignore animation errors
                break;
            }
        }

        // Final state
        try {
            const finalEmbed = new EmbedBuilder()
                .setDescription(`${sound.emoji} ${sound.text} ${sound.emoji}\n*${sound.description}*`)
                .setColor('#32CD32')
                .setTimestamp();

            await message.edit({ embeds: [finalEmbed] });
        } catch (error) {
            // Ignore final update errors
        }
    }

    /**
     * Play milestone sound with celebration
     */
    async playMilestoneSound(interaction, milestoneType, details) {
        const celebrationSounds = {
            'level_up': 'LEVEL_UP',
            'achievement': 'ACHIEVEMENT_UNLOCK',
            'streak': 'STREAK_MILESTONE',
            'first_time': 'FIRST_TIME',
            'big_win': 'BIG_WIN'
        };

        const soundType = celebrationSounds[milestoneType] || 'MILESTONE_REACHED';
        
        await this.playSound(interaction, soundType, {
            title: `🎉 ${details.title || 'Milestone Achieved!'}`,
            description: details.description || 'You\'ve reached an important milestone!',
            ephemeral: false
        });
    }

    /**
     * Play economy sound for transactions
     */
    async playEconomySound(interaction, transactionType, amount, currency = 'Vexium') {
        const economySounds = {
            'daily_claim': 'DAILY_CLAIM',
            'work_complete': 'COIN_COLLECT',
            'deposit': 'DEPOSIT_SUCCESS',
            'withdrawal': 'WITHDRAWAL_SUCCESS',
            'interest': 'INTEREST_EARNED',
            'bonus': 'BONUS_EARNED'
        };

        const soundType = economySounds[transactionType] || 'COIN_COLLECT';
        const NumberFormatter = require('./numberFormatter');
        
        await this.playSound(interaction, soundType, {
            title: `💰 ${transactionType.replace('_', ' ').toUpperCase()}`,
            description: `${NumberFormatter.formatVexium(amount)} earned!`,
            ephemeral: true
        });
    }

    /**
     * Play interactive sound for UI actions
     */
    async playUISound(interaction, actionType) {
        const uiSounds = {
            'button_click': 'BUTTON_CLICK',
            'success': 'SUCCESS_CHIME',
            'error': 'ERROR_BUZZ'
        };

        const soundType = uiSounds[actionType] || 'BUTTON_CLICK';
        
        await this.playSound(interaction, soundType, {
            ephemeral: true
        });
    }

    /**
     * Create sound notification without full animation
     */
    async createSoundNotification(interaction, soundType, customMessage = null) {
        const sound = this.sounds[soundType];
        if (!sound) return;

        const soundEmbed = new EmbedBuilder()
            .setDescription(customMessage || `${sound.emoji} ${sound.text} ${sound.emoji}`)
            .setColor('#FFD700')
            .setTimestamp();

        try {
            await interaction.followUp({
                embeds: [soundEmbed],
                ephemeral: true
            });
        } catch (error) {
            console.error('Error creating sound notification:', error);
        }
    }

    /**
     * Play combo sound for multiple achievements
     */
    async playComboSound(interaction, achievements) {
        const comboEmbed = new EmbedBuilder()
            .setTitle('🎊 COMBO ACHIEVEMENT! 🎊')
            .setDescription('🎵 *Multiple Achievement Fanfare* 🎵\n*Spectacular combo celebration*')
            .setColor('#FF6B6B')
            .setTimestamp();

        if (achievements.length > 0) {
            const achievementList = achievements.map(achievement => 
                `🏆 ${achievement.name}: ${achievement.description}`
            ).join('\n');
            
            comboEmbed.addFields({
                name: 'Achievements Unlocked',
                value: achievementList,
                inline: false
            });
        }

        try {
            const message = await interaction.followUp({
                embeds: [comboEmbed],
                ephemeral: false
            });

            // Special combo animation
            const comboAnimation = ['🎊', '🎉', '🎊', '🎉', '🎊', '🎉'];
            for (let i = 0; i < comboAnimation.length; i++) {
                await new Promise(resolve => setTimeout(resolve, 400));
                
                try {
                    const animatedEmbed = new EmbedBuilder()
                        .setTitle(`${comboAnimation[i]} COMBO ACHIEVEMENT! ${comboAnimation[i]}`)
                        .setDescription('🎵 *Multiple Achievement Fanfare* 🎵\n*Spectacular combo celebration*')
                        .setColor('#FF6B6B')
                        .setTimestamp();

                    if (achievements.length > 0) {
                        const achievementList = achievements.map(achievement => 
                            `🏆 ${achievement.name}: ${achievement.description}`
                        ).join('\n');
                        
                        animatedEmbed.addFields({
                            name: 'Achievements Unlocked',
                            value: achievementList,
                            inline: false
                        });
                    }

                    await message.edit({ embeds: [animatedEmbed] });
                } catch (error) {
                    break;
                }
            }
        } catch (error) {
            console.error('Error playing combo sound:', error);
        }
    }

    /**
     * Get random celebration sound
     */
    getRandomCelebrationSound() {
        const celebrationSounds = ['LEVEL_UP', 'ACHIEVEMENT_UNLOCK', 'MILESTONE_REACHED', 'SUCCESS_CHIME'];
        return celebrationSounds[Math.floor(Math.random() * celebrationSounds.length)];
    }

    /**
     * Check if sound effects are enabled (future feature)
     */
    areSoundEffectsEnabled(userId) {
        // TODO: Check user preferences
        return true;
    }
}

module.exports = SoundEffects;