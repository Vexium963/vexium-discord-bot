const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const StatsTrackingService = require('../services/statsTrackingService');
const AdvancedLeaderboardService = require('../services/advancedLeaderboardService');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stats')
        .setDescription('View comprehensive user statistics and analytics')
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View your detailed statistics')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to view stats for (defaults to yourself)')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('compare')
                .setDescription('Compare your stats with another user')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to compare with')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('leaderboard')
                .setDescription('View stats leaderboards')
                .addStringOption(option =>
                    option.setName('category')
                        .setDescription('Stats category to view')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Progression', value: 'progression' },
                            { name: 'Economy', value: 'economy' },
                            { name: 'Social', value: 'social' },
                            { name: 'Achievements', value: 'achievements' }
                        )
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('analytics')
                .setDescription('View advanced analytics and insights')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        
        try {
            await SafeInteractionHandler.safeDefer(interaction);
            
            const statsService = new StatsTrackingService(interaction.client);
            const leaderboardService = new AdvancedLeaderboardService(interaction.client);

            switch (subcommand) {
                case 'view':
                    await handleViewStats(interaction, statsService);
                    break;
                case 'compare':
                    await handleCompareStats(interaction, statsService);
                    break;
                case 'leaderboard':
                    await handleStatsLeaderboard(interaction, leaderboardService);
                    break;
                case 'analytics':
                    await handleAnalytics(interaction, statsService);
                    break;
            }
        } catch (error) {
            console.error('Error in stats command:', error);
            await SafeInteractionHandler.safeFollowUp(interaction, {
                content: 'There was an error processing your request. Please try again later.',
                ephemeral: true
            });
        }
    },

    async handleButtonInteraction(interaction) {
        try {
            await SafeInteractionHandler.safeDefer(interaction, { ephemeral: true });
            
            const customId = interaction.customId;
            const design = new UnifiedDesignSystem();
            
            // Handle different button types
            if (customId.includes('refresh')) {
                await interaction.followUp({
                    content: '🔄 Refreshing stats data...',
                    ephemeral: true
                });
                
                // Refresh the stats
                const statsService = new StatsTrackingService(interaction.client);
                const stats = await statsService.getUserStats(interaction.user.id, interaction.guild.id);
                
                await interaction.editReply({
                    content: '✅ Stats refreshed!',
                    ephemeral: true
                });
            } else if (customId.includes('category')) {
                // Handle category navigation
                const categoryEmbed = design.createInfoEmbed(
                    'Stats Categories',
                    'Select which stats category you want to view using the dropdown menu above.'
                );
                
                await interaction.followUp({
                    embeds: [categoryEmbed],
                    ephemeral: true
                });
            } else {
                // Generic button response
                await interaction.followUp({
                    content: '📈 Stats button processed successfully!',
                    ephemeral: true
                });
            }
        } catch (error) {
            console.error('Error handling stats button:', error);
            await SafeInteractionHandler.safeFollowUp(interaction, {
                content: 'There was an error processing your request.',
                ephemeral: true
            });
        }
    }
};

async function handleViewStats(interaction, statsService) {
    try {
        const targetUser = interaction.options.getUser('user') || interaction.user;
        const embed = await statsService.createStatsEmbed(targetUser.id);

        // Create action buttons
        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('stats_refresh')
                    .setLabel('Refresh')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🔄'),
                new ButtonBuilder()
                    .setCustomId('stats_compare')
                    .setLabel('Compare')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⚖️'),
                new ButtonBuilder()
                    .setCustomId('stats_leaderboard')
                    .setLabel('Leaderboard')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🏆'),
                new ButtonBuilder()
                    .setCustomId('stats_analytics')
                    .setLabel('Analytics')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📊')
            );

        await SafeInteractionHandler.safeFollowUp(interaction, {
            embeds: [embed],
            components: [actionRow]
        });
    } catch (error) {
        console.error('Error viewing stats:', error);
        await SafeInteractionHandler.safeFollowUp(interaction, {
            content: 'There was an error retrieving statistics.',
            ephemeral: true
        });
    }
}

