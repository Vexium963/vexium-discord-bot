const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('withdraw')
        .setDescription('Withdraw Vexium from your bank account')
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Amount to withdraw')
                .setRequired(true)
                .setMinValue(0.01)
        ),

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
        const withdrawAmount = interaction.options.getNumber('amount');
        
        let withdrawAccount = await storage.getBankingAccount(user.id);
        if (!withdrawAccount) {
            return await interaction.reply({
                content: '❌ You don\'t have a bank account yet.',
                ephemeral: true
            });
        }

        const bankBalance = parseFloat(withdrawAccount.balance);
        if (bankBalance < withdrawAmount) {
            return await interaction.reply({
                content: '❌ Insufficient funds in your bank account.',
                ephemeral: true
            });
        }

        // Check daily withdrawal limit (35% of bank balance)
        const dailyLimit = bankBalance * 0.35;
        let taxAmount = 0;
        let finalWithdrawAmount = withdrawAmount;

        if (withdrawAmount > dailyLimit) {
            const excessAmount = withdrawAmount - dailyLimit;
            taxAmount = excessAmount * 0.035; // 3.5% tax on excess
            finalWithdrawAmount = withdrawAmount - taxAmount;
        }
        
        // Ensure finalWithdrawAmount is valid
        if (finalWithdrawAmount <= 0) {
            return await interaction.reply({
                content: '❌ Invalid withdrawal amount after tax calculation.',
                ephemeral: true
            });
        }

        // Update bank account balance
        const newBankBalanceWithdraw = bankBalance - withdrawAmount;
        await storage.updateBankingAccount(user.id, {
            balance: newBankBalanceWithdraw.toString()
        });

        // Add real tokens to wallet (bank withdrawal minus tax)
        const addition = await tokenManager.addTokens(
            interaction.user.id,
            finalWithdrawAmount,
            'Bank withdrawal',
            'bank_withdrawal'
        );

        if (!addition.success) {
            // Rollback bank balance
            await storage.updateBankingAccount(user.id, {
                balance: withdrawAccount.balance
            });
            return await interaction.reply({
                content: `❌ Withdrawal failed: ${addition.error}`,
                ephemeral: true
            });
        }

        const withdrawEmbed = new EmbedBuilder()
            .setTitle('💸 Withdrawal Successful')
            .setDescription(`You have withdrawn ${withdrawAmount} Vexium from your bank account.`)
            .addFields(
                { name: 'Wallet Balance', value: `${addition.newBalance.toFixed(2)} Vexium`, inline: true },
                { name: 'Bank Balance', value: `${newBankBalanceWithdraw.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#ff9900')
            .setTimestamp();

        // Add tax information if applicable
        if (taxAmount > 0) {
            withdrawEmbed.addFields(
                { name: '⚠️ Daily Limit', value: `${dailyLimit.toFixed(2)} Vexium (35% of balance)`, inline: true },
                { name: '💸 Excess Tax', value: `${taxAmount.toFixed(2)} Vexium (3.5% on excess)`, inline: true },
                { name: '📊 Net Received', value: `${finalWithdrawAmount.toFixed(2)} Vexium`, inline: true }
            );
            withdrawEmbed.setColor('#ff4444');
        }

        if (addition.txHash && !addition.txHash.startsWith('simulated_')) {
            withdrawEmbed.addFields({
                name: '🔗 Transaction', 
                value: `[View on Solscan](${addition.explorerUrl})`,
                inline: false
            });
        }

        await interaction.reply({ embeds: [withdrawEmbed] });
    }
};