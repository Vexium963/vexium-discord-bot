const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('heist')
        .setDescription('Organize a heist with other users')
        .addIntegerOption(option =>
            option.setName('participants')
                .setDescription('Number of participants needed')
                .setRequired(true)
                .setMinValue(2)
                .setMaxValue(10)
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
                flags: 64
            });
        }

        // Check if user has a wallet
        const wallet = await storage.getWallet(user.id);
        if (!wallet) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to create a wallet first. Please create a verification ticket.',
                flags: 64
            });
        }

        // Cooldown check
        if (!interaction.client.cooldowns) {
            interaction.client.cooldowns = new Map();
        }

        const cooldownKey = `${interaction.user.id}_heist`;
        const cooldownTime = 300000; // 5 minutes
        const now = Date.now();
        
        if (interaction.client.cooldowns.has(cooldownKey)) {
            const expirationTime = interaction.client.cooldowns.get(cooldownKey) + cooldownTime;
            
            if (now < expirationTime) {
                const timeLeft = (expirationTime - now) / 1000;
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ You need to wait ${timeLeft.toFixed(1)} more seconds before using this command again.`,
                    flags: 64
                });
            }
        }

        interaction.client.cooldowns.set(cooldownKey, now);

        // Check if user has linked wallet
        if (!wallet || !wallet.isLinked) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to link your Phantom wallet first to use risk commands. Use `,linkwallet` to get started.',
                flags: 64
            });
        }

        // Check if user is in jail
        const isJailed = await storage.isUserJailed(user.id);
        if (isJailed) {
            const timeRemaining = await storage.getJailTimeRemaining(user.id);
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `🔒 You are currently in jail! Time remaining: ${timeRemaining} minutes. Use \`/jail status\` to check your status or \`/jail bail\` to pay bail.`,
                flags: 64
            });
        }

        const tokenManager = interaction.client.tokenManager;
        const participants = interaction.options.getInteger('participants');
        
        // Calculate success probability based on participants
        const baseSuccessRate = 0.3; // 30% base success rate
        const successRate = Math.min(0.8, baseSuccessRate + (participants * 0.08)); // Max 80% with 10 participants
        
        const isSuccessful = Math.random() < successRate;
        
        if (isSuccessful) {
            // Successful heist - use USD-based reward (scaled)
            const baseUsdAmount = tokenManager.BASE_USD_REWARDS.RISK.HEIST; // $2.00
            const scaledUsdAmount = tokenManager.getScaledReward(baseUsdAmount);
            
            const reward = await tokenManager.addTokens(
                interaction.user.id,
                scaledUsdAmount,
                'Heist reward',
                'heist'
            );

            if (!reward.success) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Heist failed: ${reward.error}`,
                    flags: 64
                });
            }

            const successEmbed = new EmbedBuilder()
                .setTitle('🎯 Heist Successful!')
                .setDescription(`You and your ${participants} accomplices pulled off the perfect heist!`)
                .addFields(
                    { name: '💰 Your Share', value: `${reward.netAmount} Vexium`, inline: true },
                    { name: '👥 Participants', value: `${participants} people`, inline: true },
                    { name: '📊 Success Rate', value: `${(successRate * 100).toFixed(1)}%`, inline: true },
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
            // Failed heist - user gets arrested and jailed
            const penaltyUsd = tokenManager.USD_REWARDS.RISK.HEIST * 0.5; // $1.00 penalty
            const penalty = tokenManager.usdToTokens(penaltyUsd);
            
            // Calculate jail sentence (30-60 minutes for heist - more serious crime)
            const sentence = Math.floor(Math.random() * 31) + 30; // 30-60 minutes
            const bailAmount = penalty * 4; // Bail is 4x the penalty for heist
            
            const now = new Date();
            const releaseTime = new Date(now.getTime() + (sentence * 60 * 1000));
            
            // Create jail record
            await storage.createJailRecord({
                userId: user.id,
                crime: 'heist',
                sentence,
                fine: penalty,
                releaseTime,
                bailAmount
            });

            const failureEmbed = new EmbedBuilder()
                .setTitle('🚨 Heist Failed - ARRESTED!')
                .setDescription(`The heist was a disaster! You and your ${participants} accomplices got caught and arrested!`)
                .addFields(
                    { name: '⚖️ Crime', value: 'Heist', inline: true },
                    { name: '⏰ Sentence', value: `${sentence} minutes`, inline: true },
                    { name: '💸 Fine', value: `${penalty} Vexium`, inline: true },
                    { name: '🏦 Bail Amount', value: `${bailAmount} Vexium`, inline: true },
                    { name: '👥 Participants', value: `${participants} people`, inline: true },
                    { name: '📊 Success Rate', value: `${(successRate * 100).toFixed(1)}%`, inline: true }
                )
                .setColor('#ff0000')
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, { embeds: [failureEmbed] });
        }
    }
};