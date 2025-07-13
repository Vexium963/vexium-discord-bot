const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const NumberFormatter = require('../utils/numberFormatter');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('acc')
        .setDescription('View your banking account information'),

    async execute(interaction) {
        // Check if user exists, create if not
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                isVerified: false
            });
        }

        const tokenManager = interaction.client.tokenManager;

        let bankAccount = await storage.getBankingAccount(user.id);
        
        if (!bankAccount) {
            // Create banking account
            const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
            bankAccount = await storage.createBankingAccount({
                userId: user.id,
                accountNumber,
                balance: '0',
                interestRate: '0.05',
                creditScore: 600
            });
        }

        // Get real token balance
        const tokenBalance = await tokenManager.getBalance(interaction.user.id);
        const walletBalance = tokenBalance.success ? tokenBalance.balance : 0;

        const bankEmoji = interaction.client.customEmojis?.getAnimatedEmoji('wallet_open') || '🏦';
        const coinEmoji = interaction.client.customEmojis?.getAnimatedEmoji('coin_flip') || '💰';
        const shieldEmoji = interaction.client.customEmojis?.getAnimatedEmoji('shield_protect') || '🔒';
        const chartEmoji = interaction.client.customEmojis?.getAnimatedEmoji('chart_rising') || '📊';
        
        const accountEmbed = new EmbedBuilder()
            .setTitle(`${bankEmoji} Banking Account`)
            .setDescription(`Account holder: ${interaction.user.username}`)
            .addFields(
                { name: '🏷️ Account Number', value: bankAccount.accountNumber, inline: true },
                { name: `${bankEmoji} Bank Balance`, value: `${bankAccount.balance} Vexium`, inline: true },
                { name: `${coinEmoji} Wallet Balance`, value: `${walletBalance.toFixed(2)} Vexium`, inline: true },
                { name: `${chartEmoji} Interest Rate`, value: `${(parseFloat(bankAccount.interestRate) * 100).toFixed(2)}%`, inline: true },
                { name: `${shieldEmoji} Credit Score`, value: bankAccount.creditScore.toString(), inline: true },
                { name: '💳 Account Status', value: bankAccount.isActive ? '✅ Active' : '❌ Inactive', inline: true }
            )
            .setColor('#0099ff')
            .setThumbnail(interaction.user.displayAvatarURL())
            .setTimestamp();

        await interaction.reply({ embeds: [accountEmbed], ephemeral: true });

        // Complete onboarding step if applicable
        if (interaction.client.onboardingService) {
            await interaction.client.onboardingService.completeStep(interaction.user.id, 'bank_account');
        }
    }
};