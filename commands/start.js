const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');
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

            // Get server info
            const server = await storage.getServer(interaction.guild.id);
            if (!server || !server.ticketCategoryId) {
                return await interaction.reply({
                    content: '❌ The server admin needs to set up the bot first. Please contact an administrator.',
                    ephemeral: true
                });
            }

            // Check if user already has an open ticket
            const existingTicket = await storage.getTicket(`verification-${interaction.user.id}`);
            if (existingTicket && existingTicket.status === 'open') {
                const ticketChannel = interaction.guild.channels.cache.get(existingTicket.channelId);
                if (ticketChannel) {
                    return await interaction.reply({
                        content: `⏳ You already have an open verification ticket: ${ticketChannel}`,
                        ephemeral: true
                    });
                }
            }

            // Create ticket channel
            const ticketChannel = await interaction.guild.channels.create({
                name: `verification-${interaction.user.username}`,
                type: ChannelType.GuildText,
                parent: server.ticketCategoryId,
                permissionOverwrites: [
                    {
                        id: interaction.guild.id,
                        deny: [PermissionFlagsBits.ViewChannel],
                    },
                    {
                        id: interaction.user.id,
                        allow: [
                            PermissionFlagsBits.ViewChannel,
                            PermissionFlagsBits.SendMessages,
                            PermissionFlagsBits.ReadMessageHistory,
                        ],
                    },
                ],
            });

            // Create ticket record
            await storage.createTicket({
                userId: user.id,
                channelId: ticketChannel.id,
                subject: 'Identity Verification',
                status: 'open'
            });

            // Create welcome embed for ticket
            const welcomeEmbed = new EmbedBuilder()
                .setTitle('🎫 Welcome to Your Identity Verification Ticket')
                .setDescription('This is your private verification channel. Click the button below to start creating your identity.')
                .addFields(
                    { name: '📋 What You\'ll Provide', value: '• Full Name\n• Age\n• Gender\n• Race/Ethnicity\n• Location', inline: false },
                    { name: '👛 After Verification', value: 'You can link your Phantom wallet using `,linkwallet`', inline: false },
                    { name: '🔒 Privacy', value: 'This channel is private and secure', inline: false }
                )
                .setColor('#9945ff')
                .setTimestamp();

            // Create action button
            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('create_identity')
                        .setLabel('Create Your Identity')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🆔'),
                    new ButtonBuilder()
                        .setCustomId('close_ticket')
                        .setLabel('Close Ticket')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('❌')
                );

            // Send welcome message to ticket channel
            await ticketChannel.send({ 
                content: `<@${interaction.user.id}>`, 
                embeds: [welcomeEmbed], 
                components: [actionRow] 
            });

            // Reply to user with ticket link
            await interaction.reply({
                content: `🎫 Your identity verification ticket has been created! Continue in ${ticketChannel}`,
                ephemeral: true
            });

        } catch (error) {
            console.error('Error creating verification ticket:', error);
            await interaction.reply({
                content: '❌ There was an error creating your verification ticket. Please try again or contact an administrator.',
                ephemeral: true
            });
        }
    }
};