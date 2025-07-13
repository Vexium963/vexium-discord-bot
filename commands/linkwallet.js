const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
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

            // Start linking process
            const linkingEmbed = new EmbedBuilder()
                .setTitle('🔗 Link Phantom Wallet')
                .setDescription('To link your Phantom wallet, please follow these steps:')
                .addFields(
                    { name: 'Step 1', value: 'Open your Phantom wallet', inline: false },
                    { name: 'Step 2', value: 'Copy your wallet address', inline: false },
                    { name: 'Step 3', value: 'Click "Enter Address" below and paste it', inline: false },
                    { name: 'Step 4', value: 'Sign the verification message when prompted', inline: false }
                )
                .setColor('#9945ff')
                .setTimestamp();

            const linkingRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('enter_phantom_address')
                        .setLabel('Enter Address')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📝'),
                    new ButtonBuilder()
                        .setCustomId('cancel_linking')
                        .setLabel('Cancel')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('❌')
                );

            await interaction.reply({
                embeds: [linkingEmbed],
                components: [linkingRow],
                ephemeral: true
            });

            // Store linking session
            if (!interaction.client.linkingSessions) {
                interaction.client.linkingSessions = new Map();
            }
            
            interaction.client.linkingSessions.set(interaction.user.id, {
                userId: user.id,
                walletId: wallet.id,
                stage: 'awaiting_address'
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