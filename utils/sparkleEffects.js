/**
 * Animated Sparkle Effects for First-Time Milestone Completions
 * Creates visual celebration effects when users achieve milestones
 */

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

class SparkleEffects {
    constructor(emojiManager = null) {
        this.emojiManager = emojiManager;
        
        // Sparkle animation frames
        this.sparkleFrames = [
            '✨ ⭐ ✨',
            '🌟 ✨ 🌟',
            '⭐ 🌟 ⭐',
            '✨ ⭐ ✨',
            '🌟 ✨ 🌟',
            '⭐ 🌟 ⭐',
            '✨ ⭐ ✨'
        ];
        
        // Custom emoji sparkle frames
        this.customSparkleFrames = [
            ['SparkleStars', 'StarsPink5', 'SparkleStars'],
            ['StarsPurple5', 'SparkleStars', 'StarsPurple5'],
            ['StarsPink5', 'StarsPurple5', 'StarsPink5'],
            ['SparkleStars', 'StarsPink5', 'SparkleStars'],
            ['StarsPurple5', 'SparkleStars', 'StarsPurple5'],
            ['StarsPink5', 'StarsPurple5', 'StarsPink5'],
            ['SparkleStars', 'StarsPink5', 'SparkleStars']
        ];
        
        // Milestone types and their effects
        this.milestoneEffects = {
            'first_daily': {
                title: 'First Daily Reward!',
                description: 'Welcome to the daily grind! Keep your streak alive!',
                color: '#FFD700',
                celebration: 'FIRST_DAILY_CELEBRATION'
            },
            'streak_7': {
                title: '7-Day Streak Master!',
                description: 'A full week of dedication! Outstanding commitment!',
                color: '#FF6B6B',
                celebration: 'STREAK_CELEBRATION'
            },
            'streak_30': {
                title: '30-Day Streak Legend!',
                description: 'A month of consistency! You\'re unstoppable!',
                color: '#4ECDC4',
                celebration: 'LEGENDARY_STREAK'
            },
            'first_work': {
                title: 'First Work Completed!',
                description: 'Your journey to wealth begins! Keep grinding!',
                color: '#45B7D1',
                celebration: 'FIRST_WORK_CELEBRATION'
            },
            'work_master': {
                title: 'Work Master!',
                description: 'You\'ve completed 50 work sessions! Impressive dedication!',
                color: '#96CEB4',
                celebration: 'WORK_MASTER_CELEBRATION'
            },
            'first_deposit': {
                title: 'First Bank Deposit!',
                description: 'Smart financial planning! Your savings journey starts now!',
                color: '#FECA57',
                celebration: 'BANKING_CELEBRATION'
            },
            'savings_milestone': {
                title: 'Savings Milestone!',
                description: 'You\'ve saved 10,000 Vexium! Financial wisdom in action!',
                color: '#6C5CE7',
                celebration: 'SAVINGS_CELEBRATION'
            },
            'millionaire': {
                title: 'Millionaire Status!',
                description: 'You\'ve reached 1,000,000 Vexium! Welcome to the elite!',
                color: '#A29BFE',
                celebration: 'MILLIONAIRE_CELEBRATION'
            }
        };
        
        // Celebration messages
        this.celebrationMessages = {
            'FIRST_DAILY_CELEBRATION': [
                'Your daily adventure begins! ✨',
                'Welcome to the Vexium economy! 🌟',
                'Every journey starts with a single step! ⭐'
            ],
            'STREAK_CELEBRATION': [
                'Consistency is the key to success! 🔥',
                'Your dedication is paying off! ✨',
                'Keep the momentum going! 🚀'
            ],
            'LEGENDARY_STREAK': [
                'You\'re a true Vexium legend! 👑',
                'Thirty days of pure dedication! 🏆',
                'This is legendary commitment! 🌟'
            ],
            'FIRST_WORK_CELEBRATION': [
                'Hard work pays off! 💪',
                'Your first step to financial freedom! 🎯',
                'The grind begins now! ⚡'
            ],
            'WORK_MASTER_CELEBRATION': [
                'You\'ve mastered the art of work! 🎨',
                'Fifty sessions of pure dedication! 🏅',
                'Your work ethic is inspiring! 💎'
            ],
            'BANKING_CELEBRATION': [
                'Smart money moves! 🏦',
                'Your financial future is bright! 💰',
                'Saving is the first step to wealth! 📈'
            ],
            'SAVINGS_CELEBRATION': [
                'Your savings discipline is remarkable! 🎯',
                'Ten thousand tokens secured! 🔒',
                'Financial milestone achieved! 🏆'
            ],
            'MILLIONAIRE_CELEBRATION': [
                'Welcome to the millionaire club! 🥇',
                'You\'ve reached the pinnacle! 👑',
                'This is extraordinary achievement! 🌟'
            ]
        };
    }
    
