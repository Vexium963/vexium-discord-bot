const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('reset-onboarding')
        .setDescription('🔄 Reset your onboarding progress (admin only)'),

    async execute(interaction) {
        try {
            // Check if user is bot owner or admin
            if (interaction.user.id !== '540958816863518750') {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ This command is only available to bot administrators.',
                    ephemeral: true
                });
            }

            const storage = require('../server/storage').storage;
            
            // Get user
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    isVerified: false
                });
            }

            // Reset onboarding progress
            await storage.updateOnboardingProgress(user.id, {
                currentStep: 0,
                isCompleted: false,
                stepsCompleted: JSON.stringify([])
            });

            await SafeInteractionHandler.safeReply(interaction, {
                content: '✅ Your onboarding progress has been reset. Use `/onboarding start` to begin fresh.',
                ephemeral: true
            });

        } catch (error) {
            console.error('Error in reset-onboarding command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while resetting your onboarding progress.',
                ephemeral: true
            });
        }
    }
};