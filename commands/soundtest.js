const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('soundtest')
        .setDescription('Test playful sound effects for milestones and interactions')
        .addSubcommand(subcommand =>
            subcommand
                .setName('milestone')
                .setDescription('Test milestone sound effects')
                .addStringOption(option =>
                    option.setName('type')
                        .setDescription('Type of milestone sound')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Level Up', value: 'level_up' },
                            { name: 'Achievement', value: 'achievement' },
                            { name: 'Streak', value: 'streak' },
                            { name: 'First Time', value: 'first_time' },
                            { name: 'Big Win', value: 'big_win' }
                        )))
        .addSubcommand(subcommand =>
            subcommand
                .setName('economy')
                .setDescription('Test economy sound effects')
                .addStringOption(option =>
                    option.setName('type')
                        .setDescription('Type of economy sound')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Daily Claim', value: 'daily_claim' },
                            { name: 'Work Complete', value: 'work_complete' },
                            { name: 'Bank Deposit', value: 'deposit' },
                            { name: 'Bank Withdrawal', value: 'withdrawal' },
                            { name: 'Interest Earned', value: 'interest' },
                            { name: 'Bonus Earned', value: 'bonus' }
                        )))
        .addSubcommand(subcommand =>
            subcommand
                .setName('interactive')
                .setDescription('Test interactive sound effects with buttons')),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const soundEffects = interaction.client.soundEffects;

        if (!soundEffects) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Sound effects system is not available.',
                ephemeral: true
            });
        }

        try {
            if (subcommand === 'milestone') {
                const milestoneType = interaction.options.getString('type');
                
                await SafeInteractionHandler.safeReply(interaction, {
                    content: `🎵 Playing milestone sound: **${milestoneType.replace('_', ' ').toUpperCase()}**`,
                    ephemeral: false
                });

                const milestoneDetails = {
                    'level_up': { title: 'Level Up!', description: 'You reached a new level!' },
                    'achievement': { title: 'Achievement Unlocked!', description: 'You completed a major goal!' },
                    'streak': { title: 'Streak Milestone!', description: 'Your daily streak is on fire!' },
                    'first_time': { title: 'First Time!', description: 'Welcome to a new experience!' },
                    'big_win': { title: 'BIG WIN!', description: 'You hit the jackpot!' }
                };

                await soundEffects.playMilestoneSound(interaction, milestoneType, milestoneDetails[milestoneType]);

            } else if (subcommand === 'economy') {
                const economyType = interaction.options.getString('type');
                
                await SafeInteractionHandler.safeReply(interaction, {
                    content: `💰 Playing economy sound: **${economyType.replace('_', ' ').toUpperCase()}**`,
                    ephemeral: false
                });

                const testAmount = Math.floor(Math.random() * 1000) + 100;
                await soundEffects.playEconomySound(interaction, economyType, testAmount);

            } else if (subcommand === 'interactive') {
                const embed = new EmbedBuilder()
                    .setTitle('🎵 Interactive Sound Test')
                    .setDescription('Click the buttons below to test different sound effects!')
                    .setColor('#FF6B6B')
                    .setTimestamp();

                const buttonRow = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('sound_test_click')
                            .setLabel('Button Click')
                            .setStyle(ButtonStyle.Primary)
                            .setEmoji('🔘'),
                        new ButtonBuilder()
                            .setCustomId('sound_test_success')
                            .setLabel('Success')
                            .setStyle(ButtonStyle.Success)
                            .setEmoji('✅'),
                        new ButtonBuilder()
                            .setCustomId('sound_test_error')
                            .setLabel('Error')
                            .setStyle(ButtonStyle.Danger)
                            .setEmoji('❌'),
                        new ButtonBuilder()
                            .setCustomId('sound_test_combo')
                            .setLabel('Combo!')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('🎊')
                    );

                await SafeInteractionHandler.safeReply(interaction, {
                    embeds: [embed],
                    components: [buttonRow]
                });
            }

        } catch (error) {
            console.error('Error in sound test:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while testing sound effects.',
                ephemeral: true
            });
        }
    }
};