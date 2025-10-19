const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');
const { storage } = require('../server/storage');
const CarBonusService = require('../utils/carBonuses');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mygarage')
        .setDescription('🚗 View all your owned vehicles and their bonuses'),
    
    async execute(interaction) {
        try {
            const userAccount = await storage.getUserByDiscordId(interaction.user.id);
            if (!userAccount) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ You need to create an account first! Use `/start` to begin.',
                    ephemeral: true
                });
            }

            const user = await storage.getUser(userAccount.id);
            const cars = await storage.getUserCars(user.id);
            
            if (cars.length === 0) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '🚗 Your garage is empty! Visit `/carstore` to purchase your first vehicle!',
                    ephemeral: true
                });
            }

            const bonuses = await CarBonusService.getCarBonuses(user.id);
            const activeBonuses = await CarBonusService.getActiveBonusDisplay(user.id);

            const carsList = cars.map(car => {
                const status = car.isPaidOff ? '✅ Paid Off' : `💳 ${car.paymentsRemaining} payments left`;
                const nextPayment = car.isPaidOff ? '' : `\n📅 Next payment: <t:${Math.floor(new Date(car.nextPaymentDue).getTime() / 1000)}:R>`;
                
                return (
                    `🚗 **Vehicle #${car.id}**\n` +
                    `💰 Purchase Price: ${parseFloat(car.purchasePrice).toLocaleString()} VXM\n` +
                    `${status}${nextPayment}\n` +
                    `📅 Purchased: <t:${Math.floor(new Date(car.purchasedAt).getTime() / 1000)}:D>\n`
                );
            }).join('\n');

            const embed = new EmbedBuilder()
                .setColor('#FF6B35')
                .setTitle('🚗 MY GARAGE')
                .setDescription(
                    `<a:red_fire:1394057602681536714> **Your Vehicle Collection** <a:red_fire:1394057602681536714>\n\n` +
                    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                    `${carsList}\n` +
                    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                    `<a:Coin:1429253214917624020> **Combined Active Bonuses:**\n` +
                    `${activeBonuses}\n\n` +
                    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                    `📊 **Total Vehicles:** ${cars.length}\n` +
                    `✅ **Paid Off:** ${cars.filter(c => c.isPaidOff).length}\n` +
                    `💳 **Financing:** ${cars.filter(c => !c.isPaidOff).length}`
                )
                .setFooter({ text: '💎 Keep your payments up to date!' })
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [embed],
                ephemeral: false
            });
        } catch (error) {
            console.error('Error in mygarage command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to load your garage. Please try again.',
                ephemeral: true
            });
        }
    }
};
