const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('microrewards')
        .setDescription('View and test the micro-interaction reward system')
        .addSubcommand(subcommand =>
            subcommand
                .setName('stats')
                .setDescription('View your micro-interaction reward statistics')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('test')
                .setDescription('Test the micro-interaction reward system')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('leaderboard')
                .setDescription('View the top micro-interaction performers')
        ),

    async execute(interaction) {
        const design = new UnifiedDesignSystem();
        const subcommand = interaction.options.getSubcommand();
        
        try {
            switch (subcommand) {
                case 'stats':
                    await this.showStats(interaction, design);
                    break;
                case 'test':
                    await this.showTest(interaction, design);
                    break;
                case 'leaderboard':
                    await this.showLeaderboard(interaction, design);
                    break;
                default:
                    await this.showStats(interaction, design);
            }
        } catch (error) {
            console.error('Error in microrewards command:', error);
            await interaction.reply({
                content: '❌ An error occurred while processing your request.',
                ephemeral: true
            });
        }
    },

    async showStats(interaction, design) {
        const rewardSystem = interaction.client.microInteractionRewardSystem;
        
        if (!rewardSystem) {
            return await interaction.reply({
                content: '❌ Micro-interaction reward system is not available.',
                ephemeral: true
            });
        }
        
        const stats = rewardSystem.getRewardStats(interaction.user.id);
        
        if (!stats) {
            const embed = new EmbedBuilder()
                .setTitle('🎯 Micro-Interaction Reward Stats')
                .setDescription('🔥 **New Minimal Streak-Based System**\n\nYou haven\'t earned any micro-interaction rewards yet!\n\nStart using commands and buttons to build your streak.')
                .addFields(
                    { name: '💡 How to Earn', value: 'Build interaction streaks by using commands and buttons consecutively', inline: false },
                    { name: '🎁 Rewards', value: 'Earn rewards only at streak milestones (10x, 20x, 30x, etc.)', inline: false },
                    { name: '🔥 No Spam', value: 'Clean, minimal system - only meaningful rewards for sustained engagement', inline: false }
                )
                .setColor(design.colors.primary)
                .setTimestamp();
            
            return await interaction.reply({ embeds: [embed], ephemeral: true });
        }
        
        const nextMilestone = Math.ceil(stats.currentStreak / 10) * 10;
        const milestoneProgress = stats.currentStreak >= 10 ? `At ${nextMilestone}x streak` : `${10 - stats.currentStreak} interactions until 10x milestone`;
        
        const embed = new EmbedBuilder()
            .setTitle('🎯 Your Micro-Interaction Streak Stats')
            .setDescription('🔥 **Minimal Streak-Based System**\n\nTrack your interaction streaks and milestone rewards!')
            .addFields(
                { name: '📊 Total Interactions', value: `${stats.totalInteractions.toLocaleString()}`, inline: true },
                { name: '🔥 Current Streak', value: `${stats.currentStreak}x`, inline: true },
                { name: '🎯 Next Milestone', value: milestoneProgress, inline: true },
                { name: '🎮 Commands Explored', value: `${stats.commandsExplored}`, inline: true },
                { name: '⚡ Quick Responses', value: `${stats.quickResponses}`, inline: true },
                { name: '🏆 Status', value: this.getStatusLevel(stats.totalInteractions), inline: true }
            )
            .setColor(design.colors.success)
            .setTimestamp();
        
        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('microrewards_refresh')
                    .setLabel('Refresh Stats')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🔄'),
                new ButtonBuilder()
                    .setCustomId('microrewards_test')
                    .setLabel('Test Reward')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🎯'),
                new ButtonBuilder()
                    .setCustomId('microrewards_leaderboard')
                    .setLabel('Leaderboard')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🏆')
            );
        
        await interaction.reply({ embeds: [embed], components: [buttons], ephemeral: true });
    },

    async showTest(interaction, design) {
        const embed = new EmbedBuilder()
            .setTitle('🎯 Micro-Interaction Streak Test')
            .setDescription('🔥 **New Minimal System - Streak-Based Rewards Only**\n\nTest the system by clicking buttons below to build your streak!\n\n**Rewards only appear at streak milestones (10x, 20x, 30x, etc.)**')
            .addFields(
                { name: '🎁 Reward System', value: 'Streak Milestone Rewards: $0.05+\nNo individual interaction rewards\nRewards scale with streak length', inline: false },
                { name: '🔥 Streak Bonuses', value: 'Exploration: 1.3x\nQuick Response: 1.2x\nHigh Engagement: 1.4x\nStreak Length: Up to 2x', inline: false },
                { name: '🎯 Clean Experience', value: 'No spam notifications\nOnly meaningful rewards\nFocus on sustained engagement', inline: false }
            )
            .setColor(design.colors.primary)
            .setTimestamp();
        
        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('test_reward_button1')
                    .setLabel('Test Button 1')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🎯'),
                new ButtonBuilder()
                    .setCustomId('test_reward_button2')
                    .setLabel('Test Button 2')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⚡'),
                new ButtonBuilder()
                    .setCustomId('test_reward_button3')
                    .setLabel('Test Button 3')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🚀'),
                new ButtonBuilder()
                    .setCustomId('test_reward_button4')
                    .setLabel('Test Button 4')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('💥')
            );
        
        await interaction.reply({ embeds: [embed], components: [buttons], ephemeral: true });
    },

    async showLeaderboard(interaction, design) {
        const rewardSystem = interaction.client.microInteractionRewardSystem;
        
        if (!rewardSystem) {
            return await interaction.reply({
                content: '❌ Micro-interaction reward system is not available.',
                ephemeral: true
            });
        }
        
        // Get top performers from the tracking system
        const topPerformers = Array.from(rewardSystem.interactionTracking.entries())
            .sort((a, b) => b[1].interactionCount - a[1].interactionCount)
            .slice(0, 10);
        
        let leaderboardText = '';
        if (topPerformers.length === 0) {
            leaderboardText = 'No data available yet. Start interacting to appear on the leaderboard!';
        } else {
            leaderboardText = topPerformers.map((entry, index) => {
                const [userId, data] = entry;
                const medals = ['🥇', '🥈', '🥉'];
                const medal = medals[index] || `${index + 1}.`;
                return `${medal} <@${userId}> - ${data.interactionCount} interactions (${data.streakCount}x streak)`;
            }).join('\n');
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 Micro-Interaction Leaderboard')
            .setDescription('Top performers in micro-interaction rewards!')
            .addFields(
                { name: '👑 Top Performers', value: leaderboardText, inline: false },
                { name: '💡 How to Rank', value: 'Use commands, click buttons, and maintain streaks to climb the leaderboard', inline: false }
            )
            .setColor(design.colors.warning)
            .setTimestamp();
        
        await interaction.reply({ embeds: [embed], ephemeral: true });
    },

    getStatusLevel(interactions) {
        if (interactions >= 1000) return '🚀 Master';
        if (interactions >= 500) return '🎯 Expert';
        if (interactions >= 100) return '⭐ Advanced';
        if (interactions >= 50) return '🌟 Intermediate';
        if (interactions >= 10) return '✨ Beginner';
        return '🎈 Newcomer';
    }
};