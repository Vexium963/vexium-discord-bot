const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');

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
            return await SafeInteractionHandler.safeReply(interaction, {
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
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your onboarding request.',
                ephemeral: true
            });
        }
    }
};

async function handleStartOnboarding(interaction, onboardingService) {
    const { storage } = require('../server/storage');
    const UnifiedDesignSystem = require('../utils/unifiedDesign');
    
    // Check if user exists
    const user = await storage.getUserByDiscordId(interaction.user.id);
    if (!user) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Please use `,start` to create your account first.',
            ephemeral: true
        });
    }
    
    // Check if onboarding already started
    let onboardingProgress = await storage.getOnboardingProgress(user.id);
    if (onboardingProgress && onboardingProgress.currentStep >= 1) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '✅ You already completed onboarding start! Use `,daily` to continue.',
            ephemeral: true
        });
    }
    
    // Start onboarding - set step to 1 to unlock daily
    if (!onboardingProgress) {
        await storage.createOnboardingProgress({
            userId: user.id,
            currentStep: 1,
            isCompleted: false,
            stepsCompleted: '[]',
            badgesEarned: '[]'
        });
    } else {
        await storage.updateOnboardingProgress(user.id, {
            currentStep: 1
        });
    }
    
    const welcomeEmbed = new EmbedBuilder()
        .setTitle('🎉 Welcome to Vexium!')
        .setDescription('**Onboarding Complete!**\n\nYou are now ready to start your Vexium journey!')
        .addFields(
            { name: '🎯 Next Step', value: 'Use `,daily` to claim your daily rewards!', inline: false },
            { name: '📋 Progress', value: 'Step 1/5 Complete ✅', inline: false }
        )
        .setColor('#57F287')
        .setFooter({ text: 'Use ,daily to continue your journey!' })
        .setTimestamp();
    
    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [welcomeEmbed],
        ephemeral: true
    });
    
    // Enhanced sound effect with delay
    if (interaction.client.soundEffects) {
        setTimeout(async () => {
            try {
                await interaction.client.soundEffects.playMilestoneSound(interaction, 'achievement_unlocked', {
                    title: '🎓 Vexium Academy Started!',
                    description: 'Your learning journey has begun!'
                });
            } catch (error) {
                console.error('Error playing onboarding sound:', error);
            }
        }, 1500);
    }
    
    // Send follow-up motivation message after 3 seconds
    setTimeout(async () => {
        try {
            const motivationEmbed = new EmbedBuilder()
                .setTitle('💪 You\'ve Got This!')
                .setDescription('**Fun Fact:** Users who complete onboarding earn an average of **645 Vexium tokens** and unlock access to all 54 economy commands!\n\n**Your first step is simple:**\nUse `,daily` to collect your FREE Vexium tokens!')
                .setColor('#00ff00')
                .addFields(
                    {
                        name: '🎮 Gamified Experience',
                        value: 'Each step you complete brings you closer to becoming a Vexium master. Watch your progress bar fill up and collect badges along the way!',
                        inline: false
                    },
                    {
                        name: '🚀 Ready to Start?',
                        value: 'Type `,daily` now to claim your first FREE Vexium tokens and begin your journey!',
                        inline: false
                    }
                )
                .setFooter({ text: 'Tip: You can always check your progress with ,onboarding progress' })
                .setTimestamp();
            
            await interaction.followUp({
                embeds: [motivationEmbed]
            });
        } catch (error) {
            console.error('Error sending motivation message:', error);
        }
    }, 3000);
}

async function handleProgressCheck(interaction, onboardingService) {
    const progressResult = await onboardingService.getProgress(interaction.user.id);
    
    if (!progressResult.success) {
        return await SafeInteractionHandler.safeReply(interaction, {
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
    
    await SafeInteractionHandler.safeReply(interaction, {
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
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Unable to retrieve your badges. Please try again.',
            ephemeral: true
        });
    }
    
    // Simple badge display without buttons
    const embed = onboardingService.createBadgeEmbed(interaction.user.id, badgesResult);
    
    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed]
    });
}

async function handleSkipOnboarding(interaction, onboardingService) {
    const result = await onboardingService.skipOnboarding(interaction.user.id);
    
    if (!result.success) {
        return await SafeInteractionHandler.safeReply(interaction, {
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
    
    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed]
    });
};