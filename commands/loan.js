const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const { calculateInterest, calculateMonthlyPayment } = require('../utils/calculations');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('loan')
        .setDescription('Apply for a loan')
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Loan amount')
                .setRequired(true)
                .setMinValue(1)
        )
        .addIntegerOption(option =>
            option.setName('term')
                .setDescription('Loan term in days')
                .setRequired(true)
                .setMinValue(30)
                .setMaxValue(365)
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
        const loanAmount = interaction.options.getNumber('amount');
        const loanTerm = interaction.options.getInteger('term');

        let loanAccount = await storage.getBankingAccount(user.id);
        if (!loanAccount) {
            // Auto-create banking account
            const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
            loanAccount = await storage.createBankingAccount({
                userId: user.id,
                accountNumber,
                balance: '0',
                interestRate: '0.05',
                creditScore: 600
            });
        }

        // Check credit score
        if (loanAccount.creditScore < 500) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Your credit score is too low for a loan. Minimum required: 500',
                flags: 64
            });
        }

        // Calculate interest rate based on credit score
        const interestRate = calculateInterest(loanAccount.creditScore, loanTerm);
        const monthlyPayment = calculateMonthlyPayment(loanAmount, interestRate, loanTerm);

        const loan = await storage.createLoan({
            userId: user.id,
            amount: loanAmount.toString(),
            interestRate: interestRate.toString(),
            term: loanTerm,
            monthlyPayment: monthlyPayment.toString(),
            remainingBalance: loanAmount.toString(),
            status: 'approved',
            dueDate: new Date(Date.now() + loanTerm * 24 * 60 * 60 * 1000)
        });

        // Add real tokens to wallet (loan disbursement)
        const loanAddition = await tokenManager.addTokens(
            interaction.user.id,
            loanAmount,
            'Loan disbursement',
            'loan_disbursement'
        );

        if (!loanAddition.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Loan processing failed: ${loanAddition.error}`,
                flags: 64
            });
        }

        const loanEmbed = new EmbedBuilder()
            .setTitle('📋 Loan Approved')
            .setDescription(`Your loan application has been approved!`)
            .addFields(
                { name: 'Loan ID', value: loan.id.toString(), inline: true },
                { name: 'Amount', value: `${loanAmount} Vexium`, inline: true },
                { name: 'Interest Rate', value: `${(interestRate * 100).toFixed(2)}%`, inline: true },
                { name: 'Term', value: `${loanTerm} days`, inline: true },
                { name: 'New Wallet Balance', value: `${loanAddition.newBalance.toFixed(2)} Vexium`, inline: true },
                { name: 'Monthly Payment', value: `${monthlyPayment.toFixed(2)} Vexium`, inline: true },
                { name: 'Due Date', value: `<t:${Math.floor(loan.dueDate.getTime() / 1000)}:F>`, inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();

        if (loanAddition.txHash && !loanAddition.txHash.startsWith('simulated_')) {
            loanEmbed.addFields({
                name: '🔗 Transaction', 
                value: `[View on Solscan](${loanAddition.explorerUrl})`,
                inline: false
            });
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [loanEmbed] });
    }
};