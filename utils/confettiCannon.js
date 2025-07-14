const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');

class ConfettiCannon {
    constructor(client) {
        this.client = client;
        this.confettiStyles = {
            // Basic confetti styles
            sparkles: ['✨', '⭐', '🌟', '💫', '🔆', '🌠'],
            hearts: ['💖', '💕', '💗', '💓', '💝', '💘'],
            money: ['💰', '💵', '💴', '💶', '💷', '🪙'],
            celebration: ['🎉', '🎊', '🥳', '🎈', '🎁', '🏆'],
            fire: ['🔥', '⚡', '💥', '🌋', '🎆', '🎇'],
            nature: ['🌸', '🌺', '🌻', '🌷', '🌹', '🌼'],
            gems: ['💎', '💍', '👑', '🔮', '💠', '🌈'],
            food: ['🍰', '🧁', '🍪', '🍫', '🍭', '🎂']
        };
        
        this.achievementConfettiMap = {
            // Economy achievements
            'first_daily': 'money',
            'work_master': 'celebration',
            'banking_pro': 'money',
            'investor': 'gems',
            'high_roller': 'fire',
            'marketplace_explorer': 'sparkles',
            'portfolio_master': 'gems',
            'streak_champion': 'fire',
            
            // Social achievements
            'early_adopter': 'celebration',
            'social_butterfly': 'hearts',
            'community_leader': 'celebration',
            'helping_hand': 'hearts',
            
            // Special achievements
            'whale_status': 'money',
            'diamond_hands': 'gems',
            'speed_demon': 'fire',
            'completionist': 'celebration'
        };
        
        this.rarityEffects = {
            common: { intensity: 3, duration: 2000 },
            uncommon: { intensity: 5, duration: 3000 },
            rare: { intensity: 7, duration: 4000 },
            epic: { intensity: 10, duration: 5000 },
            legendary: { intensity: 15, duration: 6000 }
        };
    }

    async fireConfetti(userId, achievement, options = {}) {
        try {
            // Get user preferences
            const user = await storage.getUserByDiscordId(userId);
            if (!user) return null;

            const profile = await storage.getProfile(user.id);
            const preferences = await this.getUserConfettiPreferences(user.id);
            
            // Determine confetti style
            const style = options.style || 
                         this.achievementConfettiMap[achievement.id] || 
                         preferences?.preferredStyle || 
                         'celebration';
            
            // Get rarity effects
            const rarity = achievement.rarity || 'common';
            const effects = this.rarityEffects[rarity];
            
            // Generate personalized confetti
            const confetti = this.generateConfetti(style, effects, preferences);
            
            // Create achievement embed with confetti
            const embed = await this.createAchievementEmbed(achievement, confetti, profile, preferences);
            
            // Add interactive buttons for confetti customization
            const buttons = this.createConfettiButtons(achievement);
            
            return {
                embeds: [embed],
                components: buttons ? [buttons] : []
            };
            
        } catch (error) {
            console.error('Error firing confetti:', error);
            return null;
        }
    }

    async createConfettiEffect(title, description, style = 'celebration', intensity = 1.0, user = null, customEmoji = null) {
        try {
            // Get user preferences if user provided
            let preferences = null;
            if (user) {
                const dbUser = await storage.getUserByDiscordId(user.id);
                if (dbUser) {
                    preferences = await this.getUserConfettiPreferences(dbUser.id);
                }
            }

            // Apply user preferences or use provided values
            const finalStyle = style || preferences?.preferredStyle || 'celebration';
            const finalIntensity = intensity * (preferences?.intensity || 1.0);
            const finalEmoji = customEmoji || preferences?.favoriteEmoji || '🎉';

            // Generate confetti
            const confetti = this.generateConfetti(finalStyle, { intensity: finalIntensity }, preferences);
            
            // Create enhanced confetti embed
            const embed = new EmbedBuilder()
                .setTitle(`🎊 ${confetti} 🎊`)
                .setDescription(`**${title}**\n\n${description}`)
                .setColor(this.getStyleColor(finalStyle))
                .addFields(
                    { name: '🎨 Style', value: finalStyle, inline: true },
                    { name: '💥 Intensity', value: `${finalIntensity.toFixed(1)}x`, inline: true },
                    { name: '🎭 Special Emoji', value: finalEmoji, inline: true }
                )
                .setFooter({ text: 'Personalized confetti effect • Use /confetti to customize' })
                .setTimestamp();

            // Add user avatar if available
            if (user) {
                embed.setThumbnail(user.displayAvatarURL({ dynamic: true }));
            }

            return embed;
            
        } catch (error) {
            console.error('Error creating confetti effect:', error);
            return new EmbedBuilder()
                .setTitle('🎊 Achievement Unlocked! 🎊')
                .setDescription(description)
                .setColor('#FFD700');
        }
    }

