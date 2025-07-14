const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const TatsuDesignSystem = require('../utils/tatsuDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('profile-redesign')
        .setDescription('View your enhanced Tatsu-style profile')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('User to view profile of')
                .setRequired(false)
        ),

    async execute(interaction) {
        const targetUser = interaction.options.getUser('user') || interaction.user;
        
        try {
            // Get user from database
            let user = await storage.getUserByDiscordId(targetUser.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: targetUser.id,
                    username: targetUser.username,
                    discriminator: targetUser.discriminator,
                    avatarUrl: targetUser.displayAvatarURL()
                });
            }

            // Get banking account
            const bankAccount = await storage.getBankingAccount(user.id);
            
            // Get wallet
            const wallet = await storage.getWallet(user.id);
            
            // Get real token balance
            const tokenManager = interaction.client.tokenManager;
            const tokenBalance = await tokenManager.getBalance(targetUser.id);
            const walletBalance = tokenBalance.success ? tokenBalance.balance : 0;
            
            // Get user badges
            const badges = await storage.getUserBadges(user.id);
            
            // Initialize Tatsu design system
            const design = new TatsuDesignSystem();
            
            // Prepare user data for profile card
            const userData = {
                balance: walletBalance,
                bankBalance: bankAccount ? parseFloat(bankAccount.balance) : 0,
                level: user.level || 1,
                dailyStreak: wallet?.dailyStreak || 0,
                rank: user.rank || 'Unranked',
                badges: badges.length,
                creditScore: bankAccount?.creditScore || 600,
                joinDate: user.createdAt
            };

            // Create enhanced profile card
            const profileEmbed = design.createProfileCard(targetUser, userData)
                .setTitle(`${design.emojis.card} ${targetUser.username}'s Profile`)
                .setDescription(`**Level ${userData.level}** • **${userData.badges} Badges**\n${this.getStatusMessage(userData)}`)
                .addFields(
                    { name: `${design.emojis.currency} Wallet`, value: `${design.formatNumber(userData.balance)} Vexium`, inline: true },
                    { name: `${design.emojis.bank} Bank`, value: `${design.formatNumber(userData.bankBalance)} Vexium`, inline: true },
                    { name: `${design.emojis.gem} Total Worth`, value: `${design.formatNumber(userData.balance + userData.bankBalance)} Vexium`, inline: true },
                    { name: `${design.emojis.fire} Daily Streak`, value: `${userData.dailyStreak} days`, inline: true },
                    { name: `${design.emojis.rank} Server Rank`, value: `${userData.rank}`, inline: true },
                    { name: `${design.emojis.premium} Credit Score`, value: `${userData.creditScore}/850`, inline: true },
                    { name: `${design.emojis.badge} Badges`, value: `${userData.badges} earned`, inline: true },
                    { name: `${design.emojis.star} Member Since`, value: `<t:${Math.floor(new Date(userData.joinDate).getTime() / 1000)}:R>`, inline: true },
                    { name: `${design.emojis.stats} Profile Status`, value: this.getProfileStatus(userData), inline: true }
                );

            // Create action buttons
            const buttons = [
                { id: 'profile_badges', label: 'View Badges', emoji: design.emojis.badge, style: 'secondary' },
                { id: 'profile_stats', label: 'Detailed Stats', emoji: design.emojis.stats, style: 'secondary' }
            ];

            if (targetUser.id === interaction.user.id) {
                buttons.push({ id: 'profile_customize', label: 'Customize', emoji: design.emojis.settings, style: 'primary' });
            }

            const actionRow = design.createButtons(buttons);

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [profileEmbed],
                components: [actionRow]
            });

        } catch (error) {
            console.error('Error in profile-redesign command:', error);
            const design = new TatsuDesignSystem();
            const errorEmbed = design.createNotification(
                'Profile Error',
                'Failed to load profile information. Please try again.',
                'error'
            );
            
            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [errorEmbed],
                ephemeral: true
            });
        }
    },

    getStatusMessage(userData) {
        if (userData.dailyStreak >= 30) return '🔥 On fire! Amazing streak!';
        if (userData.dailyStreak >= 7) return '⭐ Great dedication!';
        if (userData.balance + userData.bankBalance >= 10000) return '💰 Wealthy member!';
        if (userData.badges >= 5) return '🏅 Badge collector!';
        return '🌟 Active member';
    },

    getProfileStatus(userData) {
        const totalWealth = userData.balance + userData.bankBalance;
        if (totalWealth >= 50000) return '👑 VIP Member';
        if (totalWealth >= 25000) return '💎 Premium Member';
        if (totalWealth >= 10000) return '🏆 Elite Member';
        if (totalWealth >= 5000) return '⭐ Active Member';
        return '🌱 New Member';
    }
};