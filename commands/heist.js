const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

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
            return await interaction.reply({
                content: '❌ Economy system is not enabled on this server.',
                ephemeral: true
            });
        }

        // Check if user has a wallet
        const wallet = await storage.getWallet(user.id);
        if (!wallet) {
            return await interaction.reply({
                content: '❌ You need to create a wallet first. Please create a verification ticket.',
                ephemeral: true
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
                return await interaction.reply({
                    content: `❌ You need to wait ${timeLeft.toFixed(1)} more seconds before using this command again.`,
                    ephemeral: true
                });
            }
        }

        interaction.client.cooldowns.set(cooldownKey, now);

        // Check if user has linked wallet
        if (!wallet || !wallet.isLinked) {
            return await interaction.reply({
                content: '❌ You need to link your Phantom wallet first to use risk commands. Use `,linkwallet` to get started.',
                ephemeral: true
            });
        }

        const tokenManager = interaction.client.tokenManager;
        const participants = interaction.options.getInteger('participants');
        
        // Calculate success probability based on participants
        const baseSuccessRate = 0.3; // 30% base success rate
        const successRate = Math.min(0.8, baseSuccessRate + (participants * 0.08)); // Max 80% with 10 participants
        
        const isSuccessful = Math.random() < successRate;
        
        if (isSuccessful) {
            // Successful heist - use USD-based reward
            const usdAmount = tokenManager.USD_REWARDS.RISK.HEIST; // $2.00
            const heistReward = tokenManager.usdToTokens(usdAmount);
            
            const reward = await tokenManager.addTokens(
                interaction.user.id,
                heistReward,
                'Heist reward',
                'heist'
            );

            if (!reward.success) {
                return await interaction.reply({
                    content: `❌ Heist failed: ${reward.error}`,
                    ephemeral: true
                });
            }

            const successEmbed = new EmbedBuilder()
                .setTitle('🎯 Heist Successful!')
                .setDescription(`You and your ${participants} accomplices pulled off the perfect heist!`)
                .addFields(
                    { name: '💰 Your Share', value: `${heistReward} Vexium`, inline: true },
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

            await interaction.reply({ embeds: [successEmbed] });
        } else {
            // Failed heist - user loses money (USD-based penalty)
            const penaltyUsd = tokenManager.USD_REWARDS.RISK.HEIST * 0.5; // $1.00 penalty
            const penalty = tokenManager.usdToTokens(penaltyUsd);
            
            const loss = await tokenManager.removeTokens(
                interaction.user.id,
                penalty,
                'Failed heist penalty',
                'penalty'
            );

            if (!loss.success) {
                return await interaction.reply({
                    content: `❌ Heist failed and you couldn't pay the penalty: ${loss.error}`,
                    ephemeral: true
                });
            }

            const failureEmbed = new EmbedBuilder()
                .setTitle('🚨 Heist Failed!')
                .setDescription(`The heist was a disaster! You and your ${participants} accomplices got caught!`)
                .addFields(
                    { name: '💸 Penalty', value: `${penalty} Vexium`, inline: true },
                    { name: '👥 Participants', value: `${participants} people`, inline: true },
                    { name: '📊 Success Rate', value: `${(successRate * 100).toFixed(1)}%`, inline: true },
                    { name: '💼 New Balance', value: `${loss.newBalance.toFixed(2)} Vexium`, inline: true }
                )
                .setColor('#ff0000')
                .setTimestamp();

            await interaction.reply({ embeds: [failureEmbed] });
        }
    }
};