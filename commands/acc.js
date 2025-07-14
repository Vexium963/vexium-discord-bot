const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const NumberFormatter = require('../utils/numberFormatter');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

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

        // Initialize unified design system
        const design = new UnifiedDesignSystem();
        
        // Create banking account embed
        const accountEmbed = design.createBankingEmbed(
            'Banking Account Overview',
            `Account #${bankAccount.accountNumber}`,
            parseFloat(bankAccount.balance),
            parseFloat(bankAccount.interestRate) * 100
        );

        // Add account details
        accountEmbed.addFields(
            { name: `${design.emojis.wallet} Wallet Balance`, value: `${design.formatNumber(walletBalance)} Vexium`, inline: true },
            { name: `${design.emojis.chart} Credit Score`, value: module.exports.getCreditRating(bankAccount.creditScore), inline: true },
            { name: `${design.emojis.level} Account Status`, value: design.getTierIndicator(walletBalance), inline: true }
        );

        // Update onboarding progress to step 4 (unlock advanced banking)
        const onboardingProgress = await storage.getOnboardingProgress(user.id);
        if (onboardingProgress && onboardingProgress.currentStep === 3) {
            await storage.updateOnboardingProgress(user.id, {
                currentStep: 4
            });
        }

        // Add next command guidance
        accountEmbed.addFields({
            name: `${design.emojis.next} Next Command`, 
            value: 'Use `,dep` to make bank deposits!',
            inline: false
        });

        await interaction.reply({ embeds: [accountEmbed], ephemeral: true });

        // Complete onboarding step if applicable
        if (interaction.client.onboardingService) {
            const stepResult = await interaction.client.onboardingService.completeStep(interaction.user.id, 'bank_account');
            
            // Show badge celebration if earned for first time
            if (stepResult && stepResult.success && stepResult.badge) {
                setTimeout(async () => {
                    // Simple badge notification without confetti
                    const badgeEmbed = new EmbedBuilder()
                        .setTitle('🎉 Badge Earned!')
                        .setDescription(`**${stepResult.badge.emoji} ${stepResult.badge.name}**\n${stepResult.badge.description}`)
                        .addFields(
                            { name: '🎁 Onboarding Reward', value: `+${stepResult.reward} Vexium tokens`, inline: true },
                            { name: '🏆 Progress', value: 'Keep completing steps to earn more badges!', inline: true }
                        )
                        .setColor('#ffd700')
                        .setTimestamp();
                    
                    await interaction.followUp({ embeds: [badgeEmbed] });
                }, 2000);
            }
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