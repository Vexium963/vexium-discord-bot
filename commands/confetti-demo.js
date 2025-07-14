const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('confetti-demo')
        .setDescription('Test personalized achievement confetti effects')
        .addStringOption(option =>
            option.setName('style')
                .setDescription('Confetti style to test')
                .setRequired(false)
                .addChoices(
                    { name: '✨ Sparkles', value: 'sparkles' },
                    { name: '💖 Hearts', value: 'hearts' },
                    { name: '💰 Money', value: 'money' },
                    { name: '🎉 Celebration', value: 'celebration' },
                    { name: '🔥 Fire', value: 'fire' },
                    { name: '🌸 Nature', value: 'nature' },
                    { name: '💎 Gems', value: 'gems' },
                    { name: '🍰 Food', value: 'food' }
                ))
        .addNumberOption(option =>
            option.setName('intensity')
                .setDescription('Confetti intensity (0.5 - 2.0)')
                .setRequired(false)
                .setMinValue(0.5)
                .setMaxValue(2.0))
        .addStringOption(option =>
            option.setName('rarity')
                .setDescription('Achievement rarity')
                .setRequired(false)
                .addChoices(
                    { name: '⚪ Common', value: 'common' },
                    { name: '🟢 Uncommon', value: 'uncommon' },
                    { name: '🔵 Rare', value: 'rare' },
                    { name: '🟣 Epic', value: 'epic' },
                    { name: '🟡 Legendary', value: 'legendary' }
                )),

    async execute(interaction) {
        try {
            const style = interaction.options.getString('style') || 'celebration';
            const intensity = interaction.options.getNumber('intensity') || 1.0;
            const rarity = interaction.options.getString('rarity') || 'rare';

            // Create mock achievement for demo
            const mockAchievement = {
                id: 'demo_achievement',
                name: 'Confetti Master',
                description: 'Successfully tested the personalized confetti system!',
                rarity: rarity,
                reward: '250 Vexium + Special Badge',
                emoji: '🎊'
            };

            // Fire personalized confetti
            const confettiResult = await interaction.client.confettiCannon.fireConfetti(
                interaction.user.id,
                mockAchievement,
                { style: style, intensity: intensity }
            );

            if (confettiResult) {
                await SafeInteractionHandler.safeReply(interaction, confettiResult);
            } else {
                // Fallback confetti effect
                const fallbackEmbed = await interaction.client.confettiCannon.createConfettiEffect(
                    '🎊 Confetti Demo',
                    `Testing ${style} confetti with ${intensity}x intensity!`,
                    style,
                    intensity,
                    interaction.user
                );

                await SafeInteractionHandler.safeReply(interaction, { embeds: [fallbackEmbed] });
            }

            // Show confetti customization options
            setTimeout(async () => {
                const customizationEmbed = new EmbedBuilder()
                    .setTitle('🎨 Personalize Your Confetti')
                    .setDescription('Want to customize your achievement celebrations?')
                    .addFields(
                        { name: '⚙️ Current Settings', value: `Style: ${style}\nIntensity: ${intensity}x\nRarity: ${rarity}`, inline: true },
                        { name: '🎯 Personalization', value: 'Set your favorite emoji, preferred styles, and intensity!', inline: true },
                        { name: '🎪 Available Features', value: '• Custom emoji integration\n• Intensity multipliers\n• Style preferences\n• Achievement-specific effects', inline: false }
                    )
                    .setColor('#9945ff')
                    .setFooter({ text: 'Use /confetti to access full customization options' })
                    .setTimestamp();

                const customizeButton = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('open_confetti_settings')
                            .setLabel('🎨 Customize Confetti')
                            .setStyle(ButtonStyle.Primary)
                            .setEmoji('⚙️'),
                        new ButtonBuilder()
                            .setCustomId('confetti_preview_all')
                            .setLabel('👀 Preview All Styles')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('🎭'),
                        new ButtonBuilder()
                            .setCustomId('confetti_save_preferences')
                            .setLabel('💾 Save Current Settings')
                            .setStyle(ButtonStyle.Success)
                            .setEmoji('✅')
                    );

                await interaction.followUp({
                    embeds: [customizationEmbed],
                    components: [customizeButton]
                });
            }, 2000);

        } catch (error) {
            console.error('Error in confetti demo:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to create confetti demo. Please try again.',
                ephemeral: true
            });
        }
    }
};