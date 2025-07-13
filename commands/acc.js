const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const NumberFormatter = require('../utils/numberFormatter');
const TatsuDesignSystem = require('../utils/tatsuDesign');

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

        // Initialize Tatsu design system
        const design = new TatsuDesignSystem();
        
        // Create user data object for profile card
        const userData = {
            balance: walletBalance,
            bankBalance: parseFloat(bankAccount.balance),
            level: user.level || 1,
            dailyStreak: user.dailyStreak || 0,
            creditScore: bankAccount.creditScore,
            accountNumber: bankAccount.accountNumber,
            interestRate: parseFloat(bankAccount.interestRate)
        };

        // Create Tatsu-style banking card
        const accountEmbed = new EmbedBuilder()
            .setTitle(`${design.emojis.bank} Banking Account`)
            .setDescription(`**Account Holder:** ${interaction.user.username}\n**Account Number:** \`${bankAccount.accountNumber}\``)
            .addFields(
                { name: `${design.emojis.currency} Wallet Balance`, value: `${design.formatNumber(walletBalance)} Vexium`, inline: true },
                { name: `${design.emojis.bank} Bank Balance`, value: `${design.formatNumber(parseFloat(bankAccount.balance))} Vexium`, inline: true },
                { name: `${design.emojis.stats} Interest Rate`, value: `${(parseFloat(bankAccount.interestRate) * 100).toFixed(2)}%`, inline: true },
                { name: `${design.emojis.premium} Credit Score`, value: `${bankAccount.creditScore}/850`, inline: true },
                { name: `${design.emojis.gem} Total Assets`, value: `${design.formatNumber(walletBalance + parseFloat(bankAccount.balance))} Vexium`, inline: true },
                { name: `${design.emojis.fire} Credit Rating`, value: this.getCreditRating(bankAccount.creditScore), inline: true }
            )
            .setColor(design.colors.primary)
            .setThumbnail(interaction.user.displayAvatarURL())
            .setTimestamp()
            .setFooter({
                text: `Vexium Banking • ${interaction.user.username}`,
                iconURL: interaction.user.displayAvatarURL()
            });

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