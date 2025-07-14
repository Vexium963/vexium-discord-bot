const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const NumberFormatter = require('../utils/numberFormatter');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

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
        
        // Calculate account statistics
        const totalBalance = parseFloat(bankAccount.balance) + walletBalance;
        const interestRate = parseFloat(bankAccount.interestRate) * 100;
        const creditScore = bankAccount.creditScore;
        const accountAge = bankAccount.createdAt ? Math.floor((Date.now() - new Date(bankAccount.createdAt).getTime()) / (1000 * 60 * 60 * 24)) : 0;
        
        // Create professional banking header
        const accountEmbed = new EmbedBuilder()
            .setTitle('🏦 VEXIUM PRIVATE BANKING')
            .setDescription(`**Account Holder:** ${interaction.user.username}\n**Account Number:** \`${bankAccount.accountNumber}\`\n**Member Since:** ${accountAge} days ago`)
            .setColor('#1a1a2e')
            .setThumbnail(interaction.user.displayAvatarURL({ dynamic: true }))
            .setTimestamp();

        // Add comprehensive account overview
        accountEmbed.addFields(
            { 
                name: '💰 ACCOUNT BALANCES', 
                value: `\`\`\`yaml\nBank Account: ${design.formatNumber(parseFloat(bankAccount.balance))} Vexium\nWallet Balance: ${design.formatNumber(walletBalance)} Vexium\nTotal Assets: ${design.formatNumber(totalBalance)} Vexium\`\`\``, 
                inline: false 
            },
            { 
                name: '📊 ACCOUNT METRICS', 
                value: `**Credit Score:** ${module.exports.getCreditRating(creditScore)}\n**Interest Rate:** ${interestRate.toFixed(2)}% APY\n**Account Tier:** ${design.getTierIndicator(totalBalance)}`, 
                inline: true 
            },
            { 
                name: '🎯 ACCOUNT STATUS', 
                value: `**Status:** ${creditScore >= 700 ? '🟢 Excellent' : creditScore >= 600 ? '🟡 Good' : '🔴 Fair'}\n**Verification:** ✅ Verified\n**Services:** Full Access`, 
                inline: true 
            }
        );

        // Update onboarding progress to step 4 (unlock advanced banking)
        const onboardingProgress = await storage.getOnboardingProgress(user.id);
        if (onboardingProgress && onboardingProgress.currentStep === 3) {
            await storage.updateOnboardingProgress(user.id, {
                currentStep: 4
            });
        }

        // Add investment recommendations and next steps
        const recommendations = [];
        if (walletBalance > 1000) {
            recommendations.push('💡 Consider depositing funds to earn 5% interest');
        }
        if (parseFloat(bankAccount.balance) > 5000) {
            recommendations.push('📈 Investment portfolios available');
        }
        if (creditScore < 700) {
            recommendations.push('🔧 Complete transactions to improve credit score');
        }

        accountEmbed.addFields(
            { 
                name: '🎯 PERSONALIZED RECOMMENDATIONS', 
                value: recommendations.length > 0 ? recommendations.join('\n') : '✅ Your account is optimized!', 
                inline: false 
            },
            { 
                name: '🚀 QUICK ACTIONS', 
                value: '`,dep` - Make deposits\n`,withdraw` - Withdraw funds\n`,invest` - Investment options\n`,portfolio` - View portfolios', 
                inline: false 
            }
        );

        // Add professional footer with banking hours
        accountEmbed.setFooter({ 
            text: 'Vexium Private Banking • 24/7 Digital Services • FDIC Insured', 
            iconURL: interaction.client.user.displayAvatarURL() 
        });

        await SafeInteractionHandler.safeReply(interaction, { embeds: [accountEmbed] });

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