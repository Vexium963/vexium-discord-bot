const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('invest')
        .setDescription('Create an investment')
        .addStringOption(option =>
            option.setName('type')
                .setDescription('Investment type')
                .setRequired(true)
                .addChoices(
                    { name: 'Savings Bond', value: 'savings_bond' },
                    { name: 'Stock Fund', value: 'stock_fund' },
                    { name: 'Crypto Fund', value: 'crypto_fund' },
                    { name: 'Real Estate', value: 'real_estate' },
                    { name: 'High Risk', value: 'high_risk' }
                )
        )
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Investment amount')
                .setRequired(true)
                .setMinValue(10)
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
        const investmentType = interaction.options.getString('type');
        const investmentAmount = interaction.options.getNumber('amount');

        let investAccount = await storage.getBankingAccount(user.id);
        if (!investAccount) {
            return await interaction.reply({
                content: '❌ You need to create a bank account first.',
                ephemeral: true
            });
        }

        // Check if user has enough balance
        const balanceCheck = await tokenManager.hasBalance(interaction.user.id, investmentAmount);
        if (!balanceCheck.success || !balanceCheck.hasBalance) {
            return await interaction.reply({
                content: `❌ Insufficient balance. You need ${investmentAmount} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                ephemeral: true
            });
        }

        // Investment types with their characteristics
        const investmentTypes = {
            savings_bond: { returnRate: 0.05, risk: 'Low', duration: 90 },
            stock_fund: { returnRate: 0.08, risk: 'Medium', duration: 120 },
            crypto_fund: { returnRate: 0.12, risk: 'High', duration: 60 },
            real_estate: { returnRate: 0.10, risk: 'Medium', duration: 180 },
            high_risk: { returnRate: 0.15, risk: 'Very High', duration: 30 }
        };

        const investmentDetails = investmentTypes[investmentType];
        const maturityDate = new Date(Date.now() + investmentDetails.duration * 24 * 60 * 60 * 1000);

        // Remove tokens from wallet (investment)
        const investmentRemoval = await tokenManager.removeTokens(
            interaction.user.id,
            investmentAmount,
            'Investment',
            'investment'
        );

        if (!investmentRemoval.success) {
            return await interaction.reply({
                content: `❌ Investment failed: ${investmentRemoval.error}`,
                ephemeral: true
            });
        }

        const investment = await storage.createInvestment({
            investorId: user.id,
            investmentType,
            amount: investmentAmount.toString(),
            currentValue: investmentAmount.toString(),
            expectedReturn: investmentDetails.returnRate.toString(),
            maturityDate,
            status: 'active'
        });

        const investEmbed = new EmbedBuilder()
            .setTitle('📈 Investment Created')
            .setDescription(`You have invested ${investmentAmount} Vexium in ${investmentType}`)
            .addFields(
                { name: 'Investment ID', value: investment.id.toString(), inline: true },
                { name: 'Expected Return', value: `${(investmentDetails.returnRate * 100).toFixed(2)}%`, inline: true },
                { name: 'Risk Level', value: investmentDetails.risk, inline: true },
                { name: 'Maturity Date', value: `<t:${Math.floor(maturityDate.getTime() / 1000)}:F>`, inline: true },
                { name: 'New Wallet Balance', value: `${investmentRemoval.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#9945ff')
            .setTimestamp();

        await interaction.reply({ embeds: [investEmbed] });
    }
};