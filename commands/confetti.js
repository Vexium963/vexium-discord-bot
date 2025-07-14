const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('confetti')
        .setDescription('Customize your achievement confetti celebration effects')
        .addSubcommand(subcommand =>
            subcommand.setName('settings')
                .setDescription('View and modify your confetti settings')
        )
        .addSubcommand(subcommand =>
            subcommand.setName('preview')
                .setDescription('Preview your current confetti settings')
        )
        .addSubcommand(subcommand =>
            subcommand.setName('styles')
                .setDescription('Browse all available confetti styles')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        
        if (subcommand === 'settings') {
            await this.handleConfettiSettings(interaction);
        } else if (subcommand === 'preview') {
            await this.handleConfettiPreview(interaction);
        } else if (subcommand === 'styles') {
            await this.handleConfettiStyles(interaction);
        }
    },

    async handleConfettiSettings(interaction) {
        const userId = interaction.user.id;
        
        try {
            // Get user's current confetti preferences
            let preferences = await storage.getConfettiPreferences(userId);
            
            // Create default preferences if none exist
            if (!preferences) {
                preferences = {
                    preferredStyle: 'celebration',
                    intensity: 1.0,
                    includeUserEmoji: true,
                    favoriteEmoji: '🎉',
                    soundEnabled: true,
                    animationSpeed: 'normal',
                    customEmojis: [],
                    stylePreferences: {}
                };
                await storage.createConfettiPreferences(userId, preferences);
            }

            const embed = new EmbedBuilder()
                .setTitle('🎊 Confetti Settings')
                .setDescription('Customize your achievement celebration effects')
                .setColor('#FFD700')
                .addFields(
                    { name: '🎨 Current Style', value: preferences.preferredStyle, inline: true },
                    { name: '💥 Intensity', value: `${preferences.intensity}x`, inline: true },
                    { name: '🎭 Personal Emoji', value: preferences.favoriteEmoji, inline: true },
                    { name: '🔊 Sound Effects', value: preferences.soundEnabled ? 'Enabled' : 'Disabled', inline: true },
                    { name: '⚡ Animation Speed', value: preferences.animationSpeed, inline: true },
                    { name: '🎯 User Emoji', value: preferences.includeUserEmoji ? 'Included' : 'Excluded', inline: true }
                )
                .setFooter({ text: 'Use the buttons below to customize your confetti!' });

            // Create action rows for confetti customization
            const styleRow = new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('confetti_style_select')
                    .setPlaceholder('Choose a confetti style')
                    .addOptions(
                        new StringSelectMenuOptionBuilder()
                            .setLabel('🎉 Celebration')
                            .setValue('celebration')
                            .setDescription('Classic celebration with party emojis'),
                        new StringSelectMenuOptionBuilder()
                            .setLabel('⭐ Premium')
                            .setValue('premium')
                            .setDescription('Luxurious golden confetti effect'),
                        new StringSelectMenuOptionBuilder()
                            .setLabel('✨ Sparkle')
                            .setValue('sparkle')
                            .setDescription('Magical sparkle and stars'),
                        new StringSelectMenuOptionBuilder()
                            .setLabel('🌌 Galaxy')
                            .setValue('galaxy')
                            .setDescription('Cosmic space-themed effects'),
                        new StringSelectMenuOptionBuilder()
                            .setLabel('🌈 Rainbow')
                            .setValue('rainbow')
                            .setDescription('Colorful rainbow celebration')
                    )
            );

            const intensityRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('set_intensity_0.5')
                    .setLabel('Subtle (0.5x)')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🔹'),
                new ButtonBuilder()
                    .setCustomId('set_intensity_1.0')
                    .setLabel('Normal (1x)')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🔸'),
                new ButtonBuilder()
                    .setCustomId('set_intensity_1.5')
                    .setLabel('Intense (1.5x)')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🔥'),
                new ButtonBuilder()
                    .setCustomId('set_intensity_2.0')
                    .setLabel('Extreme (2x)')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('💥')
            );

            const settingsRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('confetti_toggle_sound')
                    .setLabel(preferences.soundEnabled ? 'Disable Sound' : 'Enable Sound')
                    .setStyle(preferences.soundEnabled ? ButtonStyle.Secondary : ButtonStyle.Success)
                    .setEmoji('🔊'),
                new ButtonBuilder()
                    .setCustomId('confetti_toggle_user_emoji')
                    .setLabel(preferences.includeUserEmoji ? 'Hide User Emoji' : 'Show User Emoji')
                    .setStyle(preferences.includeUserEmoji ? ButtonStyle.Secondary : ButtonStyle.Success)
                    .setEmoji('🎭'),
                new ButtonBuilder()
                    .setCustomId('confetti_preview')
                    .setLabel('Preview')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('👀')
            );

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [embed],
                components: [styleRow, intensityRow, settingsRow],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error handling confetti settings:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to load confetti settings. Please try again.',
                ephemeral: true
            });
        }
    },

    async handleConfettiPreview(interaction) {
        const userId = interaction.user.id;
        
        try {
            // Get user's current confetti preferences
            let preferences = await storage.getConfettiPreferences(userId);
            
            if (!preferences) {
                preferences = {
                    preferredStyle: 'celebration',
                    intensity: 1.0,
                    includeUserEmoji: true,
                    favoriteEmoji: '🎉',
                    soundEnabled: true,
                    animationSpeed: 'normal'
                };
            }

            // Use the confetti cannon to create a preview
            const confettiCannon = interaction.client.confettiCannon;
            const previewEmbed = await confettiCannon.createConfettiEffect(
                'Achievement Preview',
                'This is how your confetti will look when you earn achievements!',
                preferences.preferredStyle,
                preferences.intensity,
                preferences.includeUserEmoji ? interaction.user : null,
                preferences.favoriteEmoji
            );

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [previewEmbed],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error creating confetti preview:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to create confetti preview. Please try again.',
                ephemeral: true
            });
        }
    },

    async handleConfettiStyles(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('🎊 Available Confetti Styles')
            .setDescription('Choose from these amazing celebration styles')
            .setColor('#FFD700')
            .addFields(
                {
                    name: '🎉 Celebration',
                    value: 'Classic party confetti with 🎉 🎊 🥳 🎈 🎁 🍾 emojis\nPerfect for general achievements',
                    inline: false
                },
                {
                    name: '⭐ Premium',
                    value: 'Luxurious golden effects with ⭐ 🌟 ✨ 💫 🏆 💎 emojis\nIdeal for major milestones',
                    inline: false
                },
                {
                    name: '✨ Sparkle',
                    value: 'Magical sparkle effects with ✨ 🌟 💫 ⭐ 🌠 🎇 emojis\nGreat for special moments',
                    inline: false
                },
                {
                    name: '🌌 Galaxy',
                    value: 'Cosmic space theme with 🌌 🌠 🌟 ⭐ 🪐 🌙 emojis\nOut of this world celebrations',
                    inline: false
                },
                {
                    name: '🌈 Rainbow',
                    value: 'Colorful rainbow effects with 🌈 🦄 🌟 💝 🎨 🌸 emojis\nBright and cheerful vibes',
                    inline: false
                }
            )
            .setFooter({ text: 'Use /confetti settings to customize your preferred style!' });

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            ephemeral: true
        });
    }
};