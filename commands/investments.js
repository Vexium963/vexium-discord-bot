const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('investments')
        .setDescription('View your active investments'),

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

        const userInvestments = await storage.getUserInvestments(user.id);

        const investmentsEmbed = new EmbedBuilder()
            .setTitle('📈 Your Active Investments')
            .setDescription(userInvestments.length === 0 ? 'You have no active investments.' : `You have ${userInvestments.length} investment(s)`)
            .setColor('#9945ff')
            .setTimestamp();

        if (userInvestments.length > 0) {
            for (const investment of userInvestments.slice(0, 10)) {
                const expectedReturn = (parseFloat(investment.expectedReturn) * 100).toFixed(2);
                const currentValue = parseFloat(investment.currentValue);
                const profit = currentValue - parseFloat(investment.amount);
                
                investmentsEmbed.addFields({
                    name: `${investment.investmentType} (ID: ${investment.id})`,
                    value: `**Amount:** ${investment.amount} Vexium\n**Current Value:** ${currentValue} Vexium\n**Profit/Loss:** ${profit >= 0 ? '+' : ''}${profit.toFixed(2)} Vexium\n**Expected Return:** ${expectedReturn}%`,
                    inline: true
                });
            }
        }

        await interaction.reply({ embeds: [investmentsEmbed], ephemeral: true });
    }
};