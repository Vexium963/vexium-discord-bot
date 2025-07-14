const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const ErrorMascot = require('../utils/errorMascot');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mascot-demo')
        .setDescription('🤖 Demonstrate the Error Mascot Guide system')
        .addStringOption(option =>
            option.setName('error-type')
                .setDescription('Choose an error type to demonstrate')
                .setRequired(false)
                .addChoices(
                    { name: '🔍 Command Not Found', value: 'COMMAND_NOT_FOUND' },
                    { name: '🔒 Insufficient Permissions', value: 'INSUFFICIENT_PERMISSIONS' },
                    { name: '⏰ Interaction Timeout', value: 'INTERACTION_TIMEOUT' },
                    { name: '👤 Missing Account', value: 'MISSING_ACCOUNT' },
                    { name: '💰 Insufficient Balance', value: 'INSUFFICIENT_BALANCE' },
                    { name: '🗄️ Database Error', value: 'DATABASE_ERROR' },
                    { name: '🚫 Rate Limited', value: 'RATE_LIMITED' },
                    { name: '🌐 Network Error', value: 'NETWORK_ERROR' },
                    { name: '📖 Onboarding Required', value: 'ONBOARDING_REQUIRED' },
                    { name: '❓ Generic Error', value: 'GENERIC_ERROR' }
                )
        ),

    async execute(interaction) {
        const errorType = interaction.options.getString('error-type');
        
        try {
            if (errorType) {
                // Demo specific error type
                await this.showSpecificError(interaction, errorType);
            } else {
                // Show main demo menu
                await this.showMainDemo(interaction);
            }
        } catch (error) {
            console.error('Error in mascot-demo command:', error);
            await interaction.reply({
                content: '❌ Error occurred while demonstrating the mascot system!',
                ephemeral: true
            });
        }
    },

    async showMainDemo(interaction) {
        const mascot = new ErrorMascot();
        
        const embed = new EmbedBuilder()
            .setTitle('🤖 Error Mascot Guide Demo')
            .setDescription('**Meet your friendly error helpers!**')
            .setColor('#5865F2')
            .addFields(
                {
                    name: '🤖 Vex - Tech Expert',
                    value: 'Commands, interactions, and technical errors',
                    inline: true
                },
                {
                    name: '💰 Penny - Financial Advisor',
                    value: 'Banking, economy, and transactions',
                    inline: true
                },
                {
                    name: '⚡ Spark - Motivator',
                    value: 'General errors and guidance',
                    inline: true
                },
                {
                    name: '🧙‍♂️ Sage - Wise Guide',
                    value: 'Permissions, setup, configuration',
                    inline: true
                },
                {
                    name: '🏃‍♂️ Dash - Problem Solver',
                    value: 'Timeout, performance, quick fixes',
                    inline: true
                },
                {
                    name: '🎯 Demo Instructions',
                    value: 'Click buttons below to see different error types in action!',
                    inline: false
                }
            )
            .setFooter({ text: 'Vexium Error Mascot System • Making errors friendly!' })
            .setTimestamp();

        const row1 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('demo_COMMAND_NOT_FOUND')
                    .setLabel('🔍 Command Not Found')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('demo_MISSING_ACCOUNT')
                    .setLabel('👤 Missing Account')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('demo_INSUFFICIENT_BALANCE')
                    .setLabel('💰 Low Balance')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('demo_DATABASE_ERROR')
                    .setLabel('🗄️ Database Error')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('demo_ONBOARDING_REQUIRED')
                    .setLabel('📖 Need Tutorial')
                    .setStyle(ButtonStyle.Secondary)
            );

        const row2 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('demo_INSUFFICIENT_PERMISSIONS')
                    .setLabel('🔒 No Permissions')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('demo_INTERACTION_TIMEOUT')
                    .setLabel('⏰ Timeout')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('demo_RATE_LIMITED')
                    .setLabel('🚫 Rate Limited')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('demo_NETWORK_ERROR')
                    .setLabel('🌐 Network Error')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('demo_GENERIC_ERROR')
                    .setLabel('❓ Generic Error')
                    .setStyle(ButtonStyle.Secondary)
            );

        await interaction.reply({ 
            embeds: [embed], 
            components: [row1, row2], 
            ephemeral: true 
        });
    },

    async showSpecificError(interaction, errorType) {
        const mascot = new ErrorMascot();
        const embed = mascot.createErrorEmbed(errorType, 'mascot-demo');
        const buttons = mascot.createHelpButtons(errorType);
        
        await interaction.reply({ 
            embeds: [embed], 
            components: [buttons], 
            ephemeral: true 
        });
    },

    // Handle button interactions for this demo
    async handleMascotDemoButton(interaction) {
        const customId = interaction.customId;
        
        if (customId.startsWith('demo_')) {
            const errorType = customId.replace('demo_', '');
            await this.showSpecificError(interaction, errorType);
        }
    }
};