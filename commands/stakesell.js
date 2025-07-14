const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stakesell')
        .setDescription('Sell stake (only amounts held for 365+ days)')
        .addIntegerOption(option =>
            option.setName('id')
                .setDescription('Stake ID to sell')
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
            let stakeId, sellAmount;
            if (interaction.options && interaction.options.getInteger) {
                // Slash command
                stakeId = interaction.options.getInteger('id');
                sellAmount = interaction.options.getNumber('amount');
            } else if (interaction.args && interaction.args.length > 0) {
                // Prefix command
                stakeId = parseInt(interaction.args[0]);
                sellAmount = interaction.args[1] ? parseFloat(interaction.args[1]) : null;
            }

            if (!stakeId || isNaN(stakeId)) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Please provide a valid stake ID. Usage: `/stakesell <id> [amount]` or `,stake sell <id> [amount]`',
                    ephemeral: true
                });
            }

            // Get the stake (stored as investment with type 'staking')
            const stake = await storage.getInvestment(stakeId);
            if (!stake || stake.userId !== user.id || stake.type !== 'staking') {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Stake not found or you don\'t own this stake.',
                    ephemeral: true
                });
            }

            if (stake.status !== 'active') {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ This stake is not active.',
                    ephemeral: true
                });
            }

            // Check if 365 days have passed since stake creation
            const now = new Date();
            const stakeDate = new Date(stake.createdAt);
            const daysSinceStake = Math.floor((now - stakeDate) / (1000 * 60 * 60 * 24));

            if (daysSinceStake < 365) {
                const daysRemaining = 365 - daysSinceStake;
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Stake must be held for at least 365 days. ${daysRemaining} days remaining before you can sell.`,
                    ephemeral: true
                });
            }

            const stakeAmount = parseFloat(stake.amount);
            const currentValue = parseFloat(stake.currentValue);

            // Calculate how much can be sold (amount eligible after 365 days)
            const eligibleAmount = stakeAmount;
            
            // Determine sell amount
            if (!sellAmount) {
                sellAmount = eligibleAmount;
            } else if (sellAmount > eligibleAmount) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ You can only sell up to ${eligibleAmount.toFixed(2)} Vexium from this stake (amount held for 365+ days).`,
                    ephemeral: true
                });
            }

            // Calculate returns for the sell amount (10% per year)
            const yearsHeld = daysSinceStake / 365;
            const yearlyReturn = 0.10;
            const totalReturn = sellAmount * yearlyReturn * yearsHeld;
            const totalPayout = sellAmount + totalReturn;

            // Add tokens to wallet
            const tokenAddition = await tokenManager.addTokens(
                interaction.user.id,
                totalPayout,
                'Stake Sale',
                'stake_sale'
            );

            if (!tokenAddition.success) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Failed to process stake sale: ${tokenAddition.error}`,
                    ephemeral: true
                });
            }

            // Update stake
            const newAmount = stakeAmount - sellAmount;
            const newCurrentValue = currentValue - sellAmount;

            if (newAmount <= 0) {
                // Close stake completely
                await storage.updateInvestment(stakeId, {
                    status: 'matured',
                    amount: '0',
                    currentValue: '0'
                });
            } else {
                // Update stake with remaining amount
                await storage.updateInvestment(stakeId, {
                    amount: newAmount.toString(),
                    currentValue: newCurrentValue.toString()
                });
            }

            // Create transaction record
            await storage.createTransaction({
                fromUserId: null,
                toUserId: user.id,
                amount: totalPayout.toString(),
                type: 'stake_sale',
                description: `Stake sale - ${sellAmount.toFixed(2)} Vexium + ${totalReturn.toFixed(2)} returns`,
                status: 'completed'
            });

            const sellEmbed = new EmbedBuilder()
                .setTitle('🔒 Stake Sold Successfully')
                .setDescription(`You have sold ${sellAmount.toFixed(2)} Vexium from your stake`)
                .addFields(
                    { name: 'Stake ID', value: stakeId.toString(), inline: true },
                    { name: 'Amount Sold', value: `${sellAmount.toFixed(2)} Vexium`, inline: true },
                    { name: 'Returns Earned', value: `${totalReturn.toFixed(2)} Vexium`, inline: true },
                    { name: 'Total Payout', value: `${totalPayout.toFixed(2)} Vexium`, inline: true },
                    { name: 'Days Held', value: `${daysSinceStake} days`, inline: true },
                    { name: 'New Wallet Balance', value: `${tokenAddition.newBalance.toFixed(2)} Vexium`, inline: true }
                )
                .setColor('#9945ff')
                .setTimestamp();

            if (newAmount > 0) {
                sellEmbed.addFields(
                    { name: 'Remaining Stake', value: `${newAmount.toFixed(2)} Vexium`, inline: true }
                );
            }

            await SafeInteractionHandler.safeReply(interaction, { embeds: [sellEmbed] });

        } catch (error) {
            console.error('Error in stakesell command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your stake sale.',
                ephemeral: true
            });
        }
    }
};