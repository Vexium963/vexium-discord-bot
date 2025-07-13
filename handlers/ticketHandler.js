const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, ChannelType, PermissionFlagsBits } = require('discord.js');
const { storage } = require('../server/storage');

class TicketHandler {
    constructor(client) {
        this.client = client;
        this.ticketChannels = new Map();
    }

    async createTicket(interaction, ticketType = 'verification') {
        try {
            // Check if user already has an open ticket
            const existingTicket = await storage.getTicket(interaction.user.id);
            if (existingTicket && existingTicket.status === 'open') {
                return await interaction.reply({
                    content: '❌ You already have an open ticket.',
                    ephemeral: true
                });
            }

            // Get server configuration
            const server = await storage.getServer(interaction.guild.id);
            if (!server || !server.ticketCategoryId) {
                return await interaction.reply({
                    content: '❌ Server is not properly configured for tickets. Please contact an administrator.',
                    ephemeral: true
                });
            }

            // Create ticket channel
            const ticketChannel = await interaction.guild.channels.create({
                name: `ticket-${interaction.user.username}`,
                type: ChannelType.GuildText,
                parent: server.ticketCategoryId,
                permissionOverwrites: [
                    {
                        id: interaction.guild.id,
                        deny: [PermissionFlagsBits.ViewChannel]
                    },
                    {
                        id: interaction.user.id,
                        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
                    }
                ]
            });

            // Get or create user
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }

            // Create ticket record
            const ticket = await storage.createTicket({
                userId: user.id,
                channelId: ticketChannel.id,
                serverId: server.id,
                ticketType,
                status: 'open'
            });

            // Create initial embed
            const welcomeEmbed = new EmbedBuilder()
                .setTitle('🎫 Account Verification Ticket')
                .setDescription(`Welcome ${interaction.user.username}! This is your verification ticket.`)
                .addFields(
                    { name: 'Ticket ID', value: ticket.id.toString(), inline: true },
                    { name: 'Type', value: ticketType, inline: true },
                    { name: 'Status', value: '🟡 Open', inline: true }
                )
                .setColor('#ffff00')
                .setThumbnail(interaction.user.displayAvatarURL())
                .setTimestamp();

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
                        .setEmoji('🔒')
                );

            await ticketChannel.send({
                content: `<@${interaction.user.id}>`,
                embeds: [welcomeEmbed],
                components: [actionRow]
            });

            // Store ticket information
            this.ticketChannels.set(ticketChannel.id, {
                userId: user.id,
                ticketId: ticket.id,
                stage: 'initial'
            });

