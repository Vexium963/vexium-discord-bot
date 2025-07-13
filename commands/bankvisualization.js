const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const ChartGenerator = require('../utils/chartGenerator');
const NumberFormatter = require('../utils/numberFormatter');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('bankvisualization')
        .setDescription('View interactive bank account interest visualization with animated charts')
        .addSubcommand(subcommand =>
            subcommand
                .setName('charts')
                .setDescription('Display interactive growth charts for your bank account'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('timeline')
                .setDescription('View your interest timeline and progress'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('projections')
                .setDescription('See projected earnings and optimization strategies')),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const { storage } = require('../server/storage');
        
        try {
            await interaction.deferReply();
            
            // Get user and bank account data
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                return await interaction.editReply({
                    content: '❌ Please use `/start` to create your account first.',
                    ephemeral: true
                });
            }

            const bankAccount = await storage.getBankingAccount(user.id);
            if (!bankAccount) {
                return await interaction.editReply({
                    content: '❌ You don\'t have a bank account yet. Use `/acc` to create one.',
                    ephemeral: true
                });
            }

            const chartGenerator = new ChartGenerator();
            const currentBalance = parseFloat(bankAccount.balance) || 0;
            const depositDate = bankAccount.lastDepositDate || bankAccount.createdAt;

            // Show loading animation
            await chartGenerator.createLoadingAnimation(interaction);

            let embed;
            let buttons;

            switch (subcommand) {
                case 'charts':
                    embed = await chartGenerator.createAnimatedChartEmbed(
                        chartGenerator.chartTypes.BALANCE_GROWTH,
                        currentBalance,
                        depositDate,
                        interaction.user.id
                    );
                    buttons = chartGenerator.createChartButtons();
                    break;

                case 'timeline':
                    embed = await chartGenerator.createAnimatedChartEmbed(
                        chartGenerator.chartTypes.INTEREST_TIMELINE,
                        currentBalance,
                        depositDate,
                        interaction.user.id
                    );
                    buttons = chartGenerator.createChartButtons();
                    break;

                case 'projections':
                    embed = await chartGenerator.createAnimatedChartEmbed(
                        chartGenerator.chartTypes.PROJECTED_EARNINGS,
                        currentBalance,
                        depositDate,
                        interaction.user.id
                    );
                    buttons = chartGenerator.createChartButtons();
                    break;
            }

            // Add account summary
            const depositTime = new Date(depositDate);
            const now = new Date();
            const daysPassed = Math.floor((now - depositTime) / (1000 * 60 * 60 * 24));
            const daysRemaining = Math.max(0, 180 - daysPassed);
            const bonusAmount = currentBalance * 0.05;

            embed.addFields({
                name: '📊 Account Summary',
                value: `**Current Balance:** ${NumberFormatter.formatVexium(currentBalance)}\n` +
                       `**Days Held:** ${NumberFormatter.formatDuration(daysPassed)}\n` +
                       `**Days Until Bonus:** ${daysRemaining > 0 ? NumberFormatter.formatDuration(daysRemaining) : '✅ Eligible!'}\n` +
                       `**Potential Bonus:** ${NumberFormatter.formatVexium(bonusAmount)}`,
                inline: false
            });

            await interaction.editReply({
                embeds: [embed],
                components: [buttons]
            });

            // Award XP for using bank visualization
            if (interaction.client.progressionService) {
                await interaction.client.progressionService.awardXP(interaction.user.id, 'bank_visualization');
            }

        } catch (error) {
            console.error('Error in bank visualization:', error);
            await interaction.editReply({
                content: '❌ An error occurred while generating the visualization. Please try again.',
                ephemeral: true
            });
        }
    }
};