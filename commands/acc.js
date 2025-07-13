const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const NumberFormatter = require('../utils/numberFormatter');
const VisualDesignSystem = require('../utils/visualDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('acc')
        .setDescription('View your banking account information'),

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

        let bankAccount = await storage.getBankingAccount(user.id);
        
        if (!bankAccount) {
            // Create banking account
            const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
            bankAccount = await storage.createBankingAccount({
                userId: user.id,
                accountNumber,
                balance: '0',
                interestRate: '0.05',
                creditScore: 600
            });
        }

        // Get real token balance
        const tokenBalance = await tokenManager.getBalance(interaction.user.id);
        const walletBalance = tokenBalance.success ? tokenBalance.balance : 0;

        // Initialize enhanced visual design system
        const design = new VisualDesignSystem(interaction.client.emojiManager);
        
        // Create user data object for premium banking card
        const userData = {
            balance: walletBalance,
            bankBalance: parseFloat(bankAccount.balance),
            creditScore: bankAccount.creditScore,
            accountNumber: bankAccount.accountNumber,
            interestRate: parseFloat(bankAccount.interestRate)
        };

        // Create premium banking card with banners and enhanced visuals
        const accountEmbed = design.createBankingCard(interaction.user, userData);

        await interaction.reply({ embeds: [accountEmbed], ephemeral: true });

        // Complete onboarding step if applicable
        if (interaction.client.onboardingService) {
            await interaction.client.onboardingService.completeStep(interaction.user.id, 'bank_account');
        }
    },

    getCreditRating(score) {
        if (score >= 750) return '🟢 Excellent';
        if (score >= 700) return '🟡 Good';
        if (score >= 650) return '🟠 Fair';
        if (score >= 600) return '🔴 Poor';
        return '⚫ Very Poor';
    }
};