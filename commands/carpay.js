const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');
const { storage } = require('../server/storage');
const CarPaymentService = require('../services/CarPaymentService');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('carpay')
        .setDescription('💳 Make a payment on your car loan'),
    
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
            const wallet = await storage.getWallet(user.id);
            const cars = await storage.getUserCars(user.id);
            
            const carsWithLoans = cars.filter(car => !car.isPaidOff);
            
            if (carsWithLoans.length === 0) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '🎉 You have no outstanding car payments! All your vehicles are paid off!',
                    ephemeral: true
                });
            }

            const balance = wallet ? parseFloat(wallet.vexiumBalance || 0) : 0;

            const embed = new EmbedBuilder()
                .setColor('#1E90FF')
                .setTitle('💳 CAR LOAN PAYMENTS')
                .setDescription(
                    `Select a vehicle below to make a payment:\n\n` +
                    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                    carsWithLoans.map(car => {
                        const daysUntilDue = Math.ceil((new Date(car.nextPaymentDue) - new Date()) / (1000 * 60 * 60 * 24));
                        const urgency = daysUntilDue <= 3 ? '⚠️ ' : '';
                        
                        return (
                            `🚗 **Vehicle ID #${car.id}**\n` +
                            `💰 Payment: ${parseFloat(car.paymentAmount).toLocaleString()} VXM\n` +
                            `📅 Due: ${urgency}<t:${Math.floor(new Date(car.nextPaymentDue).getTime() / 1000)}:R>\n` +
                            `📊 Remaining: ${car.paymentsRemaining} payments\n`
                        );
                    }).join('\n') +
                    `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                    `💰 **Your Balance:** ${balance.toLocaleString()} VXM`
                )
                .setFooter({ text: '⚠️ Late payments may result in repossession!' })
                .setTimestamp();

            const selectMenu = new StringSelectMenuBuilder()
                .setCustomId('carpay_select')
                .setPlaceholder('🚗 Choose a vehicle to pay...')
                .addOptions(
                    carsWithLoans.map(car => ({
                        label: `Vehicle #${car.id} - ${parseFloat(car.paymentAmount).toLocaleString()} VXM`,
                        description: `${car.paymentsRemaining} payments remaining`,
                        value: car.id.toString()
                    }))
                );

            const row = new ActionRowBuilder().addComponents(selectMenu);

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [embed],
                components: [row],
                ephemeral: false
            });
        } catch (error) {
            console.error('Error in carpay command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to load car payments. Please try again.',
                ephemeral: true
            });
        }
    },

    async handleSelectMenuInteraction(interaction) {
        const carId = parseInt(interaction.values[0]);
        
        try {
            const userAccount = await storage.getUserByDiscordId(interaction.user.id);
            const user = await storage.getUser(userAccount.id);
            
            const result = await CarPaymentService.makePayment(user.id, carId);
            
            if (result.isPaidOff) {
                const embed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('🎉 CONGRATULATIONS! CAR PAID OFF!')
                    .setDescription(
                        `<a:FireworkStars:1394054510216872088> **Your vehicle is now fully paid off!** <a:FireworkStars:1394054510216872088>\n\n` +
                        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                        `✅ Final payment processed successfully!\n` +
                        `🎊 You now own this vehicle outright!\n` +
                        `💎 All bonuses remain active permanently!\n\n` +
                        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
                    )
                    .setFooter({ text: 'Congratulations on becoming debt-free!' })
                    .setTimestamp();

                await SafeInteractionHandler.safeUpdate(interaction, {
                    embeds: [embed],
                    components: []
                });
            } else {
                const embed = new EmbedBuilder()
                    .setColor('#00FF00')
                    .setTitle('✅ PAYMENT SUCCESSFUL')
                    .setDescription(
                        `💳 **Payment processed successfully!**\n\n` +
                        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                        `📊 **Updated Loan Status:**\n` +
                        `• Payments Remaining: ${result.remainingPayments}\n` +
                        `• Next Payment Due: <t:${Math.floor(result.nextPaymentDue.getTime() / 1000)}:F>\n\n` +
                        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                        `Keep up the good work! 🎯`
                    )
                    .setFooter({ text: 'Thank you for your payment!' })
                    .setTimestamp();

                await SafeInteractionHandler.safeUpdate(interaction, {
                    embeds: [embed],
                    components: []
                });
            }
        } catch (error) {
            console.error('Error processing car payment:', error);
            await SafeInteractionHandler.safeUpdate(interaction, {
                content: `❌ ${error.message}`,
                embeds: [],
                components: []
            });
        }
    }
};
