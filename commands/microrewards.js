const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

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
                .setDescription('You haven\'t earned any micro-interaction rewards yet!\n\nStart using commands and buttons to earn rewards.')
                .addFields(
                    { name: '💡 How to Earn', value: 'Use slash commands, click buttons, submit forms, and interact with the bot', inline: false },
                    { name: '🎁 Rewards', value: 'Earn $0.01-$1.00 in Vexium tokens for each interaction', inline: false },
                    { name: '🔥 Bonuses', value: 'Build streaks, explore commands, and engage quickly for multipliers', inline: false }
                )
                .setColor(design.colors.primary)
                .setTimestamp();
            
            return await interaction.reply({ embeds: [embed], ephemeral: true });
        }
        
        const embed = new EmbedBuilder()
            .setTitle('🎯 Your Micro-Interaction Reward Stats')
            .setDescription('Here are your interaction statistics and rewards!')
            .addFields(
                { name: '📊 Total Interactions', value: `${stats.totalInteractions.toLocaleString()}`, inline: true },
                { name: '🔥 Current Streak', value: `${stats.currentStreak}x`, inline: true },
                { name: '🎮 Commands Explored', value: `${stats.commandsExplored}`, inline: true },
                { name: '⚡ Quick Responses', value: `${stats.quickResponses}`, inline: true },
                { name: '⏱️ Last Interaction', value: `<t:${Math.floor(stats.lastInteraction / 1000)}:R>`, inline: true },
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
            .setTitle('🎯 Micro-Interaction Reward Test')
            .setDescription('Test the reward system by clicking the buttons below!\n\nEach interaction will earn you rewards based on your activity.')
            .addFields(
                { name: '🎁 Reward Types', value: 'Button Click: $0.02\nCommand: $0.03\nModal: $0.04\nSelect Menu: $0.03', inline: false },
                { name: '🔥 Multipliers', value: 'Streak Bonus: Up to 2x\nExploration: 1.3x\nQuick Response: 1.2x\nHigh Engagement: 1.4x', inline: false },
                { name: '🎯 Tiers', value: 'MICRO: $0.01-$0.05\nSMALL: $0.06-$0.15\nMEDIUM: $0.16-$0.30\nLARGE: $0.31-$0.50\nMEGA: $0.51-$1.00', inline: false }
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