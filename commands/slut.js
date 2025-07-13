const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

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

        const cooldownKey = `${interaction.user.id}_slut`;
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
        
        const outcomes = [
            { success: true, usdAmount: 0.40, message: 'You earned money through risky activities!' },
            { success: true, usdAmount: 0.50, message: 'A generous client paid well!' },
            { success: true, usdAmount: 0.60, message: 'You hit the jackpot with premium services!' },
            { success: false, usdAmount: 0.20, message: 'You got caught and had to pay a fine!' },
            { success: false, usdAmount: 0.30, message: 'Things went wrong and you lost money!' }
        ];

        const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
        const tokenAmount = tokenManager.usdToTokens(outcome.usdAmount);
        
        let result;
        if (outcome.success) {
            result = await tokenManager.addTokens(
                interaction.user.id,
                tokenAmount,
                'Risky activity earnings',
                'risk_activity'
            );
        } else {
            result = await tokenManager.removeTokens(
                interaction.user.id,
                tokenAmount,
                'Risky activity penalty',
                'risk_penalty'
            );
        }

        if (!result.success) {
            return await interaction.reply({
                content: `❌ Activity failed: ${result.error}`,
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle(outcome.success ? '💰 Risky Activity Success' : '💸 Risky Activity Failed')
            .setDescription(outcome.message)
            .addFields(
                { name: outcome.success ? '💰 Earned' : '💸 Lost', value: `${tokenAmount} Vexium`, inline: true },
                { name: '💼 New Balance', value: `${result.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor(outcome.success ? '#00ff00' : '#ff0000')
            .setTimestamp();

        if (result.txHash && !result.txHash.startsWith('simulated_')) {
            embed.addFields({
                name: '🔗 Transaction', 
                value: `[View on Solscan](${result.explorerUrl})`,
                inline: false
            });
        }

        await interaction.reply({ embeds: [embed] });
    }
};