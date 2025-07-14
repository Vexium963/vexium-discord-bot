const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const AdvancedLeaderboardService = require('../services/advancedLeaderboardService');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('View comprehensive server leaderboards and your ranking')
        .addStringOption(option =>
            option.setName('category')
                .setDescription('Leaderboard category to view')
                .setRequired(false)
                .addChoices(
                    { name: 'Level Rankings', value: 'level' },
                    { name: 'Total XP', value: 'totalXp' },
                    { name: 'Daily Streaks', value: 'streak' },
                    { name: 'Prestige Levels', value: 'prestige' },
                    { name: 'Achievements', value: 'achievements' },
                    { name: 'Features Unlocked', value: 'features' }
                )
        )
        .addStringOption(option =>
            option.setName('period')
                .setDescription('Time period for rankings')
                .setRequired(false)
                .addChoices(
                    { name: 'All Time', value: 'allTime' },
                    { name: 'Monthly', value: 'monthly' },
                    { name: 'Weekly', value: 'weekly' },
                    { name: 'Daily', value: 'daily' }
                )
        )
        .addIntegerOption(option =>
            option.setName('page')
                .setDescription('Page number to view')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(10)
        ),

    async execute(interaction) {
        const category = interaction.options.getString('category') || 'level';
        const period = interaction.options.getString('period') || 'allTime';
        const page = interaction.options.getInteger('page') || 1;
        
        try {
            await SafeInteractionHandler.safeDefer(interaction);
            
            const leaderboardService = new AdvancedLeaderboardService(interaction.client);
            
            // Create leaderboard embed
            const embed = await leaderboardService.createLeaderboardEmbed(
                interaction.guild.id,
                category,
                period,
                page
            );

            // Get user's rank in this category
            const userRank = await leaderboardService.getUserRank(
                interaction.user.id,
                interaction.guild.id,
                category
            );

            // Add user's rank to embed if found
            if (userRank) {
                embed.addFields({
                    name: '📍 Your Rank',
                    value: `**#${userRank.rank}** out of ${userRank.totalUsers} users (Top ${userRank.percentile}%)\n` +
                           `${leaderboardService.formatCategoryValue(category, userRank.value)}`,
                    inline: false
                });
            }

            // Create navigation buttons
            const totalPages = Math.ceil(50 / 10); // Assuming max 50 users, 10 per page
            const actionRow = leaderboardService.createNavigationButtons(category, period, page, totalPages);

            // Add category selection menu
            const categoryMenu = new StringSelectMenuBuilder()
                .setCustomId(`leaderboard_category_select_${period}_${page}`)
                .setPlaceholder('Select leaderboard category')
                .addOptions([
                    {
                        label: 'Level Rankings',
                        description: 'Users ranked by progression level',
                        value: 'level',
                        emoji: '📊'
                    },
                    {
                        label: 'Total XP',
                        description: 'Users ranked by total experience points',
                        value: 'totalXp',
                        emoji: '⚡'
                    },
                    {
                        label: 'Daily Streaks',
                        description: 'Users ranked by daily activity streak',
                        value: 'streak',
                        emoji: '🔥'
                    },
                    {
                        label: 'Prestige Levels',
                        description: 'Users ranked by prestige level',
                        value: 'prestige',
                        emoji: '💎'
                    },
                    {
                        label: 'Achievements',
                        description: 'Users ranked by achievement count',
                        value: 'achievements',
                        emoji: '🏆'
                    },
                    {
                        label: 'Features Unlocked',
                        description: 'Users ranked by unlocked features',
                        value: 'features',
                        emoji: '🔓'
                    }
                ]);

            const selectRow = new ActionRowBuilder().addComponents(categoryMenu);
            const components = [selectRow];
            
            if (actionRow.components.length > 0) {
                components.push(actionRow);
            }

            await SafeInteractionHandler.safeFollowUp(interaction, {
                embeds: [embed],
                components: components
            });

        } catch (error) {
            console.error('Error in leaderboard command:', error);
            await SafeInteractionHandler.safeFollowUp(interaction, {
                content: 'There was an error retrieving the leaderboard. Please try again later.',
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
                    content: '🔄 Refreshing leaderboard data...',
                    ephemeral: true
                });
                
                // Refresh the leaderboard
                const leaderboardService = new AdvancedLeaderboardService(interaction.client);
                const embed = await leaderboardService.createLeaderboardEmbed(
                    interaction.guild.id,
                    'level',
                    'allTime',
                    1
                );
                
                await interaction.editReply({
                    content: '✅ Leaderboard refreshed!',
                    embeds: [embed],
                    ephemeral: true
                });
            } else if (customId.includes('category')) {
                // Handle category navigation
                const categoryEmbed = design.createInfoEmbed(
                    'Leaderboard Categories',
                    'Select which leaderboard category you want to view using the dropdown menu above.'
                );
                
                await interaction.followUp({
                    embeds: [categoryEmbed],
                    ephemeral: true
                });
            } else {
                // Generic button response
                await interaction.followUp({
                    content: '📊 Leaderboard button processed successfully!',
                    ephemeral: true
                });
            }
        } catch (error) {
            console.error('Error handling leaderboard button:', error);
            await SafeInteractionHandler.safeFollowUp(interaction, {
                content: 'There was an error processing your request.',
                ephemeral: true
            });
        }
    }
};