const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('depall')
        .setDescription('Deposit all your Vexium tokens into your bank account'),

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
        
        // Get current wallet balance
        const walletBalance = await tokenManager.getBalance(interaction.user.id);
        if (!walletBalance.success || walletBalance.balance <= 0) {
            return await interaction.reply({
                content: '❌ You have no Vexium tokens to deposit.',
                ephemeral: true
            });
        }

        const depositAmount = walletBalance.balance;

        let depositAccount = await storage.getBankingAccount(user.id);
        if (!depositAccount) {
            const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
            depositAccount = await storage.createBankingAccount({
                userId: user.id,
                accountNumber,
                balance: '0',
                interestRate: '0.05',
                creditScore: 600
            });
        }

        // Remove tokens from wallet (bank deposit)
        const removal = await tokenManager.removeTokens(
            interaction.user.id,
            depositAmount,
            'Bank deposit (all funds)',
            'bank_deposit'
        );

        if (!removal.success) {
            return await interaction.reply({
                content: `❌ Deposit failed: ${removal.error}`,
                ephemeral: true
            });
        }

        // Update bank account balance
        const newBankBalanceDeposit = parseFloat(depositAccount.balance) + depositAmount;
        await storage.updateBankingAccount(user.id, {
            balance: newBankBalanceDeposit.toString()
        });

        const depositEmbed = new EmbedBuilder()
            .setTitle('💰 All Funds Deposited')
            .setDescription(`You have deposited all ${depositAmount.toFixed(2)} Vexium into your bank account.`)
            .addFields(
                { name: 'Wallet Balance', value: `${removal.newBalance.toFixed(2)} Vexium`, inline: true },
                { name: 'Bank Balance', value: `${newBankBalanceDeposit.toFixed(2)} Vexium`, inline: true },
                { name: '💡 Pro Tip', value: 'Daily withdrawal limit is 35% of your bank balance to avoid excess taxes!', inline: false }
            )
            .setColor('#00ff00')
            .setTimestamp();

        await interaction.reply({ embeds: [depositEmbed] });
    }
};