            await interaction.reply({
                content: `✅ Ticket created! Please check ${ticketChannel}`,
                ephemeral: true
            });

        } catch (error) {
            console.error('Error creating ticket:', error);
            await interaction.reply({
                content: '❌ An error occurred while creating your ticket.',
                ephemeral: true
            });
        }
    }

    async handleVerificationStart(interaction) {
        const channelId = interaction.channel.id;
        const ticketInfo = this.ticketChannels.get(channelId);

        if (!ticketInfo) {
            return await interaction.reply({
                content: '❌ Ticket information not found.',
                ephemeral: true
            });
        }

        // Create verification modal
        const verificationModal = new ModalBuilder()
            .setCustomId('verification_modal')
            .setTitle('Account Verification');

        const firstNameInput = new TextInputBuilder()
            .setCustomId('first_name')
            .setLabel('First Name')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(50)
            .setRequired(true);

        const lastNameInput = new TextInputBuilder()
            .setCustomId('last_name')
            .setLabel('Last Name')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(50)
            .setRequired(true);

        const ageInput = new TextInputBuilder()
            .setCustomId('age')
            .setLabel('Age')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(3)
            .setRequired(true);

        const genderInput = new TextInputBuilder()
            .setCustomId('gender')
            .setLabel('Gender')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(20)
            .setRequired(true);

        const raceInput = new TextInputBuilder()
            .setCustomId('race')
            .setLabel('Race/Ethnicity')
            .setStyle(TextInputStyle.Short)
            .setMaxLength(50)
            .setRequired(true);

        const firstActionRow = new ActionRowBuilder().addComponents(firstNameInput);
        const secondActionRow = new ActionRowBuilder().addComponents(lastNameInput);
        const thirdActionRow = new ActionRowBuilder().addComponents(ageInput);
        const fourthActionRow = new ActionRowBuilder().addComponents(genderInput);
        const fifthActionRow = new ActionRowBuilder().addComponents(raceInput);

        verificationModal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow, fifthActionRow);

        await interaction.showModal(verificationModal);
    }

    async handleVerificationSubmit(interaction) {
        const channelId = interaction.channel.id;
        const ticketInfo = this.ticketChannels.get(channelId);

        if (!ticketInfo) {
            return await interaction.reply({
                content: '❌ Ticket information not found.',
                ephemeral: true
            });
        }

        const firstName = interaction.fields.getTextInputValue('first_name');
        const lastName = interaction.fields.getTextInputValue('last_name');
        const age = parseInt(interaction.fields.getTextInputValue('age'));
        const gender = interaction.fields.getTextInputValue('gender');
        const race = interaction.fields.getTextInputValue('race');

        // Validate age
        if (age < 13 || age > 120) {
            return await interaction.reply({
                content: '❌ Please enter a valid age between 13 and 120.',
                ephemeral: true
            });
        }

        try {
            // Create or update profile
            const existingProfile = await storage.getProfile(ticketInfo.userId);
            if (existingProfile) {
                await storage.updateProfile(ticketInfo.userId, {
                    firstName,
                    lastName,
                    age,
                    gender,
                    race
                });
            } else {
                await storage.createProfile({
                    userId: ticketInfo.userId,
                    firstName,
                    lastName,
                    age,
                    gender,
                    race
                });
            }

            // Create wallet if doesn't exist
            const existingWallet = await storage.getWallet(ticketInfo.userId);
            if (!existingWallet) {
                await storage.createWallet({
                    userId: ticketInfo.userId,
                    vexiumBalance: '100', // Starting balance
                    isLinked: false
                });
            }

            // Update user as verified
            await storage.updateUser(ticketInfo.userId, {
                isVerified: true
            });

            // Add verified role
            const server = await storage.getServer(interaction.guild.id);
            if (server?.verificationRoleId) {
                const member = await interaction.guild.members.fetch(interaction.user.id);
                await member.roles.add(server.verificationRoleId);
            }

            const successEmbed = new EmbedBuilder()
                .setTitle('✅ Verification Complete')
                .setDescription('Your account has been successfully verified!')
                .addFields(
                    { name: 'Name', value: `${firstName} ${lastName}`, inline: true },
                    { name: 'Age', value: age.toString(), inline: true },
                    { name: 'Starting Balance', value: '100 VXM', inline: true }
                )
                .setColor('#00ff00')
                .setTimestamp();

            const closeRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('close_ticket')
                        .setLabel('Close Ticket')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('🔒')
                );

            await interaction.reply({
                embeds: [successEmbed],
                components: [closeRow]
            });

            // Update ticket stage
            this.ticketChannels.set(channelId, {
                ...ticketInfo,
                stage: 'completed'
            });

        } catch (error) {
            console.error('Error processing verification:', error);
            await interaction.reply({
                content: '❌ An error occurred during verification. Please try again.',
                ephemeral: true
            });
        }
    }

    async closeTicket(interaction) {
        const channelId = interaction.channel.id;
        const ticketInfo = this.ticketChannels.get(channelId);

        if (!ticketInfo) {
            return await interaction.reply({
                content: '❌ Ticket information not found.',
                ephemeral: true
            });
        }

        try {
            // Update ticket status
            await storage.updateTicket(channelId, {
                status: 'closed',
                closedAt: new Date()
            });

            // Send closing message
            const closingEmbed = new EmbedBuilder()
                .setTitle('🔒 Ticket Closed')
                .setDescription('This ticket has been closed. The channel will be deleted in 10 seconds.')
                .setColor('#ff0000')
                .setTimestamp();

            await interaction.reply({ embeds: [closingEmbed] });

            // Remove from cache
            this.ticketChannels.delete(channelId);

            // Delete channel after delay
            setTimeout(async () => {
                try {
                    await interaction.channel.delete();
                } catch (error) {
                    console.error('Error deleting ticket channel:', error);
                }
            }, 10000);

        } catch (error) {
            console.error('Error closing ticket:', error);
            await interaction.reply({
                content: '❌ An error occurred while closing the ticket.',
                ephemeral: true
            });
        }
    }

    async handleTicketButton(interaction) {
        const customId = interaction.customId;

        switch (customId) {
            case 'start_verification':
                await this.handleVerificationStart(interaction);
                break;
            case 'close_ticket':
                await this.closeTicket(interaction);
                break;
        }
    }

    async handleTicketModal(interaction) {
        const customId = interaction.customId;

        switch (customId) {
            case 'verification_modal':
                await this.handleVerificationSubmit(interaction);
                break;
        }
    }
}

module.exports = TicketHandler;
