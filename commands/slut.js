const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('slut')
        .setDescription('Engage in risky activity for money'),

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

        const cooldownKey = `${interaction.user.id}_slut`;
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
        
        const outcomes = [
            { success: true, usdAmount: 0.40, message: 'You earned money through risky activities!' },
            { success: true, usdAmount: 0.50, message: 'A generous client paid well!' },
            { success: true, usdAmount: 0.60, message: 'You hit the jackpot with premium services!' },
            { success: false, usdAmount: 0.20, message: 'You got caught and arrested!', jail: true },
            { success: false, usdAmount: 0.30, message: 'Police raided and you got arrested!', jail: true }
        ];

        const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
        const tokenAmount = tokenManager.usdToTokens(outcome.usdAmount);
        
        if (outcome.success) {
            const result = await tokenManager.addTokens(
                interaction.user.id,
                tokenAmount,
                'Risky activity earnings',
                'risk_activity'
            );

            if (!result.success) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Activity failed: ${result.error}`,
                    ephemeral: true
                });
            }

            const embed = new EmbedBuilder()
                .setTitle('💰 Risky Activity Success')
                .setDescription(outcome.message)
                .addFields(
                    { name: '💰 Earned', value: `${tokenAmount} Vexium`, inline: true },
                    { name: '💼 New Balance', value: `${result.newBalance.toFixed(2)} Vexium`, inline: true }
                )
                .setColor('#00ff00')
                .setTimestamp();

            if (result.txHash && !result.txHash.startsWith('simulated_')) {
                embed.addFields({
                    name: '🔗 Transaction', 
                    value: `[View on Solscan](${result.explorerUrl})`,
                    inline: false
                });
            }

            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        } else if (outcome.jail) {
            // User gets arrested and jailed
            const sentence = Math.floor(Math.random() * 11) + 10; // 10-20 minutes
            const bailAmount = tokenAmount * 2; // Bail is 2x the penalty
            
            const now = new Date();
            const releaseTime = new Date(now.getTime() + (sentence * 60 * 1000));
            
            // Create jail record
            await storage.createJailRecord({
                userId: user.id,
                crime: 'prostitution',
                sentence,
                fine: tokenAmount,
                releaseTime,
                bailAmount
            });

            const embed = new EmbedBuilder()
                .setTitle('🚨 ARRESTED!')
                .setDescription(outcome.message)
                .addFields(
                    { name: '⚖️ Crime', value: 'Prostitution', inline: true },
                    { name: '⏰ Sentence', value: `${sentence} minutes`, inline: true },
                    { name: '💸 Fine', value: `${tokenAmount} Vexium`, inline: true },
                    { name: '🏦 Bail Amount', value: `${bailAmount} Vexium`, inline: true }
                )
                .setColor('#ff0000')
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        }
    }
};