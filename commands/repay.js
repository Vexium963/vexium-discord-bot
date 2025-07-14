const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('repay')
        .setDescription('Repay an existing loan')
        .addIntegerOption(option =>
            option.setName('loan_id')
                .setDescription('Loan ID to repay')
                .setRequired(true)
        )
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Amount to repay')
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
        const loanId = interaction.options.getInteger('loan_id');
        const paymentAmount = interaction.options.getNumber('amount');

        const loan = await storage.getLoan(loanId);
        if (!loan || loan.borrowerId !== user.id) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Loan not found or you are not authorized to repay it.',
                ephemeral: true
            });
        }

        if (loan.status === 'paid') {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ This loan has already been paid off.',
                ephemeral: true
            });
        }

        // Check if user has enough balance
        const balanceCheck = await tokenManager.hasBalance(interaction.user.id, paymentAmount);
        if (!balanceCheck.success || !balanceCheck.hasBalance) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient balance. You need ${paymentAmount} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                ephemeral: true
            });
        }

        const remainingBalance = parseFloat(loan.remainingBalance);
        const actualPayment = Math.min(paymentAmount, remainingBalance);

        // Remove tokens from wallet (loan repayment)
        const repaymentRemoval = await tokenManager.removeTokens(
            interaction.user.id,
            actualPayment,
            'Loan repayment',
            'loan_repayment'
        );

        if (!repaymentRemoval.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Loan repayment failed: ${repaymentRemoval.error}`,
                ephemeral: true
            });
        }

        const newRemainingBalance = remainingBalance - actualPayment;
        const loanStatus = newRemainingBalance <= 0 ? 'paid' : 'active';

        await storage.updateLoan(loanId, {
            remainingBalance: newRemainingBalance.toString(),
            status: loanStatus
        });

        const repayEmbed = new EmbedBuilder()
            .setTitle('💳 Loan Repayment')
            .setDescription(`You have made a payment of ${actualPayment} Vexium`)
            .addFields(
                { name: 'Remaining Balance', value: `${newRemainingBalance} Vexium`, inline: true },
                { name: 'Loan Status', value: loanStatus === 'paid' ? '✅ Paid Off' : '📋 Active', inline: true },
                { name: 'Your New Balance', value: `${repaymentRemoval.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor(loanStatus === 'paid' ? '#00ff00' : '#ffff00')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [repayEmbed] });
    }
};