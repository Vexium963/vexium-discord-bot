const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('deposit')
        .setDescription('Deposit Vexium into your bank account')
        .addNumberOption(option =>
            option.setName('amount')
                .setDescription('Amount to deposit')
                .setRequired(true)
                .setMinValue(0.01)
        ),

    async execute(interaction) {
        // 🛡️ Stability: Comprehensive error handling
        console.log(`[DEPOSIT] User ${interaction.user.id} executing deposit command`);
        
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
        const depositAmount = interaction.options.getNumber('amount');
        
        // Check if user has enough balance
        const balanceCheck = await tokenManager.hasBalance(interaction.user.id, depositAmount);
        if (!balanceCheck.success || !balanceCheck.hasBalance) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient balance. You need ${depositAmount} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                ephemeral: true
            });
        }

        let depositAccount = await storage.getBankingAccount(user.id);
        if (!depositAccount) {
            const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
            depositAccount = await storage.createBankingAccount({
                userId: user.id,
                accountNumber,
                balance: '0',
                interestRate: '0.05',
                creditScore: 600
            });
        }

        // Remove tokens from wallet (bank deposit)
        const removal = await tokenManager.removeTokens(
            interaction.user.id,
            depositAmount,
            'Bank deposit',
            'bank_deposit'
        );

        if (!removal.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Deposit failed: ${removal.error}`,
                ephemeral: true
            });
        }

        // Update bank account balance
        const newBankBalanceDeposit = parseFloat(depositAccount.balance) + depositAmount;
        await storage.updateBankingAccount(user.id, {
            balance: newBankBalanceDeposit.toString()
        });

        const successEmoji = interaction.client.emojiManager?.get('5StarsYellow') || '💰';
        const bankEmoji = interaction.client.emojiManager?.get('icon_bank') || '🏦';
        
        const depositEmbed = new EmbedBuilder()
            .setTitle(`${successEmoji} Deposit Successful`)
            .setDescription(`You have deposited ${depositAmount} Vexium into your bank account.`)
            .addFields(
                { name: 'Wallet Balance', value: `${removal.newBalance.toFixed(2)} Vexium`, inline: true },
                { name: 'Bank Balance', value: `${newBankBalanceDeposit.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#57F287')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [depositEmbed] });
        
        // Trigger sparkle effects for first-time milestones
        if (interaction.client.sparkleEffects) {
            const { storage } = require('../server/storage');
            
            // Check for first deposit milestone
            const isFirstDeposit = await interaction.client.sparkleEffects.checkFirstTimeMilestone(
                interaction.user.id, 
                'first_deposit', 
                storage
            );
            
            if (isFirstDeposit) {
                await interaction.client.sparkleEffects.triggerMilestoneSparkle(
                    interaction, 
                    'first_deposit', 
                    { reward: `${depositAmount.toFixed(2)} Vexium deposited` },
                    storage
                );
            }
        }
        
        } catch (error) {
            // 🛡️ Stability: Enhanced error handling with logging
            console.error('[DEPOSIT] Error in deposit command:', error);
            console.error('[DEPOSIT] Stack trace:', error.stack);
            
            if (!interaction.replied && !interaction.deferred) {
                await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ An error occurred while processing your deposit. Please try again.',
                    ephemeral: true
                });
            }
        }
    }
};