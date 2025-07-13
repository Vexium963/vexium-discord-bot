const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('loans')
        .setDescription('View your active loans'),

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

        const userLoans = await storage.getUserLoans(user.id);

        const loansEmbed = new EmbedBuilder()
            .setTitle('💳 Your Active Loans')
            .setDescription(userLoans.length === 0 ? 'You have no active loans.' : `You have ${userLoans.length} loan(s)`)
            .setColor('#ffff00')
            .setTimestamp();

        if (userLoans.length > 0) {
            for (const loan of userLoans.slice(0, 10)) {
                const interestRate = (parseFloat(loan.interestRate) * 100).toFixed(2);
                
                loansEmbed.addFields({
                    name: `Loan ID: ${loan.id}`,
                    value: `**Amount:** ${loan.amount} Vexium\n**Remaining:** ${loan.remainingBalance} Vexium\n**Interest Rate:** ${interestRate}%\n**Status:** ${loan.status}\n**Due Date:** <t:${Math.floor(loan.dueDate.getTime() / 1000)}:F>`,
                    inline: true
                });
            }
        }

        await interaction.reply({ embeds: [loansEmbed], ephemeral: true });
    }
};