const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('launder')
        .setDescription('Launder money to hide illegal gains')
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Amount to launder')
                .setRequired(true)
                .setMinValue(1)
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

        const cooldownKey = `${interaction.user.id}_launder`;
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
        const amount = interaction.options.getNumber('amount');
        
        // 15% chance of getting caught while laundering
        const caughtChance = 0.15;
        const isCaught = Math.random() < caughtChance;
        
        if (isCaught) {
            // User gets arrested for money laundering
            const sentence = Math.floor(Math.random() * 21) + 20; // 20-40 minutes
            const fine = amount * 0.5; // Fine is 50% of amount being laundered
            const bailAmount = fine * 3; // Bail is 3x the fine
            
            const now = new Date();
            const releaseTime = new Date(now.getTime() + (sentence * 60 * 1000));
            
            // Create jail record
            await storage.createJailRecord({
                userId: user.id,
                crime: 'money_laundering',
                sentence,
                fine,
                releaseTime,
                bailAmount
            });

            const arrestEmbed = new EmbedBuilder()
                .setTitle('🚨 MONEY LAUNDERING BUST - ARRESTED!')
                .setDescription(`You were caught laundering money and have been arrested!`)
                .addFields(
                    { name: '⚖️ Crime', value: 'Money Laundering', inline: true },
                    { name: '⏰ Sentence', value: `${sentence} minutes`, inline: true },
                    { name: '💸 Fine', value: `${fine} Vexium`, inline: true },
                    { name: '🏦 Bail Amount', value: `${bailAmount} Vexium`, inline: true },
                    { name: '💰 Amount Being Laundered', value: `${amount} Vexium`, inline: true }
                )
                .setColor('#ff0000')
                .setTimestamp();

            return await SafeInteractionHandler.safeReply(interaction, { embeds: [arrestEmbed] });
        }
        
        // Calculate laundering fee (10-20% of amount)
        const feePercent = 0.1 + (Math.random() * 0.1); // 10-20%
        const fee = Math.floor(amount * feePercent);
        const laundered = amount - fee;

        const removal = await tokenManager.removeTokens(
            interaction.user.id,
            amount,
            'Money laundering - dirty money',
            'laundering'
        );

        if (!removal.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Laundering failed: ${removal.error}`,
                ephemeral: true
            });
        }

        const addition = await tokenManager.addTokens(
            interaction.user.id,
            laundered,
            'Money laundering - clean money',
            'laundering'
        );

        if (!addition.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Laundering failed: ${addition.error}`,
                ephemeral: true
            });
        }

        const launderEmbed = new EmbedBuilder()
            .setTitle('🧽 Money Laundered')
            .setDescription('Your dirty money has been cleaned!')
            .addFields(
                { name: '💰 Original Amount', value: `${amount} Vexium`, inline: true },
                { name: '💸 Laundering Fee', value: `${fee} Vexium`, inline: true },
                { name: '✨ Clean Money', value: `${laundered} Vexium`, inline: true },
                { name: '💼 New Balance', value: `${addition.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#4a90e2')
            .setTimestamp();

        if (addition.txHash && !addition.txHash.startsWith('simulated_')) {
            launderEmbed.addFields({
                name: '🔗 Transaction', 
                value: `[View on Solscan](${addition.explorerUrl})`,
                inline: false
            });
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [launderEmbed] });
    }
};