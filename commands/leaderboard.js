const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const ActivityTrackingService = require('../services/ActivityTrackingService');
const TatsuDesignSystem = require('../utils/tatsuDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboard')
        .setDescription('View server leaderboards and your ranking')
        .addStringOption(option =>
            option.setName('type')
                .setDescription('Type of leaderboard to view')
                .setRequired(false)
                .addChoices(
                    { name: 'Weekly', value: 'weekly' },
                    { name: 'Monthly', value: 'monthly' },
                    { name: 'All Time', value: 'all_time' }
                )
        )
        .addStringOption(option =>
            option.setName('activity')
                .setDescription('Filter by activity type')
                .setRequired(false)
                .addChoices(
                    { name: 'All Activities', value: 'all' },
                    { name: 'Messages', value: 'messages' },
                    { name: 'Voice Time', value: 'voice_time' },
                    { name: 'Commands', value: 'commands' },
                    { name: 'Reactions', value: 'reactions' },
                    { name: 'Economy', value: 'economy' }
                )
        ),

    async execute(interaction) {
        const leaderboardType = interaction.options.getString('type') || 'weekly';
        const activityFilter = interaction.options.getString('activity') || 'all';
        
        try {
            const activityService = new ActivityTrackingService();
            
            // Get guild leaderboard
            const leaderboard = await activityService.getGuildLeaderboard(
                interaction.guild.id,
                leaderboardType,
                15 // Top 15 users
            );

            // Get user's position
            const userPosition = await activityService.getUserLeaderboardPosition(
                interaction.user.id,
                interaction.guild.id,
                leaderboardType
            );

            // Initialize Tatsu design system
            const design = new TatsuDesignSystem();
            
            // Create Tatsu-style leaderboard embed
            const embed = design.createRankingCard(
                `${this.getLeaderboardTitle(leaderboardType)} Leaderboard`,
                leaderboard.slice(0, 10).map((user, index) => ({
                    discordId: user.discordId,
                    balance: user.totalScore || 0,
                    rank: index + 1
                })),
                userPosition ? {
                    rank: userPosition.position,
                    balance: userPosition.totalScore || 0
                } : null
            )
                .setTitle(`🏆 ${this.getLeaderboardTitle(leaderboardType)} Leaderboard`)
                .setDescription(`Top performers in **${interaction.guild.name}**`)
                .setColor('#ffd700')
                .setThumbnail(interaction.guild.iconURL())
                .setTimestamp();

            // Add leaderboard entries
            if (leaderboard.length === 0) {
                embed.addFields({
                    name: 'No Data',
                    value: 'No activity data available for this period.',
                    inline: false
                });
            } else {
                let leaderboardText = '';
                
                for (let i = 0; i < Math.min(leaderboard.length, 10); i++) {
                    const entry = leaderboard[i];
                    const medal = this.getMedalEmoji(entry.rank);
                    const points = entry.totalPoints.toLocaleString();
                    
                    leaderboardText += `${medal} **${entry.rank}.** <@${entry.discordId}>\n`;
                    leaderboardText += `    ${points} points`;
                    
                    if (activityFilter !== 'all' && entry.activityBreakdown) {
                        const activityData = entry.activityBreakdown[activityFilter];
                        if (activityData) {
                            leaderboardText += ` • ${activityData.count} ${activityFilter}`;
                        }
                    }
                    
                    leaderboardText += '\n\n';
                }

                embed.addFields({
                    name: 'Rankings',
                    value: leaderboardText,
                    inline: false
                });
            }

            // Add user's position
            if (userPosition) {
                const userRank = userPosition.rank;
                const userPoints = userPosition.totalPoints.toLocaleString();
                
                embed.addFields({
                    name: 'Your Position',
                    value: `**Rank:** ${userRank}\n**Points:** ${userPoints}`,
                    inline: true
                });

                // Add activity breakdown for user
                if (userPosition.activityBreakdown) {
                    const breakdown = userPosition.activityBreakdown;
                    let breakdownText = '';
                    
                    Object.entries(breakdown).forEach(([activity, data]) => {
                        const activityName = this.getActivityDisplayName(activity);
                        breakdownText += `${activityName}: ${data.points} pts\n`;
                    });

                    if (breakdownText) {
                        embed.addFields({
                            name: 'Your Activity Breakdown',
                            value: breakdownText,
                            inline: true
                        });
                    }
                }
            } else {
                embed.addFields({
                    name: 'Your Position',
                    value: 'You are not ranked yet. Start being active to earn points!',
                    inline: true
                });
            }

            // Add points information
            embed.addFields({
                name: 'How to Earn Points',
                value: '• Messages: 2 points each\n• Voice Time: 1 point per minute\n• Commands: 5 points each\n• Reactions: 1 point each\n• Economy Activities: 10-30 points',
                inline: false
            });

            // Create navigation buttons
            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('leaderboard_weekly')
                        .setLabel('Weekly')
                        .setStyle(leaderboardType === 'weekly' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                        .setEmoji('📅'),
                    new ButtonBuilder()
                        .setCustomId('leaderboard_monthly')
                        .setLabel('Monthly')
                        .setStyle(leaderboardType === 'monthly' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                        .setEmoji('📊'),
                    new ButtonBuilder()
                        .setCustomId('leaderboard_all_time')
                        .setLabel('All Time')
                        .setStyle(leaderboardType === 'all_time' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                        .setEmoji('🌟')
                );

            const activityButtons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('leaderboard_activity_all')
                        .setLabel('All Activities')
                        .setStyle(activityFilter === 'all' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                        .setEmoji('🎯'),
                    new ButtonBuilder()
                        .setCustomId('leaderboard_activity_messages')
                        .setLabel('Messages')
                        .setStyle(activityFilter === 'messages' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                        .setEmoji('💬'),
                    new ButtonBuilder()
                        .setCustomId('leaderboard_activity_voice')
                        .setLabel('Voice')
                        .setStyle(activityFilter === 'voice_time' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                        .setEmoji('🎤'),
                    new ButtonBuilder()
                        .setCustomId('leaderboard_activity_economy')
                        .setLabel('Economy')
                        .setStyle(activityFilter === 'economy' ? ButtonStyle.Primary : ButtonStyle.Secondary)
                        .setEmoji('💰')
                );

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [embed],
                components: [buttons, activityButtons]
            });

        } catch (error) {
            console.error('Error in leaderboard command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('There was an error fetching the leaderboard. Please try again later.')
                .setColor('#ff0000');

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [errorEmbed],
                ephemeral: true
            });
        }
    },

    getLeaderboardTitle(type) {
        switch (type) {
            case 'weekly':
                return 'Weekly';
            case 'monthly':
                return 'Monthly';
            case 'all_time':
                return 'All Time';
            default:
                return 'Weekly';
        }
    },

    getMedalEmoji(rank) {
        switch (rank) {
            case 1:
                return '🥇';
            case 2:
                return '🥈';
            case 3:
                return '🥉';
            default:
                return '🏅';
        }
    },

    getActivityDisplayName(activity) {
        const displayNames = {
            messages: 'Messages',
            voice_time: 'Voice Time',
            commands: 'Commands',
            reactions: 'Reactions',
            daily_claim: 'Daily Claims',
            work: 'Work',
            investment: 'Investments',
            trade: 'Trading',
            rob: 'Robbery',
            heist: 'Heists',
            nft_mint: 'NFT Minting',
            nft_trade: 'NFT Trading'
        };

        return displayNames[activity] || activity;
    }
};