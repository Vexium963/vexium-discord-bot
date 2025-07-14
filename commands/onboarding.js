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

    // Create welcome embed for new start
    const embed = new EmbedBuilder()
        .setTitle('🚀 Welcome to Vexium Onboarding!')
        .setDescription(`${result.isRestart ? '🔄 **Onboarding Restarted**' : '🌟 **Starting Your Journey**'}\n\nWelcome to your personalized onboarding experience! You'll complete **8 steps** to unlock all of Vexium's features and earn achievement badges.\n\n**What You'll Learn:**\n• How to earn and manage Vexium tokens\n• Banking and investment features\n• Profile customization\n• Marketplace and NFT systems\n\n**Ready to begin?** Use \`/onboarding progress\` to track your journey!`)
        .setColor('#00ff00')
        .addFields(
            {
                name: '📋 Next Steps',
                value: '• Use `/onboarding progress` to see your current status\n• Complete the steps shown in your progress\n• Earn badges for your achievements',
                inline: false
            },
            {
                name: '🎯 Quick Start',
                value: 'Try `/daily` to claim your first rewards and begin step 1!',
                inline: false
            }
        )
        .setTimestamp();
    
    await interaction.reply({
        embeds: [embed]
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
}

async function handleProgressCheck(interaction, onboardingService) {
    const progressResult = await onboardingService.getProgress(interaction.user.id);
    
    if (!progressResult.success) {
        return await interaction.reply({
            content: '❌ You haven\'t started onboarding yet. Use `/onboarding start` to begin!',
            ephemeral: true
        });
    }
    
    // Get completed steps
    const completedSteps = progressResult.progress.completedSteps || [];
    const onboardingSteps = onboardingService.onboardingSteps;
    
    // Create chronological progress display
    const embed = new EmbedBuilder()
        .setTitle('📋 Your Onboarding Journey')
        .setDescription('Complete these tasks in order to become a Vexium expert!')
        .setColor('#5865F2')
        .setThumbnail(interaction.user.displayAvatarURL())
        .setTimestamp();
    
    let progressText = '';
    let nextStepFound = false;
    let nextStepCommand = '';
    
    // Build chronological step display
    for (let i = 0; i < onboardingSteps.length; i++) {
        const step = onboardingSteps[i];
        const isCompleted = completedSteps.includes(step.id);
        const stepNumber = i + 1;
        
        if (isCompleted) {
            progressText += `✅ **${stepNumber}. ${step.title}**\n`;
            progressText += `   ${step.description}\n`;
            if (step.reward > 0) {
                progressText += `   *Reward: ${step.reward} Vexium*\n\n`;
            } else {
                progressText += `   *No reward - Prerequisites for token rewards*\n\n`;
            }
        } else if (!nextStepFound) {
            // This is the next step to complete
            progressText += `🔄 **${stepNumber}. ${step.title}** ← *NEXT STEP*\n`;
            progressText += `   ${step.description}\n`;
            if (step.reward > 0) {
                progressText += `   *Reward: ${step.reward} Vexium*\n\n`;
            } else {
                progressText += `   *No reward - Prerequisites for token rewards*\n\n`;
            }
            nextStepFound = true;
            nextStepCommand = getCommandForStep(step.id);
        } else {
            // Future step
            progressText += `⏸️ **${stepNumber}. ${step.title}**\n`;
            progressText += `   ${step.description}\n`;
            if (step.reward > 0) {
                progressText += `   *Reward: ${step.reward} Vexium*\n\n`;
            } else {
                progressText += `   *No reward - Prerequisites for token rewards*\n\n`;
            }
        }
    }
    
    embed.setDescription(progressText);
    
    // Add progress summary
    const completedCount = completedSteps.length;
    const totalSteps = onboardingSteps.length;
    const progressPercent = Math.round((completedCount / totalSteps) * 100);
    
    embed.addFields(
        { name: '📊 Progress', value: `${completedCount}/${totalSteps} steps completed (${progressPercent}%)`, inline: true },
        { name: '🎯 Next Action', value: nextStepCommand || 'All steps completed! 🎉', inline: true }
    );
    
    if (completedCount === totalSteps) {
        embed.setColor('#57F287');
        embed.addFields({ name: '🏆 Status', value: 'Onboarding Complete! Welcome to Vexium!', inline: false });
    }
    
    await interaction.reply({
        embeds: [embed]
    });
}

// Helper function to get command for each step
function getCommandForStep(stepId) {
    const commandMap = {
        'welcome': '`/onboarding start` (Already done!)',
        'profile_setup': '`/profile create` - Set up your profile',
        'wallet_link': '`,linkwallet` - Link your Phantom wallet',
        'daily_reward': '`/daily` - Claim your daily reward',
        'work_experience': '`/work` - Complete your first work',
        'bank_account': '`/acc` - Open your bank account',
        'first_deposit': '`/deposit <amount>` - Make your first deposit',
        'marketplace_visit': '`/marketplace` - Explore the marketplace'
    };
    return commandMap[stepId] || 'Unknown step';
}

async function handleBadgeDisplay(interaction, onboardingService) {
    const badgesResult = await onboardingService.getUserBadges(interaction.user.id);
    
    if (!badgesResult.success) {
        return await interaction.reply({
            content: '❌ Unable to retrieve your badges. Please try again.',
            ephemeral: true
        });
    }
    
    // Simple badge display without buttons
    const embed = onboardingService.createBadgeEmbed(interaction.user.id, badgesResult);
    
    await interaction.reply({
        embeds: [embed]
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