async function handleCompareStats(interaction, statsService) {
    try {
        const targetUser = interaction.options.getUser('user');
        const currentUser = interaction.user;

        // Get stats for both users
        const [currentStats, targetStats] = await Promise.all([
            statsService.getUserStats(currentUser.id),
            statsService.getUserStats(targetUser.id)
        ]);

        if (!currentStats || !targetStats) {
            return await SafeInteractionHandler.safeFollowUp(interaction, {
                content: 'Unable to retrieve statistics for comparison.',
                ephemeral: true
            });
        }

        // Create comparison embed
        const embed = new EmbedBuilder()
            .setTitle(`📊 Stats Comparison`)
            .setDescription(`**${currentUser.username}** vs **${targetUser.username}**`)
            .setColor('#4A90E2')
            .setTimestamp();

        // Compare progression stats
        const progressionComparison = createComparisonField(
            'Progression',
            currentStats.progression,
            targetStats.progression,
            ['level', 'totalXp', 'streakDays']
        );

        // Compare economy stats
        const economyComparison = createComparisonField(
            'Economy',
            currentStats.economy,
            targetStats.economy,
            ['balance', 'dailyClaims', 'workCompletions']
        );

        // Compare social stats
        const socialComparison = createComparisonField(
            'Social',
            currentStats.social,
            targetStats.social,
            ['messagesCount', 'commandsUsed', 'reactionsGiven']
        );

        embed.addFields(
            { name: '📈 Progression', value: progressionComparison, inline: true },
            { name: '💰 Economy', value: economyComparison, inline: true },
            { name: '👥 Social', value: socialComparison, inline: true }
        );

        // Add winner summary
        const winner = determineWinner(currentStats, targetStats);
        embed.addFields({
            name: '🏆 Overall Winner',
            value: winner === 'current' ? `**${currentUser.username}** is ahead!` : 
                   winner === 'target' ? `**${targetUser.username}** is ahead!` : 
                   'It\'s a tie!',
            inline: false
        });

        await SafeInteractionHandler.safeFollowUp(interaction, {
            embeds: [embed]
        });
    } catch (error) {
        console.error('Error comparing stats:', error);
        await SafeInteractionHandler.safeFollowUp(interaction, {
            content: 'There was an error comparing statistics.',
            ephemeral: true
        });
    }
}

async function handleStatsLeaderboard(interaction, leaderboardService) {
    try {
        const category = interaction.options.getString('category') || 'level';
        
        // Create leaderboard embed
        const embed = await leaderboardService.createLeaderboardEmbed(
            interaction.guild.id,
            category,
            'allTime',
            1
        );

        // Create category selection menu
        const categoryMenu = new StringSelectMenuBuilder()
            .setCustomId('stats_leaderboard_category')
            .setPlaceholder('Select stats category')
            .addOptions([
                {
                    label: 'Progression Stats',
                    description: 'Level, XP, and progression rankings',
                    value: 'progression',
                    emoji: '📈'
                },
                {
                    label: 'Economy Stats',
                    description: 'Balance, earnings, and economy rankings',
                    value: 'economy',
                    emoji: '💰'
                },
                {
                    label: 'Social Stats',
                    description: 'Messages, commands, and social rankings',
                    value: 'social',
                    emoji: '👥'
                },
                {
                    label: 'Achievement Stats',
                    description: 'Badges, milestones, and achievement rankings',
                    value: 'achievements',
                    emoji: '🏆'
                }
            ]);

        const actionRow = new ActionRowBuilder().addComponents(categoryMenu);

        await SafeInteractionHandler.safeFollowUp(interaction, {
            embeds: [embed],
            components: [actionRow]
        });
    } catch (error) {
        console.error('Error in stats leaderboard:', error);
        await SafeInteractionHandler.safeFollowUp(interaction, {
            content: 'There was an error retrieving the leaderboard.',
            ephemeral: true
        });
    }
}

async function handleAnalytics(interaction, statsService) {
    try {
        const userStats = await statsService.getUserStats(interaction.user.id);
        
        if (!userStats) {
            return await SafeInteractionHandler.safeFollowUp(interaction, {
                content: 'Unable to retrieve your statistics for analytics.',
                ephemeral: true
            });
        }

        // Create analytics embed
        const embed = new EmbedBuilder()
            .setTitle('📊 Advanced Analytics')
            .setDescription(`Detailed insights for ${interaction.user.username}`)
            .setColor('#9B59B6')
            .setTimestamp();

        // Activity analysis
        const activityScore = statsService.calculateActivityScore(userStats);
        const accountAge = statsService.calculateAccountAge(userStats);
        
        embed.addFields({
            name: '🎯 Performance Metrics',
            value: `**Activity Score**: ${activityScore}\n` +
                   `**Account Age**: ${accountAge}\n` +
                   `**Progression Rate**: ${calculateProgressionRate(userStats)}\n` +
                   `**Economy Efficiency**: ${calculateEconomyEfficiency(userStats)}`,
            inline: true
        });

        // Growth trends
        embed.addFields({
            name: '📈 Growth Trends',
            value: `**XP Per Day**: ${calculateXPPerDay(userStats)}\n` +
                   `**Streak Health**: ${calculateStreakHealth(userStats)}\n` +
                   `**Social Engagement**: ${calculateSocialEngagement(userStats)}\n` +
                   `**Achievement Rate**: ${calculateAchievementRate(userStats)}`,
            inline: true
        });

        // Recommendations
        const recommendations = generateRecommendations(userStats);
        embed.addFields({
            name: '💡 Recommendations',
            value: recommendations.join('\n'),
            inline: false
        });

        await SafeInteractionHandler.safeFollowUp(interaction, {
            embeds: [embed]
        });
    } catch (error) {
        console.error('Error in analytics:', error);
        await SafeInteractionHandler.safeFollowUp(interaction, {
            content: 'There was an error generating analytics.',
            ephemeral: true
        });
    }
}

