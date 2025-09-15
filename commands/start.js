const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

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
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '✅ You already have a profile! Use `,profile view` to see your information.',
                    flags: 64
                });
            }

            // Get server info
            const server = await storage.getServer(interaction.guild.id);
            if (!server || !server.ticketCategoryId) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ The server admin needs to set up the bot first. Please contact an administrator.',
                    flags: 64
                });
            }

            // Check if user already has an open ticket
            const existingTicket = await storage.getTicket(`verification-${interaction.user.id}`);
            if (existingTicket && existingTicket.status === 'open') {
                const ticketChannel = interaction.guild.channels.cache.get(existingTicket.channelId);
                if (ticketChannel) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: `⏳ You already have an open verification ticket: ${ticketChannel}`,
                        flags: 64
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
                    {
                        id: interaction.client.user.id, // Bot permissions
                        allow: [
                            PermissionFlagsBits.ViewChannel,
                            PermissionFlagsBits.SendMessages,
                            PermissionFlagsBits.ReadMessageHistory,
                            PermissionFlagsBits.EmbedLinks,
                            PermissionFlagsBits.UseExternalEmojis,
                            PermissionFlagsBits.AddReactions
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

            // Create simple welcome embed for ticket
            const welcomeEmbed = new EmbedBuilder()
                .setTitle('🆔 Create Your Vexium Identity')
                .setDescription('Welcome to Vexium! Let\'s set up your profile in just a few steps.')
                .addFields(
                    { name: '📝 Quick Setup', value: 'We\'ll collect basic info to create your profile', inline: false },
                    { name: '🔒 Private Channel', value: 'This is your secure verification space', inline: false }
                )
                .setColor('#5865F2')
                .setThumbnail(interaction.user.displayAvatarURL())
                .setTimestamp();

            // Create simplified action button
            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('create_identity')
                        .setLabel('Get Started')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🚀')
                );

            // Check if bot has necessary permissions in the ticket channel
            const botMember = await interaction.guild.members.fetch(interaction.client.user.id);
            const permissions = ticketChannel.permissionsFor(botMember);
            
            const requiredPermissions = [
                PermissionFlagsBits.ViewChannel,
                PermissionFlagsBits.SendMessages,
                PermissionFlagsBits.EmbedLinks
            ];
            
            const missingPermissions = requiredPermissions.filter(perm => !permissions.has(perm));
            
            if (missingPermissions.length > 0) {
                // Try to fix permissions automatically
                try {
                    await ticketChannel.permissionOverwrites.edit(interaction.client.user.id, {
                        ViewChannel: true,
                        SendMessages: true,
                        ReadMessageHistory: true,
                        EmbedLinks: true,
                        UseExternalEmojis: true,
                        AddReactions: true
                    });
                    console.log(`🔧 Fixed bot permissions for ticket channel ${ticketChannel.id}`);
                } catch (permError) {
                    console.error(`❌ Failed to fix permissions for ticket channel ${ticketChannel.id}:`, permError);
                    throw new Error(`Bot lacks permissions in ticket channel (${ticketChannel.id}). Please check bot permissions.`);
                }
            }
            
            // Send welcome message to ticket channel
            await ticketChannel.send({ 
                content: `<@${interaction.user.id}>`, 
                embeds: [welcomeEmbed], 
                components: [actionRow] 
            });

            // Reply to user with ticket link
            await SafeInteractionHandler.safeReply(interaction, {
                content: `🚀 Your verification channel has been created! Continue in ${ticketChannel}`,
                flags: 64
            });

        } catch (error) {
            console.error('Error creating verification ticket:', error);
            
            // Provide specific feedback based on error type
            let errorMessage = '❌ There was an error creating your verification ticket.';
            
            if (error.message.includes('permission')) {
                errorMessage += ' The bot lacks necessary permissions. Please contact an administrator to check bot permissions in this server.';
            } else if (error.code === 50001) {
                errorMessage += ' Permission error occurred. Please ensure the bot has proper permissions.';
            } else {
                errorMessage += ' Please try again or contact an administrator.';
            }
            
            await SafeInteractionHandler.safeReply(interaction, {
                content: errorMessage,
                flags: 64
            });
        }
    }
};