    generateConfetti(style, effects, preferences) {
        const emojis = this.confettiStyles[style] || this.confettiStyles.celebration;
        const intensity = Math.min(effects.intensity * (preferences?.intensity || 1), 20);
        
        let confetti = '';
        
        // Create confetti burst pattern
        for (let i = 0; i < intensity; i++) {
            const emoji = emojis[Math.floor(Math.random() * emojis.length)];
            confetti += emoji;
            
            // Add spacing for visual effect
            if (i % 3 === 0) confetti += ' ';
        }
        
        // Add personalized touches
        if (preferences?.includeUserEmoji && preferences?.favoriteEmoji) {
            const userEmojiCount = Math.floor(intensity / 5);
            for (let i = 0; i < userEmojiCount; i++) {
                confetti += preferences.favoriteEmoji;
            }
        }
        
        // Add custom emojis if user has them
        if (preferences?.customEmojis && preferences.customEmojis.length > 0) {
            const customEmojiCount = Math.floor(intensity / 8);
            for (let i = 0; i < customEmojiCount; i++) {
                const customEmoji = preferences.customEmojis[Math.floor(Math.random() * preferences.customEmojis.length)];
                confetti += customEmoji;
            }
        }
        
        return confetti;
    }

    async createAchievementEmbed(achievement, confetti, profile, preferences) {
        const embed = new EmbedBuilder()
            .setTitle(`🎊 ${confetti} 🎊`)
            .setDescription(`**${profile?.firstName || 'User'} unlocked a new achievement!**`)
            .addFields(
                { name: '🏆 Achievement', value: `**${achievement.name}**`, inline: true },
                { name: '🌟 Rarity', value: this.getRarityDisplay(achievement.rarity), inline: true },
                { name: '💎 Reward', value: `${achievement.reward || 'Badge + XP'}`, inline: true },
                { name: '📝 Description', value: achievement.description || 'Amazing accomplishment!', inline: false }
            )
            .setColor(this.getRarityColor(achievement.rarity))
            .setFooter({ text: 'Congratulations! • Use /confetti to customize effects' })
            .setTimestamp();
        
        // Add personalization info
        if (preferences?.preferredStyle) {
            embed.addFields({
                name: '🎨 Personalized Style',
                value: `${preferences.preferredStyle} (${preferences.intensity}x intensity)`,
                inline: true
            });
        }
        
        return embed;
    }

    getStyleColor(style) {
        const colorMap = {
            sparkles: '#FFD700',
            hearts: '#FF69B4',
            money: '#00FF00',
            celebration: '#FF6B6B',
            fire: '#FF4500',
            nature: '#32CD32',
            gems: '#9400D3',
            food: '#FFB347'
        };
        return colorMap[style] || '#FFD700';
    }

