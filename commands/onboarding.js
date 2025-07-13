const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('onboarding')
        .setDescription('🎯 Start your gamified onboarding experience with achievement badges')
        .addSubcommand(subcommand =>
            subcommand
                .setName('start')
                .setDescription('Begin the onboarding journey')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('progress')
                .setDescription('Check your onboarding progress')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('badges')
                .setDescription('View your achievement badges')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('skip')
                .setDescription('Skip the onboarding process')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const onboardingService = interaction.client.onboardingService;
        
        if (!onboardingService) {
            return await interaction.reply({
                content: '❌ Onboarding service is not available.',
                ephemeral: true
            });
        }

        try {
            switch (subcommand) {
                case 'start':
                    await handleStartOnboarding(interaction, onboardingService);
                    break;
                case 'progress':
                    await handleProgressCheck(interaction, onboardingService);
                    break;
                case 'badges':
                    await handleBadgeDisplay(interaction, onboardingService);
                    break;
                case 'skip':
                    await handleSkipOnboarding(interaction, onboardingService);
                    break;
                default:
                    await interaction.reply({
                        content: '❌ Unknown subcommand.',
                        ephemeral: true
                    });
            }
        } catch (error) {
            console.error('Error in onboarding command:', error);
            await interaction.reply({
                content: '❌ An error occurred while processing your onboarding request.',
                ephemeral: true
            });
        }
    }
};

async function handleStartOnboarding(interaction, onboardingService) {
    const result = await onboardingService.startOnboarding(interaction.user.id);
    
    if (result.alreadyCompleted) {
        const embed = new EmbedBuilder()
            .setTitle('🎉 Onboarding Already Complete')
            .setDescription('You\'ve already completed the onboarding experience!')
            .setColor('#27ae60')
            .addFields({
                name: '🏆 What\'s Available',
                value: 'Use `/onboarding badges` to view your earned badges',
                inline: false
            })
            .setTimestamp();

        return await interaction.reply({ embeds: [embed] });
    }

    if (result.success) {
        const progress = await onboardingService.getOnboardingProgress(interaction.user.id);
        const embed = onboardingService.createOnboardingEmbed(progress.currentStepData, progress);
        const buttons = onboardingService.createOnboardingButtons(progress.currentStepData);

        await interaction.reply({
            embeds: [embed],
            components: [buttons]
        });
    }
}

async function handleProgressCheck(interaction, onboardingService) {
    const progress = await onboardingService.getOnboardingProgress(interaction.user.id);
    
    if (!progress) {
        const embed = new EmbedBuilder()
            .setTitle('📋 No Onboarding Progress')
            .setDescription('You haven\'t started onboarding yet!')
            .setColor('#e74c3c')
            .addFields({
                name: '🚀 Get Started',
                value: 'Use `/onboarding start` to begin your journey',
                inline: false
            })
            .setTimestamp();

        return await interaction.reply({ embeds: [embed] });
    }

    if (progress.completed) {
        const embed = await onboardingService.createCompletionEmbed(interaction.user.id);
        return await interaction.reply({ embeds: [embed] });
    }

    const embed = onboardingService.createOnboardingEmbed(progress.currentStepData, progress);
    const buttons = onboardingService.createOnboardingButtons(progress.currentStepData);

    await interaction.reply({
        embeds: [embed],
        components: [buttons]
    });
}

async function handleBadgeDisplay(interaction, onboardingService) {
    const storage = require('../server/storage');
    const userBadges = await storage.getUserBadges(interaction.user.id);
    
    const embed = onboardingService.createBadgeDisplayEmbed(userBadges);
    
    await interaction.reply({ embeds: [embed] });
}

async function handleSkipOnboarding(interaction, onboardingService) {
    const result = await onboardingService.skipOnboarding(interaction.user.id);
    
    if (result.success) {
        const embed = new EmbedBuilder()
            .setTitle('⏭️ Onboarding Skipped')
            .setDescription('You\'ve skipped the onboarding experience.')
            .setColor('#95a5a6')
            .addFields({
                name: '📝 Note',
                value: 'You can still explore all features and earn achievement badges!',
                inline: false
            })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
}