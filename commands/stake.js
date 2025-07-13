const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stake')
        .setDescription('Stake Vexium for rewards')
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Amount to stake')
                .setRequired(true)
                .setMinValue(1)
        )
        .addIntegerOption(option =>
            option.setName('duration')
                .setDescription('Staking duration in days')
                .setRequired(true)
                .addChoices(
                    { name: '30 days (5% APY)', value: 30 },
                    { name: '90 days (7% APY)', value: 90 },
                    { name: '180 days (10% APY)', value: 180 },
                    { name: '365 days (15% APY)', value: 365 }
                )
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
        const stakeAmount = interaction.options.getNumber('amount');
        const stakeDuration = interaction.options.getInteger('duration');

        // Check if user has enough balance
        const balanceCheck = await tokenManager.hasBalance(interaction.user.id, stakeAmount);
        if (!balanceCheck.success || !balanceCheck.hasBalance) {
            return await interaction.reply({
                content: `❌ Insufficient balance. You need ${stakeAmount} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                ephemeral: true
            });
        }

        // Staking rates
        const stakingRates = {
            30: 0.05,
            90: 0.07,
            180: 0.10,
            365: 0.15
        };

        const stakingAPY = stakingRates[stakeDuration];
        const maturityDateStake = new Date(Date.now() + stakeDuration * 24 * 60 * 60 * 1000);
        const expectedReward = stakeAmount * stakingAPY * (stakeDuration / 365);

        // Remove tokens from wallet (staking)
        const stakeRemoval = await tokenManager.removeTokens(
            interaction.user.id,
            stakeAmount,
            'Staking',
            'staking'
        );

        if (!stakeRemoval.success) {
            return await interaction.reply({
                content: `❌ Staking failed: ${stakeRemoval.error}`,
                ephemeral: true
            });
        }

        // Create staking investment
        const stakingInvestment = await storage.createInvestment({
            investorId: user.id,
            investmentType: 'staking',
            amount: stakeAmount.toString(),
            currentValue: stakeAmount.toString(),
            expectedReturn: stakingAPY.toString(),
            maturityDate: maturityDateStake,
            status: 'active'
        });

        // Create transaction record
        await storage.createTransaction({
            fromUserId: user.id,
            toUserId: null,
            amount: stakeAmount.toString(),
            transactionType: 'staking',
            description: `Vexium staking - ${stakeDuration} days`,
            status: 'completed'
        });

        const stakeEmbed = new EmbedBuilder()
            .setTitle('🔒 Staking Successful')
            .setDescription(`You have staked ${stakeAmount} Vexium for ${stakeDuration} days`)
            .addFields(
                { name: 'Staking ID', value: stakingInvestment.id.toString(), inline: true },
                { name: 'APY', value: `${(stakingAPY * 100).toFixed(2)}%`, inline: true },
                { name: 'Expected Reward', value: `${expectedReward.toFixed(2)} Vexium`, inline: true },
                { name: 'Maturity Date', value: `<t:${Math.floor(maturityDateStake.getTime() / 1000)}:F>`, inline: true },
                { name: 'New Wallet Balance', value: `${stakeRemoval.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#9945ff')
            .setTimestamp();

        await interaction.reply({ embeds: [stakeEmbed] });
    }
};