function createComparisonField(title, currentData, targetData, fields) {
    return fields.map(field => {
        const current = currentData[field] || 0;
        const target = targetData[field] || 0;
        const winner = current > target ? '🟢' : current < target ? '🔴' : '🟡';
        return `${winner} ${field}: ${current.toLocaleString()} vs ${target.toLocaleString()}`;
    }).join('\n');
}

function determineWinner(currentStats, targetStats) {
    let currentScore = 0;
    let targetScore = 0;

    // Compare key metrics
    const metrics = [
        ['progression', 'level'],
        ['progression', 'totalXp'],
        ['economy', 'balance'],
        ['social', 'messagesCount'],
        ['achievements', 'badgesEarned']
    ];

    metrics.forEach(([category, field]) => {
        const current = currentStats[category][field] || 0;
        const target = targetStats[category][field] || 0;
        
        if (current > target) currentScore++;
        else if (target > current) targetScore++;
    });

    return currentScore > targetScore ? 'current' : 
           targetScore > currentScore ? 'target' : 'tie';
}

function calculateProgressionRate(stats) {
    const level = stats.progression.level;
    const estimatedDays = Math.max(1, Math.floor(level / 2));
    const rate = (level / estimatedDays).toFixed(1);
    return `${rate} levels/day`;
}

function calculateEconomyEfficiency(stats) {
    const balance = stats.economy.balance;
    const level = stats.progression.level;
    const efficiency = Math.floor(balance / Math.max(1, level));
    return `${efficiency.toLocaleString()} per level`;
}

function calculateXPPerDay(stats) {
    const totalXp = stats.progression.totalXp;
    const level = stats.progression.level;
    const estimatedDays = Math.max(1, Math.floor(level / 2));
    const xpPerDay = Math.floor(totalXp / estimatedDays);
    return `${xpPerDay.toLocaleString()} XP`;
}

function calculateStreakHealth(stats) {
    const streak = stats.progression.streakDays;
    if (streak >= 30) return 'Excellent 💪';
    if (streak >= 14) return 'Good 👍';
    if (streak >= 7) return 'Fair 👌';
    return 'Needs Work 📈';
}

function calculateSocialEngagement(stats) {
    const messages = stats.social.messagesCount;
    const commands = stats.social.commandsUsed;
    const reactions = stats.social.reactionsGiven;
    
    const total = messages + commands + reactions;
    if (total >= 1000) return 'Very Active 🔥';
    if (total >= 500) return 'Active 💬';
    if (total >= 100) return 'Moderate 📝';
    return 'Quiet 🤫';
}

function calculateAchievementRate(stats) {
    const badges = stats.achievements.badgesEarned;
    const level = stats.progression.level;
    const rate = (badges / Math.max(1, level) * 100).toFixed(1);
    return `${rate}% completion`;
}

function generateRecommendations(stats) {
    const recommendations = [];
    
    if (stats.progression.streakDays < 7) {
        recommendations.push('🔥 Focus on daily consistency to build your streak');
    }
    
    if (stats.economy.balance < 1000) {
        recommendations.push('💰 Try more work commands to boost your balance');
    }
    
    if (stats.social.messagesCount < 50) {
        recommendations.push('💬 Engage more with the community to increase social stats');
    }
    
    if (stats.achievements.badgesEarned < 3) {
        recommendations.push('🏆 Complete more achievements to unlock badges');
    }
    
    if (recommendations.length === 0) {
        recommendations.push('🌟 You\'re doing great! Keep up the excellent work!');
    }
    
    return recommendations;
}