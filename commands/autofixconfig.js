const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('autofixconfig')
        .setDescription('🔧 Configure auto-fixer timing and behavior')
        .addSubcommand(subcommand =>
            subcommand
                .setName('timeout')
                .setDescription('Set command timeout duration')
                .addIntegerOption(option =>
                    option
                        .setName('seconds')
                        .setDescription('Timeout in seconds (5-30)')
                        .setRequired(true)
                        .setMinValue(5)
                        .setMaxValue(30)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('cooldown')
                .setDescription('Set fix attempt cooldown')
                .addIntegerOption(option =>
                    option
                        .setName('seconds')
                        .setDescription('Cooldown in seconds (10-120)')
                        .setRequired(true)
                        .setMinValue(10)
                        .setMaxValue(120)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('maxretries')
                .setDescription('Set maximum fix attempts')
                .addIntegerOption(option =>
                    option
                        .setName('attempts')
                        .setDescription('Maximum attempts (1-10)')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(10)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View current auto-fixer configuration')
        ),

    async execute(interaction) {
        // Check if user is bot owner or admin
        if (interaction.user.id !== process.env.OWNER_ID && !interaction.member.permissions.has('ADMINISTRATOR')) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need administrator permissions to configure auto-fixer.',
                ephemeral: true
            });
        }

        const subcommand = interaction.options.getSubcommand();
        const autoFixer = interaction.client.autoFixer;
        
        if (!autoFixer) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Auto-fix system is not available.',
                ephemeral: true
            });
        }

        switch (subcommand) {
            case 'timeout':
                await this.setTimeout(interaction, autoFixer);
                break;
            case 'cooldown':
                await this.setCooldown(interaction, autoFixer);
                break;
            case 'maxretries':
                await this.setMaxRetries(interaction, autoFixer);
                break;
            case 'view':
                await this.viewConfig(interaction, autoFixer);
                break;
        }
    },

    async setTimeout(interaction, autoFixer) {
        const seconds = interaction.options.getInteger('seconds');
        autoFixer.commandTimeout = seconds * 1000;
        
        const embed = new EmbedBuilder()
            .setTitle('⏰ Command Timeout Updated')
            .setDescription(`Commands will now timeout after **${seconds} seconds**`)
            .setColor('#57f287')
            .addFields({
                name: 'Previous Setting',
                value: `${autoFixer.commandTimeout / 1000}s`,
                inline: true
            })
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], ephemeral: true });
    },

    async setCooldown(interaction, autoFixer) {
        const seconds = interaction.options.getInteger('seconds');
        autoFixer.cooldownPeriod = seconds * 1000;
        
        const embed = new EmbedBuilder()
            .setTitle('⏳ Fix Cooldown Updated')
            .setDescription(`Fix attempts will have a **${seconds} second** cooldown`)
            .setColor('#57f287')
            .addFields({
                name: 'Previous Setting',
                value: `${autoFixer.cooldownPeriod / 1000}s`,
                inline: true
            })
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], ephemeral: true });
    },

    async setMaxRetries(interaction, autoFixer) {
        const attempts = interaction.options.getInteger('attempts');
        autoFixer.maxFixAttempts = attempts;
        
        const embed = new EmbedBuilder()
            .setTitle('🔄 Max Retries Updated')
            .setDescription(`Auto-fixer will attempt **${attempts} times** before giving up`)
            .setColor('#57f287')
            .addFields({
                name: 'Previous Setting',
                value: `${autoFixer.maxFixAttempts} attempts`,
                inline: true
            })
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], ephemeral: true });
    },

    async viewConfig(interaction, autoFixer) {
        const embed = new EmbedBuilder()
            .setTitle('⚙️ Auto-Fixer Configuration')
            .setDescription('Current auto-fixer timing and behavior settings')
            .setColor('#5865f2')
            .addFields(
                {
                    name: '⏰ Command Timeout',
                    value: `${autoFixer.commandTimeout / 1000} seconds`,
                    inline: true
                },
                {
                    name: '⏳ Fix Cooldown',
                    value: `${autoFixer.cooldownPeriod / 1000} seconds`,
                    inline: true
                },
                {
                    name: '🔄 Max Retries',
                    value: `${autoFixer.maxFixAttempts} attempts`,
                    inline: true
                },
                {
                    name: '⚡ Quick Fix Timeout',
                    value: `${autoFixer.quickFixTimeout / 1000} seconds`,
                    inline: true
                },
                {
                    name: '📊 Current Status',
                    value: `${autoFixer.fixAttempts.size} active fixes\n${autoFixer.errorLog.length} total errors`,
                    inline: true
                },
                {
                    name: '🎯 Performance Tips',
                    value: '• Lower timeout = faster detection\n• Higher cooldown = less spam\n• More retries = better recovery',
                    inline: false
                }
            )
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], ephemeral: true });
    }
};