const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('start')
        .setDescription('Start your Vexium journey by creating a verification ticket'),
    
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
                return await interaction.reply({
                    content: '⏳ You already have an open verification ticket. Please complete it first.',
                    ephemeral: true
                });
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
                subject: 'Account Verification',
                status: 'open'
            });

            // Create welcome embed
            const welcomeEmbed = new EmbedBuilder()
                .setTitle('🎫 Welcome to Vexium Verification!')
                .setDescription('Thank you for starting your Vexium journey! Please provide the following information to verify your account:')
                .addFields(
                    { name: '📋 Required Information', value: '• Full Name (First & Last)\n• Age\n• Gender\n• Race/Ethnicity\n• Location (City, State/Country)', inline: false },
                    { name: '👛 Phantom Wallet', value: 'You will also need to link your Phantom wallet for blockchain features', inline: false },
                    { name: '🔒 Privacy', value: 'Your information is kept secure and is only used for verification purposes', inline: false }
                )
                .setColor('#9945ff')
                .setTimestamp();

            // Create action buttons
            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('start_verification')
                        .setLabel('Start Verification')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('✅'),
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

            // Reply to user
            await interaction.reply({
                content: `🎫 Verification ticket created! Please continue in ${ticketChannel}`,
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