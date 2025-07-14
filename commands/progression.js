const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('progression')
        .setDescription('View and manage your progression system')
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View your current progression status'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('features')
                .setDescription('View unlocked and upcoming features'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('leaderboard')
                .setDescription('View the progression leaderboard'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('achievements')
                .setDescription('View your achievements and progress')),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const progressionService = interaction.client.progressionService;

        if (!progressionService) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Progression system is not available.',
                ephemeral: true
            });
        }

        switch (subcommand) {
            case 'view':
                await handleViewProgression(interaction, progressionService);
                break;
            case 'features':
                await handleViewFeatures(interaction, progressionService);
                break;
            case 'leaderboard':
                await handleProgressionLeaderboard(interaction, progressionService);
                break;
            case 'achievements':
                await handleViewAchievements(interaction, progressionService);
                break;
        }
    }
};

async function handleViewProgression(interaction, progressionService) {
    try {
        const embed = await progressionService.createProgressionEmbed(interaction.user.id);
        
        if (!embed) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Unable to retrieve your progression data.',
                ephemeral: true
            });
        }

        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('progression_features')
                    .setLabel('View Features')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🔓'),
                new ButtonBuilder()
                    .setCustomId('progression_achievements')
                    .setLabel('Achievements')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🏆'),
                new ButtonBuilder()
                    .setCustomId('progression_leaderboard')
                    .setLabel('Leaderboard')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📊')
            );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [actionRow]
        });
    } catch (error) {
        console.error('Error viewing progression:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while viewing your progression.',
            ephemeral: true
        });
    }
}

async function handleViewFeatures(interaction, progressionService) {
    try {
        const stats = await progressionService.getProgressionStats(interaction.user.id);
        const upcomingUnlocks = await progressionService.getUpcomingUnlocks(interaction.user.id);

        if (!stats) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Unable to retrieve your progression data.',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle('🔓 Feature Unlocks')
            .setDescription(`**Current Level:** ${stats.level} | **Features Unlocked:** ${stats.unlockedFeatures.length}`)
            .setColor('#4a90e2')
            .setTimestamp();

        // Add unlocked features
        if (stats.unlockedFeatures.length > 0) {
            const unlockedList = stats.unlockedFeatures
                .map(feature => `✅ ${progressionService.formatFeatureName(feature)}`)
                .join('\n');
            
            embed.addFields({
                name: '🎯 Currently Unlocked',
                value: unlockedList.length > 1024 ? unlockedList.substring(0, 1021) + '...' : unlockedList,
                inline: false
            });
        }

        // Add upcoming unlocks
        if (upcomingUnlocks.length > 0) {
            const upcomingList = upcomingUnlocks
                .slice(0, 5)
                .map(unlock => `**Level ${unlock.level}:** ${unlock.features.map(f => progressionService.formatFeatureName(f)).join(', ')} *(${unlock.xpNeeded.toLocaleString()} XP needed)*`)
                .join('\n');
            
            embed.addFields({
                name: '🔮 Upcoming Unlocks',
                value: upcomingList,
                inline: false
            });
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    } catch (error) {
        console.error('Error viewing features:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while viewing features.',
            ephemeral: true
        });
    }
}

async function handleProgressionLeaderboard(interaction, progressionService) {
    try {
        // This would need to be implemented to get top users by level/XP
        const embed = new EmbedBuilder()
            .setTitle('📊 Progression Leaderboard')
            .setDescription('Top users by level and experience points')
            .addFields(
                { name: '🥇 Coming Soon', value: 'Leaderboard feature is being developed', inline: false }
            )
            .setColor('#f39c12')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    } catch (error) {
        console.error('Error viewing leaderboard:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while viewing the leaderboard.',
            ephemeral: true
        });
    }
}

async function handleViewAchievements(interaction, progressionService) {
    try {
        const stats = await progressionService.getProgressionStats(interaction.user.id);
        
        if (!stats) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Unable to retrieve your progression data.',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle('🏆 Your Achievements')
            .setDescription(`**Level:** ${stats.level} | **Total XP:** ${stats.totalXp.toLocaleString()} | **Streak:** ${stats.streakDays} days`)
            .setColor('#9b59b6')
            .setTimestamp();

        // Add achievement progress
        const achievementText = stats.achievements.length > 0 
            ? stats.achievements.map(achievement => `🏆 ${achievement}`).join('\n')
            : 'No achievements yet. Keep playing to unlock achievements!';

        embed.addFields({
            name: '🎯 Unlocked Achievements',
            value: achievementText,
            inline: false
        });

        // Add progression milestones
        const milestones = [
            { level: 10, name: 'Rising Star', achieved: stats.level >= 10 },
            { level: 25, name: 'Experienced User', achieved: stats.level >= 25 },
            { level: 50, name: 'Vexium Master', achieved: stats.level >= 50 },
            { level: 100, name: 'Legendary Status', achieved: stats.level >= 100 }
        ];

        const milestoneText = milestones
            .map(milestone => `${milestone.achieved ? '✅' : '🔒'} Level ${milestone.level}: ${milestone.name}`)
            .join('\n');

        embed.addFields({
            name: '🎖️ Progression Milestones',
            value: milestoneText,
            inline: false
        });

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    } catch (error) {
        console.error('Error viewing achievements:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while viewing achievements.',
            ephemeral: true
        });
    }
}