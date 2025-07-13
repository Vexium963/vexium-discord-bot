const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('linkwallet')
        .setDescription('Link your Phantom wallet to your Vexium account'),
    
    async execute(interaction) {
        try {
            // Get user
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                return await interaction.reply({
                    content: '❌ You need to create your identity first. Use `,start` to begin verification.',
                    ephemeral: true
                });
            }

            // Check if user has a profile (completed identity verification)
            const profile = await storage.getProfile(user.id);
            if (!profile) {
                return await interaction.reply({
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
                return await interaction.reply({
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
                .setDescription('Welcome to your wallet linking ticket! Please follow these steps:')
                .addFields(
                    { name: '📱 Step 1', value: 'Open your Phantom wallet app or browser extension', inline: false },
                    { name: '📋 Step 2', value: 'Copy your wallet address (it starts with letters/numbers)', inline: false },
                    { name: '💬 Step 3', value: '**Just paste your wallet address directly in this channel**', inline: false },
                    { name: '✅ Step 4', value: 'I will automatically detect and link your wallet', inline: false }
                )
                .addFields(
                    { name: '⚠️ Important', value: 'Only paste your PUBLIC wallet address, never your private key or seed phrase!', inline: false },
                    { name: '🔐 Security', value: 'Your wallet address is safe to share - it\'s like your account number', inline: false },
                    { name: '📝 No Forms Needed', value: 'Just paste your address as a regular message - no dropdowns or forms required!', inline: false }
                )
                .setColor('#9945ff')
                .setTimestamp();

            const closeButton = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('close_ticket')
                        .setLabel('Close Ticket')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('🔒')
                );

            await ticketChannel.send({
                content: `<@${user.discordId}> Your wallet linking ticket has been created!`,
                embeds: [walletEmbed],
                components: [closeButton]
            });

            // Reply to user with ticket info
            await interaction.reply({
                content: `✅ Wallet linking ticket created! Please check ${ticketChannel} to link your Phantom wallet.`,
                ephemeral: true
            });

        } catch (error) {
            console.error('Error initiating wallet linking:', error);
            await interaction.reply({
                content: '❌ An error occurred while initiating wallet linking.',
                ephemeral: true
            });
        }
    }
};