const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require("../utils/safeInteraction");

module.exports = {
    data: new SlashCommandBuilder()
        .setName('steal')
        .setDescription('Attempt to steal from the marketplace')
        .addIntegerOption(option =>
            option.setName('listing_id')
                .setDescription('Listing ID to steal from')
                .setRequired(true)
        ),

    async execute(interaction) {
        // Check if user exists, create if not
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }

        // Check if economy is enabled
        const server = await storage.getServer(interaction.guild.id);
        if (!server?.economyEnabled) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Economy system is not enabled on this server.',
                ephemeral: true
            });
        }

        // Check if user has a wallet
        const wallet = await storage.getWallet(user.id);
        if (!wallet) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to create a wallet first. Please create a verification ticket.',
                ephemeral: true
            });
        }

        // Cooldown check
        if (!interaction.client.cooldowns) {
            interaction.client.cooldowns = new Map();
        }

        const cooldownKey = `${interaction.user.id}_steal`;
        const cooldownTime = 300000; // 5 minutes
        const now = Date.now();
        
        if (interaction.client.cooldowns.has(cooldownKey)) {
            const expirationTime = interaction.client.cooldowns.get(cooldownKey) + cooldownTime;
            
            if (now < expirationTime) {
                const timeLeft = (expirationTime - now) / 1000;
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ You need to wait ${timeLeft.toFixed(1)} more seconds before using this command again.`,
                    ephemeral: true
                });
            }
        }

        interaction.client.cooldowns.set(cooldownKey, now);

        // Check if user has linked wallet
        if (!wallet || !wallet.isLinked) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to link your Phantom wallet first to use risk commands. Use `,linkwallet` to get started.',
                ephemeral: true
            });
        }

        // Check if user is in jail
        const isJailed = await storage.isUserJailed(user.id);
        if (isJailed) {
            const timeRemaining = await storage.getJailTimeRemaining(user.id);
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `🔒 You are currently in jail! Time remaining: ${timeRemaining} minutes. Use \`/jail status\` to check your status or \`/jail bail\` to pay bail.`,
                ephemeral: true
            });
        }

        const tokenManager = interaction.client.tokenManager;
        const listingId = interaction.options.getInteger('listing_id');
        
        // Get marketplace listing
        const listing = await storage.getMarketplaceListing(listingId);
        if (!listing) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Marketplace listing not found.',
                ephemeral: true
            });
        }

        if (listing.status !== 'active') {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ This listing is not active.',
                ephemeral: true
            });
        }

        if (listing.sellerId === user.id) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You cannot steal from your own listing.',
                ephemeral: true
            });
        }

        // Calculate success probability (20% success rate)
        const stealSuccessRate = 0.2;
        const isStealSuccessful = Math.random() < stealSuccessRate;

        if (isStealSuccessful) {
            // Successful steal - use USD-based reward
            const usdAmount = tokenManager.USD_REWARDS.RISK.STEAL; // $0.30
            const stealReward = tokenManager.usdToTokens(usdAmount);
            
            const reward = await tokenManager.addTokens(
                interaction.user.id,
                stealReward,
                `Stolen from listing: ${listing.itemName}`,
                'steal'
            );

            if (!reward.success) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Steal failed: ${reward.error}`,
                    ephemeral: true
                });
            }

            const successEmbed = new EmbedBuilder()
                .setTitle('🥷 Steal Successful!')
                .setDescription(`You successfully stole from the marketplace!`)
                .addFields(
                    { name: '🎯 Target', value: listing.itemName, inline: true },
                    { name: '💰 Reward', value: `${stealReward} Vexium`, inline: true },
                    { name: '📊 Success Rate', value: `${(stealSuccessRate * 100)}%`, inline: true },
                    { name: '💼 New Balance', value: `${reward.newBalance.toFixed(2)} Vexium`, inline: true }
                )
                .setColor('#00ff00')
                .setTimestamp();

            if (reward.txHash && !reward.txHash.startsWith('simulated_')) {
                successEmbed.addFields({
                    name: '🔗 Transaction', 
                    value: `[View on Solscan](${reward.explorerUrl})`,
                    inline: false
                });
            }

            await SafeInteractionHandler.safeReply(interaction, { embeds: [successEmbed] });
        } else {
            // Failed steal - user gets arrested and jailed
            const penaltyUsd = tokenManager.USD_REWARDS.RISK.STEAL * 0.5; // $0.15 penalty
            const penalty = tokenManager.usdToTokens(penaltyUsd);
            
            // Calculate jail sentence (10-20 minutes for stealing)
            const sentence = Math.floor(Math.random() * 11) + 10; // 10-20 minutes
            const bailAmount = penalty * 2.5; // Bail is 2.5x the penalty
            
            const now = new Date();
            const releaseTime = new Date(now.getTime() + (sentence * 60 * 1000));
            
            // Create jail record
            await storage.createJailRecord({
                userId: user.id,
                crime: 'theft',
                sentence,
                fine: penalty,
                releaseTime,
                bailAmount
            });

            const failureEmbed = new EmbedBuilder()
                .setTitle('🚨 Steal Failed - ARRESTED!')
                .setDescription(`You were caught trying to steal from the marketplace and have been arrested!`)
                .addFields(
                    { name: '🎯 Target', value: listing.itemName, inline: true },
                    { name: '⚖️ Crime', value: 'Theft', inline: true },
                    { name: '⏰ Sentence', value: `${sentence} minutes`, inline: true },
                    { name: '💸 Fine', value: `${penalty} Vexium`, inline: true },
                    { name: '🏦 Bail Amount', value: `${bailAmount} Vexium`, inline: true },
                    { name: '📊 Success Rate', value: `${(stealSuccessRate * 100)}%`, inline: true }
                )
                .setColor('#ff0000')
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, { embeds: [failureEmbed] });
        }
    }
};