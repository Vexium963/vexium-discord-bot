const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { storage } = require('../server/storage');
const { COLORS, EMOJIS } = require('../utils/constants');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('linkwallet')
        .setDescription('Link your Phantom wallet to your Vexium account')
        .addStringOption(option =>
            option.setName('address')
                .setDescription('Your Phantom wallet address (optional - can also use interactive modal)')
                .setRequired(false)),
    
    async execute(interaction) {
        try {
            // Get user
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    isVerified: false
                });
            }

            // Check if user has wallet
            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                wallet = await storage.createWallet({
                    userId: user.id,
                    balance: '0',
                    phantomAddress: null,
                    isLinked: false
                });
            }

            if (wallet.isLinked && wallet.phantomAddress) {
                const embed = new EmbedBuilder()
                    .setTitle('✅ Wallet Already Linked')
                    .setDescription('You already have a linked Phantom wallet!')
                    .addFields([
                        {
                            name: '🔗 Current Wallet',
                            value: `\`${wallet.phantomAddress}\``,
                            inline: false
                        },
                        {
                            name: '🔄 Need to Change?',
                            value: 'Use `/unlinkwallet` first, then link a new wallet',
                            inline: false
                        }
                    ])
                    .setColor(COLORS.SUCCESS)
                    .setTimestamp();

                return await SafeInteractionHandler.safeReply(interaction, {
                    embeds: [embed],
                    flags: 64
                });
            }

            // Check if address was provided as option
            const providedAddress = interaction.options.getString('address');
            if (providedAddress) {
                await this.processWalletLink(interaction, user, wallet, providedAddress);
                return;
            }

            // Show wallet linking options
            await this.showWalletLinkingOptions(interaction, user, wallet);

        } catch (error) {
            console.error('Error in linkwallet command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your wallet linking request.',
                flags: 64
            });
        }
    },

    async showWalletLinkingOptions(interaction, user, wallet) {
        const embed = new EmbedBuilder()
            .setTitle('🔗 Link Your Phantom Wallet')
            .setDescription('Connect your Phantom wallet to access premium features!')
            .addFields([
                {
                    name: '💰 Benefits of Linking',
                    value: '• Access to real token distributions\n• Enhanced security features\n• Premium command access\n• Blockchain transaction tracking',
                    inline: false
                },
                {
                    name: '🔧 How to Get Your Wallet Address',
                    value: '1. Open Phantom wallet\n2. Click your wallet name at the top\n3. Click "Copy Address"\n4. Paste it below using the button',
                    inline: false
                },
                {
                    name: '🛡️ Security Note',
                    value: 'Only your **public wallet address** is needed. Never share your private key or seed phrase!',
                    inline: false
                }
            ])
            .setColor(COLORS.VEX_BLUE)
            .setThumbnail('https://phantom.app/img/phantom-icon.png')
            .setTimestamp();

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('wallet_link_modal')
                    .setLabel('Enter Wallet Address')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🔗'),
                new ButtonBuilder()
                    .setCustomId('wallet_link_help')
                    .setLabel('Need Help?')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('❓')
            );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row]
        });
    },

    async processWalletLink(interaction, user, wallet, address) {
        // Basic validation
        if (!address || address.length < 32 || address.length > 44) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Invalid wallet address format. Phantom addresses are typically 32-44 characters long.',
                flags: 64
            });
        }

        // Check if address is already used (simplified check)
        // Note: For now we'll allow duplicate addresses since getWalletByPhantomAddress doesn't exist yet

        try {
            // Update wallet with new address
            await storage.updateWallet(user.id, {
                phantomAddress: address,
                isLinked: true
            });

            const successEmbed = new EmbedBuilder()
                .setTitle('✅ Wallet Successfully Linked!')
                .setDescription('Your Phantom wallet has been connected to your Vexium account!')
                .addFields([
                    {
                        name: '🔗 Linked Address',
                        value: `\`${address}\``,
                        inline: false
                    },
                    {
                        name: '🎉 What\'s Next?',
                        value: '• Use `/daily` to claim enhanced rewards\n• Access premium features\n• Participate in real token distributions',
                        inline: false
                    },
                    {
                        name: '💡 Pro Tip',
                        value: 'Your wallet linking unlocks advanced features throughout the bot!',
                        inline: false
                    }
                ])
                .setColor(COLORS.SUCCESS)
                .setThumbnail('https://phantom.app/img/phantom-icon.png')
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [successEmbed]
            });
            
            // Track onboarding progress for wallet linking
            if (interaction.client.onboardingService) {
                try {
                    const onboardingResult = await interaction.client.onboardingService.trackTaskCompletion(
                        interaction.user.id, 
                        'wallet_linked'
                    );
                    if (onboardingResult.success) {
                        console.log(`🎯 Onboarding wallet linking step completed for user ${interaction.user.id}`);
                    }
                } catch (trackingError) {
                    console.error('Error tracking wallet linking onboarding completion:', trackingError);
                }
            }

        } catch (error) {
            console.error('Error updating wallet:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to link wallet. Please try again or contact support.',
                flags: 64
            });
        }
    }
};