    createConfettiButtons(achievement) {
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`confetti_replay_${achievement.id}`)
                    .setLabel('🎊 Replay')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId(`confetti_customize`)
                    .setLabel('⚙️ Customize')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId(`confetti_share`)
                    .setLabel('📢 Share')
                    .setStyle(ButtonStyle.Success)
            );

        return row;
    }

    async getUserConfettiPreferences(userId) {
        try {
            // Try to get from database first
            const preferences = await storage.getConfettiPreferences(userId);
            if (preferences) return preferences;
            
            // Default preferences
            return {
                preferredStyle: 'celebration',
                intensity: 1.0,
                includeUserEmoji: true,
                favoriteEmoji: '🎉',
                soundEnabled: true,
                animationSpeed: 'normal'
            };
        } catch (error) {
            console.error('Error getting confetti preferences:', error);
            return {
                preferredStyle: 'celebration',
                intensity: 1.0,
                includeUserEmoji: true,
                favoriteEmoji: '🎉',
                soundEnabled: true,
                animationSpeed: 'normal'
            };
        }
    }

    getRarityDisplay(rarity) {
        const rarityMap = {
            common: '⚪ Common',
            uncommon: '🟢 Uncommon', 
            rare: '🔵 Rare',
            epic: '🟣 Epic',
            legendary: '🟡 Legendary'
        };
        return rarityMap[rarity] || '⚪ Common';
    }

    getRarityColor(rarity) {
        const colorMap = {
            common: '#95a5a6',
            uncommon: '#2ecc71',
            rare: '#3498db',
            epic: '#9b59b6',
            legendary: '#f1c40f'
        };
        return colorMap[rarity] || '#95a5a6';
    }

    async createConfettiCustomization(userId) {
        const preferences = await this.getUserConfettiPreferences(userId);
        
        const embed = new EmbedBuilder()
            .setTitle('🎨 Confetti Customization')
            .setDescription('Personalize your achievement confetti effects!')
            .addFields(
                { name: '🎭 Current Style', value: preferences.preferredStyle, inline: true },
                { name: '⚡ Intensity', value: `${preferences.intensity}x`, inline: true },
                { name: '😊 Favorite Emoji', value: preferences.favoriteEmoji, inline: true },
                { name: '🎨 Available Styles', value: Object.keys(this.confettiStyles).join(', '), inline: false }
            )
            .setColor('#9945ff')
            .setTimestamp();

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('confetti_style_change')
                    .setLabel('Change Style')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId('confetti_intensity_change')
                    .setLabel('Adjust Intensity')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('confetti_emoji_change')
                    .setLabel('Set Favorite Emoji')
                    .setStyle(ButtonStyle.Success)
            );

        return {
            embeds: [embed],
            components: [buttons]
        };
    }

    async handleConfettiInteraction(interaction) {
        const customId = interaction.customId;
        
        try {
            if (customId.startsWith('confetti_replay_')) {
                const achievementId = customId.split('_')[2];
                await this.replayConfetti(interaction, achievementId);
                
            } else if (customId === 'confetti_customize') {
                const customization = await this.createConfettiCustomization(interaction.user.id);
                await interaction.reply({
                    ...customization,
                    ephemeral: true
                });
                
            } else if (customId === 'confetti_share') {
                await this.shareAchievement(interaction);
                
            } else if (customId === 'confetti_style_change') {
                await this.showStyleSelection(interaction);
                
            } else if (customId === 'confetti_intensity_change') {
                await this.showIntensitySelection(interaction);
                
            } else if (customId === 'confetti_emoji_change') {
                await this.showEmojiSelection(interaction);
            }
            
        } catch (error) {
            console.error('Error handling confetti interaction:', error);
            await interaction.reply({
                content: '❌ An error occurred while processing your confetti request.',
                ephemeral: true
            });
        }
    }

    async replayConfetti(interaction, achievementId) {
        // Get achievement data
        const achievement = await storage.getAchievementById(achievementId);
        if (!achievement) {
            return await interaction.reply({
                content: '❌ Achievement not found.',
                ephemeral: true
            });
        }

        // Fire confetti again
        const confettiResult = await this.fireConfetti(interaction.user.id, achievement);
        if (confettiResult) {
            await interaction.reply({
                content: '🎊 **CONFETTI REPLAY!** 🎊',
                ...confettiResult,
                ephemeral: false
            });
        }
    }

    async shareAchievement(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('📢 Achievement Shared!')
            .setDescription(`${interaction.user.username} wants to share their achievement with everyone!`)
            .addFields(
                { name: '🎉 Celebration', value: 'Everyone can see this amazing accomplishment!', inline: false }
            )
            .setColor('#00ff00')
            .setTimestamp();

        await interaction.reply({
            embeds: [embed],
            ephemeral: false
        });
    }

    async showStyleSelection(interaction) {
        const styles = Object.keys(this.confettiStyles);
        const styleButtons = [];
        
        styles.slice(0, 4).forEach(style => {
            styleButtons.push(
                new ButtonBuilder()
                    .setCustomId(`set_style_${style}`)
                    .setLabel(style.charAt(0).toUpperCase() + style.slice(1))
                    .setStyle(ButtonStyle.Secondary)
            );
        });

        const row = new ActionRowBuilder().addComponents(...styleButtons);

        await interaction.reply({
            content: '🎨 Choose your preferred confetti style:',
            components: [row],
            ephemeral: true
        });
    }

    async showIntensitySelection(interaction) {
        const intensityButtons = [
            new ButtonBuilder()
                .setCustomId('set_intensity_0.5')
                .setLabel('Low (0.5x)')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('set_intensity_1.0')
                .setLabel('Normal (1x)')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('set_intensity_1.5')
                .setLabel('High (1.5x)')
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId('set_intensity_2.0')
                .setLabel('Extreme (2x)')
                .setStyle(ButtonStyle.Danger)
        ];

        const row = new ActionRowBuilder().addComponents(...intensityButtons);

        await interaction.reply({
            content: '⚡ Choose your confetti intensity:',
            components: [row],
            ephemeral: true
        });
    }

    async showEmojiSelection(interaction) {
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
        
        const modal = new ModalBuilder()
            .setCustomId('confetti_emoji_modal')
            .setTitle('🎭 Set Favorite Emoji');

        const emojiInput = new TextInputBuilder()
            .setCustomId('favorite_emoji')
            .setLabel('Your Favorite Emoji')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Enter your favorite emoji (e.g., 🎉, 💎, 🔥)')
            .setRequired(true)
            .setMaxLength(10);

        const row = new ActionRowBuilder().addComponents(emojiInput);
        modal.addComponents(row);

        await interaction.showModal(modal);
    }

    async updateUserPreferences(userId, preferences) {
        try {
            await storage.updateConfettiPreferences(userId, preferences);
            return true;
        } catch (error) {
            console.error('Error updating confetti preferences:', error);
            return false;
        }
    }

    // Quick confetti for instant celebrations
    async quickConfetti(channelId, message, style = 'celebration') {
        try {
            const channel = await this.client.channels.fetch(channelId);
            if (!channel) return;

            const confetti = this.generateConfetti(style, this.rarityEffects.common, {
                preferredStyle: style,
                intensity: 1.0,
                includeUserEmoji: false
            });

            await channel.send(`🎊 ${confetti} ${message} ${confetti} 🎊`);
        } catch (error) {
            console.error('Error sending quick confetti:', error);
        }
    }
}

module.exports = ConfettiCannon;