    /**
     * Get sparkle animation frame
     */
    getSparkleFrame(frameIndex) {
        if (this.emojiManager) {
            const frame = this.customSparkleFrames[frameIndex % this.customSparkleFrames.length];
            return frame.map(emoji => this.emojiManager.get(emoji) || '✨').join(' ');
        }
        return this.sparkleFrames[frameIndex % this.sparkleFrames.length];
    }
    
    /**
     * Create animated sparkle effect embed
     */
    createSparkleEmbed(milestoneType, user, additionalData = {}) {
        const milestone = this.milestoneEffects[milestoneType];
        if (!milestone) return null;
        
        const celebrationMessage = this.celebrationMessages[milestone.celebration];
        const randomMessage = celebrationMessage[Math.floor(Math.random() * celebrationMessage.length)];
        
        const sparkleHeader = this.getSparkleFrame(0);
        const crownEmoji = this.emojiManager?.get('Crown') || '👑';
        const diamondEmoji = this.emojiManager?.get('diamond') || '💎';
        const fireworksEmoji = this.emojiManager?.get('FireworkStars') || '🎆';
        
        const embed = new EmbedBuilder()
            .setTitle(`${sparkleHeader} ${milestone.title} ${sparkleHeader}`)
            .setDescription(`${fireworksEmoji} **${randomMessage}** ${fireworksEmoji}\n\n${milestone.description}`)
            .setColor(milestone.color)
            .addFields(
                {
                    name: `${crownEmoji} Achievement Unlocked`,
                    value: `**${milestone.title}**\nFirst time completion!`,
                    inline: true
                },
                {
                    name: `${diamondEmoji} Milestone Reward`,
                    value: `${additionalData.reward || 'Special recognition'}\nKeep achieving more!`,
                    inline: true
                },
                {
                    name: `${fireworksEmoji} Celebration`,
                    value: `This is your **first time** reaching this milestone!\nYou're making amazing progress!`,
                    inline: false
                }
            )
            .setFooter({
                text: `Vexium Milestone System • First-Time Achievement • ${user.username}`,
                iconURL: user.displayAvatarURL()
            })
            .setTimestamp();
            
        return embed;
    }
    
