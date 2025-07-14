const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('unlinkwallet')
        .setDescription('Unlink your Phantom wallet from your Vexium account'),
    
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

            // Check if user has wallet
            let wallet = await storage.getWallet(user.id);
            if (!wallet || !wallet.isLinked) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ You don\'t have a linked Phantom wallet to unlink.',
                    ephemeral: true
                });
            }

            // Create confirmation embed
            const confirmEmbed = new EmbedBuilder()
                .setTitle('🔓 Unlink Phantom Wallet')
                .setDescription('Are you sure you want to unlink your Phantom wallet from your Vexium account?')
                .addFields(
                    { name: '🔗 Current Wallet', value: `\`${wallet.phantomAddress}\``, inline: false },
                    { name: '💰 Current Balance', value: `${wallet.balance || '0'} Vexium`, inline: true },
                    { name: '⚠️ Warning', value: 'This action cannot be undone. You will need to link your wallet again to access blockchain features.', inline: false }
                )
                .setColor('#ff9900')
                .setTimestamp();

            const confirmButton = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('confirm_unlink_wallet')
                        .setLabel('Confirm Unlink')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('🔓'),
                    new ButtonBuilder()
                        .setCustomId('cancel_unlink_wallet')
                        .setLabel('Cancel')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('❌')
                );

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [confirmEmbed],
                components: [confirmButton],
                ephemeral: true
            });

            // Store unlinking session
            if (!interaction.client.unlinkingSessions) {
                interaction.client.unlinkingSessions = new Map();
            }
            
            interaction.client.unlinkingSessions.set(interaction.user.id, {
                userId: user.id,
                walletId: wallet.id,
                walletAddress: wallet.phantomAddress,
                timestamp: Date.now()
            });

        } catch (error) {
            console.error('Error initiating wallet unlinking:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while initiating wallet unlinking.',
                ephemeral: true
            });
        }
    }
};