const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const NumberFormatter = require('../utils/numberFormatter');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('dep')
        .setDescription('Deposit commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('all')
                .setDescription('Deposit all your Vexium tokens into your bank account')
        ),

    async execute(interaction) {
        // 🛡️ Stability: Comprehensive error handling
        console.log(`[DEP] User ${interaction.user.id} executing deposit all command`);
        
        try {
            const subcommand = interaction.options.getSubcommand();
        
            if (subcommand === 'all') {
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
            
            // Get current wallet balance
            const walletBalance = await tokenManager.getBalance(interaction.user.id);
            if (!walletBalance.success || walletBalance.balance <= 0) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ You have no Vexium tokens to deposit.',
                    ephemeral: true
                });
            }

            const depositAmount = walletBalance.balance;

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

            // Process deposit with token manager
            const depositResult = await tokenManager.processDeposit(interaction.user.id, depositAmount);
            
            if (!depositResult.success) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ Failed to deposit tokens: ${depositResult.error}`,
                    ephemeral: true
                });
            }

            // Update bank account balance
            const newBalance = parseFloat(depositAccount.balance) + depositAmount;
            await storage.updateBankingAccount(user.id, {
                balance: newBalance.toString(),
                lastDepositDate: new Date()
            });

            // Create transaction record
            await storage.createTransaction({
                fromUserId: user.id,
                toUserId: null,
                amount: depositAmount.toString(),
                type: 'deposit',
                description: 'Deposit all tokens to bank account',
                status: 'completed'
            });
            
            // Update onboarding progress to step 5 (unlock marketplace)
            const onboardingProgress = await storage.getOnboardingProgress(user.id);
            if (onboardingProgress && onboardingProgress.currentStep === 4) {
                await storage.updateOnboardingProgress(user.id, {
                    currentStep: 5
                });
            }

            // 🛡️ Stability: Safe visual design with fallbacks
            let visualDesign;
            try {
                visualDesign = new VisualDesignSystem();
            } catch (error) {
                console.error('[DEP] VisualDesignSystem error:', error);
                visualDesign = {
                    emojis: { success: '✅', coins: '💰', bank: '🏦' },
                    colors: { success: '#57F287' }
                };
            }
            
            // 🛡️ Stability: Safe color validation
            const successColor = visualDesign.colors?.success || '#57F287';
            const successEmoji = visualDesign.emojis?.success || '✅';
            const coinsEmoji = visualDesign.emojis?.coins || '💰';
            const bankEmoji = visualDesign.emojis?.bank || '🏦';
            
            const embed = new EmbedBuilder()
                .setTitle(`${successEmoji} Deposit All Successful`)
                .setDescription(`Successfully deposited all your Vexium tokens!`)
                .addFields(
                    { name: `${coinsEmoji} Amount Deposited`, value: `${NumberFormatter.formatVexium(depositAmount)}`, inline: true },
                    { name: `${bankEmoji} New Bank Balance`, value: `${NumberFormatter.formatVexium(newBalance)}`, inline: true },
                    { name: '🎯 Next Command', value: 'Try `,marketplace` to explore the marketplace!', inline: false }
                )
                .setColor(successColor)
                .setFooter({ text: 'Your wallet is now empty, all tokens are safely stored in your bank account.' })
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
            }
            
        } catch (error) {
            // 🛡️ Stability: Fail-safe error handling
            console.error('[DEP] Error in deposit all command:', error);
            
            if (!interaction.replied && !interaction.deferred) {
                await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ An error occurred while processing your deposit. Please try again.',
                    ephemeral: true
                });
            }
        }
    }
};