const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('invest')
        .setDescription('Invest Vexium for 1.5% monthly returns (30-day minimum lock)')
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Amount to invest')
                .setRequired(true)
                .setMinValue(1)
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
        
        // Handle both slash command and prefix command
        let investmentAmount;
        if (interaction.options && interaction.options.getNumber) {
            // Slash command
            investmentAmount = interaction.options.getNumber('amount');
        } else if (interaction.args && interaction.args.length > 0) {
            // Prefix command
            investmentAmount = parseFloat(interaction.args[0]);
        }

        // Check if amount is valid
        if (!investmentAmount || investmentAmount <= 0 || isNaN(investmentAmount)) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please provide a valid investment amount greater than 0. Usage: `/invest <amount>` or `,invest <amount>`',
                ephemeral: true
            });
        }

        let investAccount = await storage.getBankingAccount(user.id);
        if (!investAccount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to create a bank account first.',
                ephemeral: true
            });
        }

        // Check if user has enough balance
        const balanceCheck = await tokenManager.hasBalance(interaction.user.id, investmentAmount);
        if (!balanceCheck.success || !balanceCheck.hasBalance) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient balance. You need ${investmentAmount} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                ephemeral: true
            });
        }

        // Investment details: 1.5% monthly returns with 30-day minimum lock
        const monthlyReturnRate = 0.015; // 1.5% per month
        const minimumLockDays = 30; // 30-day minimum lock period
        const maturityDate = new Date(Date.now() + minimumLockDays * 24 * 60 * 60 * 1000);

        // Remove tokens from wallet (investment)
        const investmentRemoval = await tokenManager.removeTokens(
            interaction.user.id,
            investmentAmount,
            'Investment',
            'investment'
        );

        if (!investmentRemoval.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Investment failed: ${investmentRemoval.error}`,
                ephemeral: true
            });
        }

        const investment = await storage.createInvestment({
            userId: user.id,
            type: 'savings',
            amount: investmentAmount.toString(),
            currentValue: investmentAmount.toString(),
            expectedReturn: monthlyReturnRate.toString(),
            maturityDate,
            status: 'active'
        });

        const investEmbed = new EmbedBuilder()
            .setTitle('📈 Investment Created')
            .setDescription(`You have invested ${investmentAmount} Vexium in a monthly investment plan`)
            .addFields(
                { name: 'Investment ID', value: investment.id.toString(), inline: true },
                { name: 'Monthly Return', value: `${(monthlyReturnRate * 100).toFixed(2)}%`, inline: true },
                { name: 'Minimum Lock Period', value: `${minimumLockDays} days`, inline: true },
                { name: 'Maturity Date', value: `<t:${Math.floor(maturityDate.getTime() / 1000)}:F>`, inline: true },
                { name: 'New Wallet Balance', value: `${investmentRemoval.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#9945ff')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [investEmbed] });
    }
};