const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('linkwallet')
        .setDescription('Link your Phantom wallet to your Vexium account'),
    
    async execute(interaction) {
        try {
            // Get user
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ You need to create your identity first. Use `,start` to begin verification.',
                    ephemeral: true
                });
            }

            // Check if user has a profile (completed identity verification)
            const profile = await storage.getProfile(user.id);
            if (!profile) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ You need to complete identity verification first. Use `,start` to create your identity.',
                    ephemeral: true
                });
            }

            // Check if user has wallet
            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                // Create wallet if it doesn't exist
                wallet = await storage.createWallet({
                    userId: user.id,
                    balance: '0',
                    phantomAddress: null,
                    isLinked: false
                });
            }

            if (wallet.isLinked) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ You already have a linked Phantom wallet: \`${wallet.phantomAddress}\``,
                    ephemeral: true
                });
            }

            // Create wallet linking ticket
            const guild = interaction.guild;
            const member = interaction.member;
            
            // Create ticket channel
            const ticketChannel = await guild.channels.create({
                name: `wallet-${user.username}-${Date.now()}`,
                type: ChannelType.GuildText,
                parent: null,
                permissionOverwrites: [
                    {
                        id: guild.id,
                        deny: [PermissionFlagsBits.ViewChannel]
                    },
                    {
                        id: member.id,
                        allow: [
                            PermissionFlagsBits.ViewChannel,
                            PermissionFlagsBits.SendMessages,
                            PermissionFlagsBits.ReadMessageHistory
                        ]
                    }
                ]
            });

            // Create ticket in database
            await storage.createTicket({
                channelId: ticketChannel.id,
                userId: user.id,
                guildId: guild.id,
                type: 'wallet_linking',
                status: 'open'
            });

            // Send wallet linking instructions in ticket
            const walletEmbed = new EmbedBuilder()
                .setTitle('🔗 Wallet Linking')
                .setDescription('Welcome to your wallet linking ticket! Please select an option below:')
                .addFields(
                    { name: '📱 Option 1: Use Menu Below', value: 'Click the "Link Wallet" button below to enter your wallet address', inline: false },
                    { name: '💬 Option 2: Direct Message', value: 'Or simply paste your wallet address directly in this channel', inline: false },
                    { name: '⚠️ Important', value: 'Only share your PUBLIC wallet address, never your private key or seed phrase!', inline: false },
                    { name: '🔐 Security', value: 'Your wallet address is safe to share - it\'s like your account number', inline: false }
                )
                .setColor('#9945ff')
                .setTimestamp();

            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('link_wallet_button')
                        .setLabel('Link Wallet')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🔗'),
                    new ButtonBuilder()
                        .setCustomId('close_ticket')
                        .setLabel('Close Ticket')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('🔒')
                );

            await ticketChannel.send({
                content: `<@${user.discordId}> Your wallet linking ticket has been created!`,
                embeds: [walletEmbed],
                components: [actionRow]
            });

            // Reply to user with ticket info
            await SafeInteractionHandler.safeReply(interaction, {
                content: `✅ Wallet linking ticket created! Please check ${ticketChannel} to link your Phantom wallet.`,
                ephemeral: true
            });

        } catch (error) {
            console.error('Error initiating wallet linking:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while initiating wallet linking.',
                ephemeral: true
            });
        }
    }
};