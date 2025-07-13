const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const { validatePhantomAddress } = require('../utils/validation');
const { verifyWalletOwnership } = require('../utils/security');

class WalletHandler {
    constructor(client) {
        this.client = client;
        this.linkingSessions = new Map();
    }

    async createWallet(userId, initialBalance = '0') {
        try {
            const wallet = await storage.createWallet({
                userId,
                vexiumBalance: initialBalance,
                isLinked: false
            });

            return wallet;
        } catch (error) {
            console.error('Error creating wallet:', error);
            throw error;
        }
    }

    async linkPhantomWallet(interaction) {
        try {
            // Get user
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                return await interaction.reply({
                    content: '❌ You need to be verified first. Please create a ticket.',
                    ephemeral: true
                });
            }

            // Check if user has wallet
            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                wallet = await this.createWallet(user.id);
            }

            if (wallet.isLinked) {
                return await interaction.reply({
                    content: '❌ You already have a linked Phantom wallet.',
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
                .setThumbnail('https://phantom.app/img/phantom-logo.png')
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
            this.linkingSessions.set(interaction.user.id, {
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

    async handleAddressInput(interaction, phantomAddress) {
        try {
            const session = this.linkingSessions.get(interaction.user.id);
            if (!session) {
                return await interaction.reply({
                    content: '❌ No active linking session found.',
                    ephemeral: true
                });
            }

            // Validate address format
            if (!validatePhantomAddress(phantomAddress)) {
                return await interaction.reply({
                    content: '❌ Invalid Phantom wallet address format.',
                    ephemeral: true
                });
            }

            // Check if address is already linked
            const existingWallet = await storage.getWallet(session.userId);
            if (existingWallet && existingWallet.phantomAddress === phantomAddress) {
                return await interaction.reply({
                    content: '❌ This address is already linked to your account.',
                    ephemeral: true
                });
            }

            // Generate verification message
            const verificationMessage = `Verify ownership of wallet ${phantomAddress} for Discord user ${interaction.user.username}#${interaction.user.discriminator} at ${new Date().toISOString()}`;

            // Update session
            this.linkingSessions.set(interaction.user.id, {
                ...session,
                phantomAddress,
                verificationMessage,
                stage: 'awaiting_signature'
            });

            const verificationEmbed = new EmbedBuilder()
                .setTitle('🔐 Wallet Verification')
                .setDescription('Please sign the following message in your Phantom wallet to verify ownership:')
                .addFields(
                    { name: 'Wallet Address', value: phantomAddress, inline: false },
                    { name: 'Verification Message', value: `\`\`\`${verificationMessage}\`\`\``, inline: false },
                    { name: 'Next Steps', value: 'Sign this message in Phantom, then click "Submit Signature"', inline: false }
                )
                .setColor('#9945ff')
                .setTimestamp();

            const verificationRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('submit_signature')
                        .setLabel('Submit Signature')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('✅'),
                    new ButtonBuilder()
                        .setCustomId('cancel_linking')
                        .setLabel('Cancel')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('❌')
                );

            await interaction.reply({
                embeds: [verificationEmbed],
                components: [verificationRow],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error handling address input:', error);
            await interaction.reply({
                content: '❌ An error occurred while processing the address.',
                ephemeral: true
            });
        }
    }

    async handleSignatureSubmit(interaction, signature) {
        try {
            const session = this.linkingSessions.get(interaction.user.id);
            if (!session || session.stage !== 'awaiting_signature') {
                return await interaction.reply({
                    content: '❌ No active signature verification session found.',
                    ephemeral: true
                });
            }

            // Verify signature
            const isValid = await verifyWalletOwnership(
                session.phantomAddress,
                session.verificationMessage,
                signature
            );

            if (!isValid) {
                return await interaction.reply({
                    content: '❌ Invalid signature. Please try again.',
                    ephemeral: true
                });
            }

            // Update wallet with linked address
            await storage.updateWallet(session.userId, {
                phantomAddress: session.phantomAddress,
                isLinked: true
            });

            // Clean up session
            this.linkingSessions.delete(interaction.user.id);

            const successEmbed = new EmbedBuilder()
                .setTitle('✅ Wallet Linked Successfully')
                .setDescription('Your Phantom wallet has been successfully linked!')
                .addFields(
                    { name: 'Linked Address', value: session.phantomAddress, inline: false },
                    { name: 'Status', value: '🔗 Linked and Verified', inline: true },
                    { name: 'Benefits', value: '• Enhanced security\n• Blockchain transactions\n• Cross-platform compatibility', inline: false }
                )
                .setColor('#00ff00')
                .setTimestamp();

            await interaction.reply({
                embeds: [successEmbed],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error handling signature submit:', error);
            await interaction.reply({
                content: '❌ An error occurred while verifying the signature.',
                ephemeral: true
            });
        }
    }

    async unlinkWallet(interaction) {
        try {
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                return await interaction.reply({
                    content: '❌ User not found.',
                    ephemeral: true
                });
            }

            const wallet = await storage.getWallet(user.id);
            if (!wallet || !wallet.isLinked) {
                return await interaction.reply({
                    content: '❌ No linked wallet found.',
                    ephemeral: true
                });
            }

            // Unlink wallet
            await storage.updateWallet(user.id, {
                phantomAddress: null,
                isLinked: false
            });

            const unlinkEmbed = new EmbedBuilder()
                .setTitle('🔓 Wallet Unlinked')
                .setDescription('Your Phantom wallet has been successfully unlinked.')
                .addFields(
                    { name: 'Previous Address', value: wallet.phantomAddress, inline: false },
                    { name: 'Status', value: '❌ Not Linked', inline: true },
                    { name: 'Note', value: 'Your VXM balance remains intact', inline: false }
                )
                .setColor('#ff9900')
                .setTimestamp();

            await interaction.reply({
                embeds: [unlinkEmbed],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error unlinking wallet:', error);
            await interaction.reply({
                content: '❌ An error occurred while unlinking the wallet.',
                ephemeral: true
            });
        }
    }

    async getWalletInfo(interaction) {
        try {
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                return await interaction.reply({
                    content: '❌ User not found.',
                    ephemeral: true
                });
            }

            const wallet = await storage.getWallet(user.id);
            if (!wallet) {
                return await interaction.reply({
                    content: '❌ No wallet found. Please create a verification ticket first.',
                    ephemeral: true
                });
            }

            const walletEmbed = new EmbedBuilder()
                .setTitle('💰 Wallet Information')
                .setDescription(`Wallet details for ${interaction.user.username}`)
                .addFields(
                    { name: 'VXM Balance', value: `${wallet.vexiumBalance} VXM`, inline: true },
                    { name: 'Wallet Status', value: wallet.isLinked ? '🔗 Linked' : '❌ Not Linked', inline: true },
                    { name: 'Phantom Address', value: wallet.phantomAddress || 'Not set', inline: false }
                )
                .setColor('#9945ff')
                .setThumbnail(interaction.user.displayAvatarURL())
                .setTimestamp();

            if (wallet.lastTransactionHash) {
                walletEmbed.addFields({
                    name: 'Last Transaction',
                    value: `[View on Solscan](https://solscan.io/tx/${wallet.lastTransactionHash})`,
                    inline: false
                });
            }

            await interaction.reply({
                embeds: [walletEmbed],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error getting wallet info:', error);
            await interaction.reply({
                content: '❌ An error occurred while retrieving wallet information.',
                ephemeral: true
            });
        }
    }

    async transferVXM(interaction, recipientId, amount) {
        try {
            const sender = await storage.getUserByDiscordId(interaction.user.id);
            const recipient = await storage.getUserByDiscordId(recipientId);

            if (!sender || !recipient) {
                return await interaction.reply({
                    content: '❌ User not found.',
                    ephemeral: true
                });
            }

            const senderWallet = await storage.getWallet(sender.id);
            const recipientWallet = await storage.getWallet(recipient.id);

            if (!senderWallet || !recipientWallet) {
                return await interaction.reply({
                    content: '❌ One or both users do not have wallets.',
                    ephemeral: true
                });
            }

            if (parseFloat(senderWallet.vexiumBalance) < amount) {
                return await interaction.reply({
                    content: '❌ Insufficient funds.',
                    ephemeral: true
                });
            }

            // Process transfer
            const newSenderBalance = parseFloat(senderWallet.vexiumBalance) - amount;
            const newRecipientBalance = parseFloat(recipientWallet.vexiumBalance) + amount;

            await storage.updateWallet(sender.id, {
                vexiumBalance: newSenderBalance.toString()
            });

            await storage.updateWallet(recipient.id, {
                vexiumBalance: newRecipientBalance.toString()
            });

            // Create transaction record
            await storage.createTransaction({
                fromUserId: sender.id,
                toUserId: recipient.id,
                amount: amount.toString(),
                transactionType: 'transfer',
                description: `Transfer to ${recipient.username}`,
                status: 'completed'
            });

            const transferEmbed = new EmbedBuilder()
                .setTitle('💸 Transfer Complete')
                .setDescription(`Successfully transferred ${amount} VXM`)
                .addFields(
                    { name: 'To', value: `<@${recipientId}>`, inline: true },
                    { name: 'Amount', value: `${amount} VXM`, inline: true },
                    { name: 'Your New Balance', value: `${newSenderBalance} VXM`, inline: true }
                )
                .setColor('#00ff00')
                .setTimestamp();

            await interaction.reply({
                embeds: [transferEmbed]
            });

        } catch (error) {
            console.error('Error transferring VXM:', error);
            await interaction.reply({
                content: '❌ An error occurred during the transfer.',
                ephemeral: true
            });
        }
    }

    cleanup() {
        // Clean up expired sessions
        const now = Date.now();
        for (const [userId, session] of this.linkingSessions.entries()) {
            if (now - session.createdAt > 600000) { // 10 minutes
                this.linkingSessions.delete(userId);
            }
        }
    }
}

module.exports = WalletHandler;
