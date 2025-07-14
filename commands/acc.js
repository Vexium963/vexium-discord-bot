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

        // Update onboarding progress to step 4 (unlock advanced banking)
        const onboardingProgress = await storage.getOnboardingProgress(user.id);
        if (onboardingProgress && onboardingProgress.currentStep === 3) {
            await storage.updateOnboardingProgress(user.id, {
                currentStep: 4
            });
        }

        // Create premium banking card with banners and enhanced visuals
        const accountEmbed = design.createBankingCard(interaction.user, userData);
        
        // Add next command guidance
        accountEmbed.addFields({
            name: '🎯 Next Command', 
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
                    // Create confetti celebration for badge achievement
                    if (interaction.client.confettiCannon) {
                        const confettiEmbed = await interaction.client.confettiCannon.createConfettiEffect(
                            '🎉 Badge Earned!',
                            `**${stepResult.badge.emoji} ${stepResult.badge.name}**\n${stepResult.badge.description}`,
                            'galaxy',
                            1.5,
                            interaction.user,
                            stepResult.badge.emoji
                        );
                        
                        confettiEmbed.addFields(
                            { name: '🎁 Onboarding Reward', value: `+${stepResult.reward} Vexium tokens`, inline: true },
                            { name: '🏆 Progress', value: 'Keep completing steps to earn more badges!', inline: true }
                        );
                        
                        await interaction.followUp({ embeds: [confettiEmbed] });
                    } else {
                        // Fallback to regular badge embed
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
                    }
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