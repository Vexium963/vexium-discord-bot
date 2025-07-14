const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stake')
        .setDescription('Stake Vexium for 10% yearly returns (365-day minimum lock)')
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Amount to stake')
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
        let stakeAmount;
        if (interaction.options && interaction.options.getNumber) {
            // Slash command
            stakeAmount = interaction.options.getNumber('amount');
        } else if (interaction.args && interaction.args.length > 0) {
            // Prefix command
            stakeAmount = parseFloat(interaction.args[0]);
        }

        // Check if amount is valid
        if (!stakeAmount || stakeAmount <= 0 || isNaN(stakeAmount)) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please provide a valid staking amount greater than 0. Usage: `/stake <amount>` or `,stake <amount>`',
                ephemeral: true
            });
        }

        // Check if user has enough balance
        const balanceCheck = await tokenManager.hasBalance(interaction.user.id, stakeAmount);
        if (!balanceCheck.success || !balanceCheck.hasBalance) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient balance. You need ${stakeAmount} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                ephemeral: true
            });
        }

        // Staking details: 10% yearly returns with 365-day minimum lock
        const yearlyReturnRate = 0.10; // 10% per year
        const minimumLockDays = 365; // 365-day minimum lock period
        const maturityDateStake = new Date(Date.now() + minimumLockDays * 24 * 60 * 60 * 1000);
        const expectedReward = stakeAmount * yearlyReturnRate;

        // Remove tokens from wallet (staking)
        const stakeRemoval = await tokenManager.removeTokens(
            interaction.user.id,
            stakeAmount,
            'Staking',
            'staking'
        );

        if (!stakeRemoval.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Staking failed: ${stakeRemoval.error}`,
                ephemeral: true
            });
        }

        // Create staking investment
        const stakingInvestment = await storage.createInvestment({
            userId: user.id,
            type: 'staking',
            amount: stakeAmount.toString(),
            currentValue: stakeAmount.toString(),
            expectedReturn: yearlyReturnRate.toString(),
            maturityDate: maturityDateStake,
            status: 'active'
        });

        // Create transaction record
        await storage.createTransaction({
            fromUserId: user.id,
            toUserId: null,
            amount: stakeAmount.toString(),
            type: 'staking',
            description: `Vexium staking - ${minimumLockDays} days`,
            status: 'completed'
        });

        const stakeEmbed = new EmbedBuilder()
            .setTitle('🔒 Staking Successful')
            .setDescription(`You have staked ${stakeAmount} Vexium for 1 year`)
            .addFields(
                { name: 'Staking ID', value: stakingInvestment.id.toString(), inline: true },
                { name: 'Yearly Return', value: `${(yearlyReturnRate * 100).toFixed(2)}%`, inline: true },
                { name: 'Expected Reward', value: `${expectedReward.toFixed(2)} Vexium`, inline: true },
                { name: 'Minimum Lock Period', value: `${minimumLockDays} days (1 year)`, inline: true },
                { name: 'Maturity Date', value: `<t:${Math.floor(maturityDateStake.getTime() / 1000)}:F>`, inline: true },
                { name: 'New Wallet Balance', value: `${stakeRemoval.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#9945ff')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [stakeEmbed] });
    }
};