    /**
     * Create animated sparkle sequence
     */
    async createSparkleSequence(interaction, milestoneType, additionalData = {}) {
        const milestone = this.milestoneEffects[milestoneType];
        if (!milestone) return;
        
        // Create initial sparkle embed
        const sparkleEmbed = this.createSparkleEmbed(milestoneType, interaction.user, additionalData);
        
        // Create celebration button
        const celebrationButton = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`sparkle_celebrate_${milestoneType}`)
                    .setLabel('🎉 Celebrate!')
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId(`sparkle_share_${milestoneType}`)
                    .setLabel('📢 Share Achievement')
                    .setStyle(ButtonStyle.Secondary)
            );
        
        // Send initial message
        const message = await interaction.followUp({
            embeds: [sparkleEmbed],
            components: [celebrationButton]
        });
        
        // Animate sparkles for 6 seconds
        const animationInterval = setInterval(async () => {
            try {
                const frameIndex = Math.floor(Math.random() * this.sparkleFrames.length);
                const sparkleHeader = this.getSparkleFrame(frameIndex);
                
                const updatedEmbed = new EmbedBuilder()
                    .setTitle(`${sparkleHeader} ${milestone.title} ${sparkleHeader}`)
                    .setDescription(sparkleEmbed.data.description)
                    .setColor(milestone.color)
                    .setFields(sparkleEmbed.data.fields)
                    .setFooter(sparkleEmbed.data.footer)
                    .setTimestamp();
                
                await message.edit({
                    embeds: [updatedEmbed],
                    components: [celebrationButton]
                });
            } catch (error) {
                console.error('Error updating sparkle animation:', error);
            }
        }, 800);
        
        // Stop animation after 6 seconds
        setTimeout(() => {
            clearInterval(animationInterval);
        }, 6000);
        
        return message;
    }
    
    /**
     * Handle sparkle button interactions
     */
    async handleSparkleButton(interaction) {
        const [action, milestoneType] = interaction.customId.split('_').slice(1);
        
        if (action === 'celebrate') {
            const celebrateEmoji = this.emojiManager?.get('Tada_Purple') || '🎉';
            const sparkleEmoji = this.emojiManager?.get('SparkleStars') || '✨';
            
            await interaction.reply({
                content: `${celebrateEmoji} ${sparkleEmoji} **CELEBRATION TIME!** ${sparkleEmoji} ${celebrateEmoji}\n\n🎊 **${interaction.user.username}** is celebrating their milestone achievement!\n\n${this.getSparkleFrame(0)} Keep up the amazing work! ${this.getSparkleFrame(1)}`,
                ephemeral: false
            });
        } else if (action === 'share') {
            const milestone = this.milestoneEffects[milestoneType];
            const shareEmoji = this.emojiManager?.get('FireworkStars') || '📢';
            
            if (milestone) {
                await interaction.reply({
                    content: `${shareEmoji} **ACHIEVEMENT SHARED!** ${shareEmoji}\n\n🏆 **${interaction.user.username}** has reached: **${milestone.title}**\n\n${milestone.description}\n\n${this.getSparkleFrame(0)} Congratulations! ${this.getSparkleFrame(1)}`,
                    ephemeral: false
                });
            } else {
                await interaction.reply({
                    content: `${shareEmoji} **ACHIEVEMENT SHARED!** ${shareEmoji}\n\n🏆 **${interaction.user.username}** has reached a milestone!\n\n${this.getSparkleFrame(0)} Congratulations! ${this.getSparkleFrame(1)}`,
                    ephemeral: false
                });
            }
        }
    }
    
    /**
     * Check if milestone is first-time completion
     */
    async checkFirstTimeMilestone(userId, milestoneType, storage) {
        try {
            // Check if user has completed this milestone before
            const existingRecord = await storage.getUserMilestone(userId, milestoneType);
            
            if (!existingRecord) {
                // Record the milestone completion
                await storage.recordMilestone(userId, milestoneType);
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Error checking first-time milestone:', error);
            return false;
        }
    }
    
    /**
     * Trigger sparkle effect for milestone
     */
    async triggerMilestoneSparkle(interaction, milestoneType, additionalData = {}, storage) {
        const isFirstTime = await this.checkFirstTimeMilestone(interaction.user.id, milestoneType, storage);
        
        if (isFirstTime) {
            // Add delay before showing sparkle effect
            setTimeout(async () => {
                try {
                    await this.createSparkleSequence(interaction, milestoneType, additionalData);
                } catch (error) {
                    console.error('Error creating sparkle sequence:', error);
                }
            }, 1500);
            
            return true;
        }
        
        return false;
    }
}

module.exports = SparkleEffects;