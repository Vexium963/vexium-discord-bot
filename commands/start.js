const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('start')
        .setDescription('Start your Vexium journey by creating your identity'),
    
    async execute(interaction) {
        try {
            // Check if user already has a profile
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }

            // Check if user already has a profile
            const existingProfile = await storage.getProfile(user.id);
            if (existingProfile) {
                return await interaction.reply({
                    content: '✅ You already have a profile! Use `,profile view` to see your information.',
                    ephemeral: true
                });
            }

            // Create identity creation embed
            const identityEmbed = new EmbedBuilder()
                .setTitle('🆔 Create Your Identity')
                .setDescription('Welcome to Vexium! Click the button below to create your identity and get verified.')
                .addFields(
                    { name: '📋 What You\'ll Need', value: '• Full Name\n• Age\n• Gender\n• Race/Ethnicity\n• Location', inline: false },
                    { name: '👛 After Identity', value: 'You can link your Phantom wallet using `,linkwallet`', inline: false },
                    { name: '🔒 Privacy', value: 'Your information is kept secure and private', inline: false }
                )
                .setColor('#9945ff')
                .setTimestamp();

            // Create action button
            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('create_identity')
                        .setLabel('Create Identity')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🆔')
                );

            // Send identity creation message
            await interaction.reply({ 
                embeds: [identityEmbed], 
                components: [actionRow],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error starting identity creation:', error);
            await interaction.reply({
                content: '❌ There was an error starting the identity creation process. Please try again.',
                ephemeral: true
            });
        }
    }
};