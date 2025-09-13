const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require("../utils/safeInteraction");

module.exports = {
    data: new SlashCommandBuilder()
        .setName('withdraw')
        .setDescription('Withdraw Vexium from your bank account')
        .addSubcommand(subcommand =>
            subcommand
                .setName('amount')
                .setDescription('Withdraw a specific amount')
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Amount to withdraw')
                        .setRequired(true)
                        .setMinValue(0.01)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('all')
                .setDescription('Withdraw all your Vexium from your bank account')
        ),

    async execute(interaction, args = []) {
        try {
            // Handle both slash commands and prefix commands
            let subcommand = 'amount';
            let withdrawAmount;
            
            if (interaction.options && interaction.options.getSubcommand) {
                // Slash command
                subcommand = interaction.options.getSubcommand();
            } else if (args.length > 0) {
                // Prefix command
                if (args[0].toLowerCase() === 'all') {
                    subcommand = 'all';
                } else {
                    subcommand = 'amount';
                    withdrawAmount = parseFloat(args[0]);
                }
            } else {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Please specify an amount to withdraw or use "all".\n**Usage:** `,withdraw <amount>` or `,withdraw all`',
                    flags: 64
                });
            }
            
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
            
            if (subcommand === 'amount') {
                // Get amount from slash command or prefix command
                if (interaction.options && interaction.options.getNumber) {
                    withdrawAmount = interaction.options.getNumber('amount');
                } else if (withdrawAmount === undefined) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Please provide a valid withdrawal amount greater than 0.\n**Usage:** `,withdraw <amount>` or `,withdraw all`',
                        flags: 64
                    });
                }
                
                // Check if amount is valid
                if (!withdrawAmount || withdrawAmount <= 0 || isNaN(withdrawAmount)) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Please provide a valid withdrawal amount greater than 0.',
                        flags: 64
                    });
                }
            } else if (subcommand === 'all') {
                // For withdraw all, we'll get the full bank balance
                let withdrawAccount = await storage.getBankingAccount(user.id);
                if (!withdrawAccount) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You don\'t have a bank account yet.',
                        flags: 64
                    });
                }

                const bankBalance = parseFloat(withdrawAccount.balance);
                if (bankBalance <= 0) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You have no Vexium in your bank account to withdraw.',
                        flags: 64
                    });
                }

                withdrawAmount = bankBalance;
            }
            
            const withdrawEmoji = interaction.client.emojiManager?.get('Cash') || '💸';
            const bankEmoji = interaction.client.emojiManager?.get('icon_bank') || '🏦';
            
            console.log(`${withdrawEmoji} Withdraw attempt: User ${interaction.user.username} wants to withdraw ${withdrawAmount} Vexium (${subcommand})`);
            
        
            let withdrawAccount = await storage.getBankingAccount(user.id);
            if (!withdrawAccount) {
                // Auto-create banking account like in acc.js
                const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
                withdrawAccount = await storage.createBankingAccount({
                    userId: user.id,
                    accountNumber,
                    balance: '0',
                    interestRate: '0.05',
                    creditScore: 600
                });
                
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '🏦 Banking account created! You have 0 VXM to withdraw. Use `,dep all` first.',
                    flags: 64
                });
            }

            const bankBalance = parseFloat(withdrawAccount.balance);
            if (bankBalance < withdrawAmount) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Insufficient funds in your bank account.',
                    flags: 64
                });
            }

            // Calculate daily withdrawal limit (35% of bank balance)
            const dailyLimit = bankBalance * 0.35;
            let taxAmount = 0;
            let finalWithdrawAmount = withdrawAmount;

            // Apply 3.5% tax on amounts over daily limit
            if (withdrawAmount > dailyLimit) {
                const excessAmount = withdrawAmount - dailyLimit;
                taxAmount = excessAmount * 0.035; // 3.5% tax on excess amount only
                finalWithdrawAmount = withdrawAmount - taxAmount;
            }
            
            // Ensure finalWithdrawAmount is valid
            if (finalWithdrawAmount <= 0) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Invalid withdrawal amount after tax calculation.',
                    flags: 64
                });
            }

            // Update bank account balance
            const newBankBalanceWithdraw = bankBalance - withdrawAmount;
            await storage.updateBankingAccount(user.id, {
                balance: newBankBalanceWithdraw.toString()
            });

            // Add real tokens to wallet (bank withdrawal minus tax)
            const addition = await tokenManager.addDirectTokens(
                interaction.user.id,
                finalWithdrawAmount,
                'Bank withdrawal',
                'bank_withdrawal'
            );

            if (!addition.success) {
                // Rollback bank balance
                await storage.updateBankingAccount(user.id, {
                    balance: withdrawAccount.balance
                });
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Withdrawal failed: ${addition.error}`,
                    flags: 64
                });
            }

            // 🛡️ Stability: Safe color validation
            const withdrawColor = '#ff9900';
            const taxColor = '#ff4444';
            
            const withdrawEmbed = new EmbedBuilder()
                .setTitle(`${withdrawEmoji} Withdrawal Successful`)
                .setDescription(`You have withdrawn ${withdrawAmount} Vexium from your bank account.`)
                .addFields(
                    { name: 'Amount Withdrawn', value: `${withdrawAmount.toFixed(2)} Vexium`, inline: true },
                    { name: 'Net Received', value: `${finalWithdrawAmount.toFixed(2)} Vexium`, inline: true },
                    { name: 'New Bank Balance', value: `${newBankBalanceWithdraw.toFixed(2)} Vexium`, inline: true }
                )
                .setColor(withdrawColor)
                .setTimestamp();

            // Add tax information if applicable
            if (taxAmount > 0) {
                withdrawEmbed.addFields(
                    { name: '⚠️ Daily Limit (35%)', value: `${dailyLimit.toFixed(2)} Vexium`, inline: true },
                    { name: '💸 Excess Amount', value: `${(withdrawAmount - dailyLimit).toFixed(2)} Vexium`, inline: true },
                    { name: '📊 Penalty Tax (3.5%)', value: `${taxAmount.toFixed(2)} Vexium`, inline: true }
                );
                withdrawEmbed.setColor(taxColor);
                withdrawEmbed.setDescription(`You withdrew ${withdrawAmount} Vexium with a ${taxAmount.toFixed(2)} Vexium penalty for exceeding the daily limit.`);
            }

            if (addition.txHash && !addition.txHash.startsWith('simulated_')) {
                withdrawEmbed.addFields({
                    name: '🔗 Transaction', 
                    value: `[View on Solscan](${addition.explorerUrl})`,
                    inline: false
                });
            }

            await SafeInteractionHandler.safeReply(interaction, { embeds: [withdrawEmbed] });
        
        } catch (error) {
            // 🛡️ Stability: Enhanced error handling with logging
            console.error('[WITHDRAW] Error in withdraw command:', error);
            console.error('[WITHDRAW] Stack trace:', error.stack);
            
            if (!interaction.replied && !interaction.deferred) {
                await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ An error occurred while processing your withdrawal. Please try again.',
                    flags: 64
                });
            }
        }
    }
};