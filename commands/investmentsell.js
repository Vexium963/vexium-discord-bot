const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('investmentsell')
        .setDescription('Sell investment (only amounts held for 30+ days)')
        .addIntegerOption(option =>
            option.setName('id')
                .setDescription('Investment ID to sell')
                .setRequired(true)
        )
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Amount to sell (leave empty to sell all available)')
                .setRequired(false)
        ),

    async execute(interaction) {
        try {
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
            let investmentId, sellAmount;
            if (interaction.options && interaction.options.getInteger) {
                // Slash command
                investmentId = interaction.options.getInteger('id');
                sellAmount = interaction.options.getNumber('amount');
            } else if (interaction.args && interaction.args.length > 0) {
                // Prefix command
                investmentId = parseInt(interaction.args[0]);
                sellAmount = interaction.args[1] ? parseFloat(interaction.args[1]) : null;
            }

            if (!investmentId || isNaN(investmentId)) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Please provide a valid investment ID. Usage: `/investmentsell <id> [amount]` or `,investment sell <id> [amount]`',
                    ephemeral: true
                });
            }

            // Get the investment
            const investment = await storage.getInvestment(investmentId);
            if (!investment || investment.userId !== user.id) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Investment not found or you don\'t own this investment.',
                    ephemeral: true
                });
            }

            if (investment.status !== 'active') {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ This investment is not active.',
                    ephemeral: true
                });
            }

            // Check if 30 days have passed since investment creation
            const now = new Date();
            const investmentDate = new Date(investment.createdAt);
            const daysSinceInvestment = Math.floor((now - investmentDate) / (1000 * 60 * 60 * 24));

            if (daysSinceInvestment < 30) {
                const daysRemaining = 30 - daysSinceInvestment;
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Investment must be held for at least 30 days. ${daysRemaining} days remaining before you can sell.`,
                    ephemeral: true
                });
            }

            const investmentAmount = parseFloat(investment.amount);
            const currentValue = parseFloat(investment.currentValue);

            // Calculate how much can be sold (amount eligible after 30 days)
            const eligibleAmount = investmentAmount;
            
            // Determine sell amount
            if (!sellAmount) {
                sellAmount = eligibleAmount;
            } else if (sellAmount > eligibleAmount) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ You can only sell up to ${eligibleAmount.toFixed(2)} Vexium from this investment (amount held for 30+ days).`,
                    ephemeral: true
                });
            }

            // Calculate returns for the sell amount (1.5% per month)
            const monthsHeld = daysSinceInvestment / 30;
            const monthlyReturn = 0.015;
            const totalReturn = sellAmount * monthlyReturn * monthsHeld;
            const totalPayout = sellAmount + totalReturn;

            // Add tokens to wallet
            const tokenAddition = await tokenManager.addTokens(
                interaction.user.id,
                totalPayout,
                'Investment Sale',
                'investment_sale'
            );

            if (!tokenAddition.success) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Failed to process investment sale: ${tokenAddition.error}`,
                    ephemeral: true
                });
            }

            // Update investment
            const newAmount = investmentAmount - sellAmount;
            const newCurrentValue = currentValue - sellAmount;

            if (newAmount <= 0) {
                // Close investment completely
                await storage.updateInvestment(investmentId, {
                    status: 'matured',
                    amount: '0',
                    currentValue: '0'
                });
            } else {
                // Update investment with remaining amount
                await storage.updateInvestment(investmentId, {
                    amount: newAmount.toString(),
                    currentValue: newCurrentValue.toString()
                });
            }

            // Create transaction record
            await storage.createTransaction({
                fromUserId: null,
                toUserId: user.id,
                amount: totalPayout.toString(),
                type: 'investment_sale',
                description: `Investment sale - ${sellAmount.toFixed(2)} Vexium + ${totalReturn.toFixed(2)} returns`,
                status: 'completed'
            });

            const sellEmbed = new EmbedBuilder()
                .setTitle('📈 Investment Sold Successfully')
                .setDescription(`You have sold ${sellAmount.toFixed(2)} Vexium from your investment`)
                .addFields(
                    { name: 'Investment ID', value: investmentId.toString(), inline: true },
                    { name: 'Amount Sold', value: `${sellAmount.toFixed(2)} Vexium`, inline: true },
                    { name: 'Returns Earned', value: `${totalReturn.toFixed(2)} Vexium`, inline: true },
                    { name: 'Total Payout', value: `${totalPayout.toFixed(2)} Vexium`, inline: true },
                    { name: 'Days Held', value: `${daysSinceInvestment} days`, inline: true },
                    { name: 'New Wallet Balance', value: `${tokenAddition.newBalance.toFixed(2)} Vexium`, inline: true }
                )
                .setColor('#00ff00')
                .setTimestamp();

            if (newAmount > 0) {
                sellEmbed.addFields(
                    { name: 'Remaining Investment', value: `${newAmount.toFixed(2)} Vexium`, inline: true }
                );
            }

            await SafeInteractionHandler.safeReply(interaction, { embeds: [sellEmbed] });

        } catch (error) {
            console.error('Error in investmentsell command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your investment sale.',
                ephemeral: true
            });
        }
    }
};