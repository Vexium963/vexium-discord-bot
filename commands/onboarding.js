const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('onboarding')
        .setDescription('Gamified onboarding experience with achievement badges')
        .addSubcommand(subcommand =>
            subcommand
                .setName('start')
                .setDescription('Begin your Vexium onboarding journey'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('progress')
                .setDescription('Check your onboarding progress'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('badges')
                .setDescription('View your achievement badges'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('skip')
                .setDescription('Skip the onboarding process')),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const onboardingService = interaction.client.onboardingService;
        
        if (!onboardingService) {
            return await interaction.reply({
                content: '❌ Onboarding system is not available at the moment.',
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
    
    if (!result.success) {
        if (result.error === 'User not found') {
            return await interaction.reply({
                content: '❌ Please use /start to create your account first.',
                ephemeral: true
            });
        }
        
        return await interaction.reply({
            content: `❌ ${result.error}`,
            ephemeral: true
        });
    }

    // Get current progress to show initial state
    const progressResult = await onboardingService.getProgress(interaction.user.id);
    
    if (progressResult.success) {
        const embed = onboardingService.createOnboardingEmbed(interaction.user.id, progressResult);
        const buttons = onboardingService.createOnboardingButtons(progressResult.progress);
        
        await interaction.reply({
            embeds: [embed],
            components: [buttons]
        });
        
        // Play welcome sound effect
        if (interaction.client.soundEffects) {
            setTimeout(async () => {
                await interaction.client.soundEffects.playMilestoneSound(interaction, 'first_time', {
                    title: 'Welcome to Vexium!',
                    description: 'Your onboarding journey has begun!'
                });
            }, 1000);
        }
    } else {
        await interaction.reply({
            content: '✅ Onboarding started! Use `/onboarding progress` to check your status.',
            ephemeral: true
        });
    }
}

async function handleProgressCheck(interaction, onboardingService) {
    const progressResult = await onboardingService.getProgress(interaction.user.id);
    
    if (!progressResult.success) {
        return await interaction.reply({
            content: '❌ You haven\'t started onboarding yet. Use `/onboarding start` to begin!',
            ephemeral: true
        });
    }
    
    const embed = onboardingService.createOnboardingEmbed(interaction.user.id, progressResult);
    const buttons = onboardingService.createOnboardingButtons(progressResult.progress);
    
    await interaction.reply({
        embeds: [embed],
        components: [buttons]
    });
}

async function handleBadgeDisplay(interaction, onboardingService) {
    const badgesResult = await onboardingService.getUserBadges(interaction.user.id);
    
    if (!badgesResult.success) {
        return await interaction.reply({
            content: '❌ Unable to retrieve your badges. Please try again.',
            ephemeral: true
        });
    }
    
    const embed = onboardingService.createBadgeEmbed(interaction.user.id, badgesResult);
    
    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('onboarding_progress')
                .setLabel('Check Progress')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📊'),
            new ButtonBuilder()
                .setCustomId('onboarding_start')
                .setLabel('Continue Onboarding')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🚀')
        );

    // Add interactive badge hover buttons if user has badges
    if (badgesResult.badges && badgesResult.badges.length > 0) {
        const badgeButtons = badgesResult.badges.slice(0, 5).map((badge, index) => 
            new ButtonBuilder()
                .setCustomId(`badge_hover_${badge.id}`)
                .setLabel(badge.name || `Badge ${index + 1}`)
                .setStyle(ButtonStyle.Secondary)
                .setEmoji(badge.emoji || '🏆')
        );
        
        // Create additional rows for badge hover buttons
        const badgeRows = [];
        for (let i = 0; i < badgeButtons.length; i += 5) {
            const row = new ActionRowBuilder()
                .addComponents(badgeButtons.slice(i, i + 5));
            badgeRows.push(row);
        }
        
        const components = [actionRow, ...badgeRows];
        
        await interaction.reply({
            embeds: [embed],
            components: components
        });
        return;
    }
    
    await interaction.reply({
        embeds: [embed],
        components: [actionRow]
    });
}

async function handleSkipOnboarding(interaction, onboardingService) {
    const result = await onboardingService.skipOnboarding(interaction.user.id);
    
    if (!result.success) {
        return await interaction.reply({
            content: `❌ ${result.error}`,
            ephemeral: true
        });
    }
    
    const embed = new EmbedBuilder()
        .setTitle('⏭️ Onboarding Skipped')
        .setDescription('You have successfully skipped the onboarding process. You can still explore all features of Vexium!')
        .addFields(
            { name: '🎯 Get Started', value: 'Use `/help` to see all available commands', inline: true },
            { name: '💰 Earn Tokens', value: 'Try `/daily` and `/work` to start earning', inline: true },
            { name: '🏦 Banking', value: 'Use `/acc` to open your bank account', inline: true }
        )
        .setColor('#ffa500')
        .setFooter({ text: 'You can always check your badges with /onboarding badges' })
        .setTimestamp();
    
    await interaction.reply({
        embeds: [embed]
    });
};