const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('rob')
        .setDescription('Attempt to rob another user')
        .addUserOption(option =>
            option.setName('target')
                .setDescription('User to rob')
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

        const cooldownKey = `${interaction.user.id}_rob`;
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
        const target = interaction.options.getUser('target');
        
        if (target.id === interaction.user.id) {
            return await interaction.reply({
                content: '❌ You cannot rob yourself.',
                ephemeral: true
            });
        }

        if (target.bot) {
            return await interaction.reply({
                content: '❌ You cannot rob bots.',
                ephemeral: true
            });
        }

        // Get target user balance
        const targetBalance = await tokenManager.getBalance(target.id);
        if (!targetBalance.success || !targetBalance.isLinked) {
            return await interaction.reply({
                content: '❌ Target user doesn\'t have a linked wallet.',
                ephemeral: true
            });
        }

        if (targetBalance.balance < 1) {
            return await interaction.reply({
                content: '❌ Target user has no money to rob.',
                ephemeral: true
            });
        }

        // Calculate success probability and potential gain
        const robSuccessRate = 0.6; // 60% success rate
        const isRobSuccessful = Math.random() < robSuccessRate;

        if (isRobSuccessful) {
            // Successful rob - use USD-based reward
            const usdAmount = tokenManager.USD_REWARDS.RISK.ROB; // $0.75
            const stolenAmount = Math.min(targetBalance.balance * 0.1, tokenManager.usdToTokens(usdAmount)); // Max 10% or USD equivalent
            
            // Transfer tokens from target to robber
            const transfer = await tokenManager.transferTokens(
                target.id,
                interaction.user.id,
                stolenAmount,
                `Robbery by ${interaction.user.username}`
            );

            if (!transfer.success) {
                return await interaction.reply({
                    content: `❌ Robbery failed: ${transfer.error}`,
                    ephemeral: true
                });
            }

            const successEmbed = new EmbedBuilder()
                .setTitle('🎭 Robbery Successful')
                .setDescription(`You successfully robbed ${target.username}!`)
                .addFields(
                    { name: '💰 Amount Stolen', value: `${stolenAmount} Vexium`, inline: true },
                    { name: '💼 Your New Balance', value: `${transfer.recipientBalance.toFixed(2)} Vexium`, inline: true }
                )
                .setColor('#00ff00')
                .setTimestamp();

            if (transfer.txHash && !transfer.txHash.startsWith('simulated_')) {
                successEmbed.addFields({
                    name: '🔗 Transaction', 
                    value: `[View on Solscan](${transfer.explorerUrl})`,
                    inline: false
                });
            }

            await interaction.reply({ embeds: [successEmbed] });
        } else {
            // Failed rob - user loses money (USD-based penalty)
            const penaltyUsd = tokenManager.USD_REWARDS.RISK.ROB * 0.5; // $0.375 penalty
            const penalty = tokenManager.usdToTokens(penaltyUsd);
            
            const loss = await tokenManager.removeTokens(
                interaction.user.id,
                penalty,
                'Failed robbery penalty',
                'penalty'
            );

            if (!loss.success) {
                return await interaction.reply({
                    content: `❌ Robbery failed and you couldn't pay the penalty: ${loss.error}`,
                    ephemeral: true
                });
            }

            const failureEmbed = new EmbedBuilder()
                .setTitle('🚨 Robbery Failed')
                .setDescription(`You were caught trying to rob ${target.username}!`)
                .addFields(
                    { name: '💸 Penalty', value: `${penalty} Vexium`, inline: true },
                    { name: '💼 Your New Balance', value: `${loss.newBalance.toFixed(2)} Vexium`, inline: true }
                )
                .setColor('#ff0000')
                .setTimestamp();

            await interaction.reply({ embeds: [failureEmbed] });
        }
    }
};