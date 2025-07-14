const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');

// XP Progress Bar Generator
function generateProgressBar(currentXP, level) {
    const xpForNext = (level + 1) * 100;
    const progress = Math.min(1, currentXP / xpForNext);
    const barLength = 20;
    const filledLength = Math.round(progress * barLength);

    const bar = '█'.repeat(filledLength) + '░'.repeat(barLength - filledLength);
    return `\`${bar}\`\n${currentXP}/${xpForNext} XP`;
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('Profile management commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View a user profile')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to view profile of')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setDescription('Edit your profile information')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('create')
                .setDescription('Create your profile')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('delete')
                .setDescription('Delete your economy account and all associated data')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('customize')
                .setDescription('Customize your profile appearance')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('themes')
                .setDescription('Browse and apply profile themes')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('badges')
                .setDescription('View and manage your profile badges')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('settings')
                .setDescription('Manage profile privacy and display settings')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const targetUser = interaction.options.getUser('user') || interaction.user;

        // Check if user exists, create if not
        let user = await storage.getUserByDiscordId(targetUser.id);
        if (!user) {
            user = await storage.createUser({
                discordId: targetUser.id,
                username: targetUser.username,
                discriminator: targetUser.discriminator,
                avatarUrl: targetUser.displayAvatarURL()
            });
        }

        switch (subcommand) {
            case 'customize':
                await this.handleCustomizeProfile(interaction, user);
                break;
            case 'themes':
                await this.handleProfileThemes(interaction, user);
                break;
            case 'badges':
                await this.handleProfileBadges(interaction, user);
                break;
            case 'settings':
                await this.handleProfileSettings(interaction, user);
                break;
            case 'view':
                const profile = await storage.getProfile(user.id);
                
                if (!profile) {
                    if (targetUser.id === interaction.user.id) {
                        return await interaction.reply({
                            content: '❌ You don\'t have a profile yet. Use `/profile create` to create one.',
                            ephemeral: true
                        });
                    } else {
                        return await interaction.reply({
                            content: '❌ This user doesn\'t have a profile yet.',
                            ephemeral: true
                        });
                    }
                }

                // Debug logging
                console.log('Profile data:', {
                    custom_title: profile.custom_title,
                    favorite_color: profile.favorite_color,
                    profile_theme: profile.profile_theme,
                    custom_status: profile.custom_status
                });

                // Get user badges for display
                const userBadges = await storage.getUserBadges(user.id);
                const displayBadges = userBadges.slice(0, 5); // Show first 5 badges
                
                // Get wallet to check verification status
                const wallet = await storage.getWallet(user.id);
                console.log('Wallet data for verification:', wallet);
                const isVerified = wallet && wallet.isLinked && wallet.phantomAddress;
                
                // Generate XP progress bar
                const xpBar = generateProgressBar(user.xp || 0, user.level || 1);
                
                // Theme-based customization
                const themes = {
                    ocean: { color: '#0077be', emoji: '🌊', footer: 'Ocean Theme • Dive into the depths' },
                    sunset: { color: '#ff6b35', emoji: '🌅', footer: 'Sunset Theme • Golden hour vibes' },
                    forest: { color: '#228b22', emoji: '🌲', footer: 'Forest Theme • Nature\'s embrace' },
                    neon: { color: '#00ff41', emoji: '💚', footer: 'Neon Theme • Electric energy' },
                    royal: { color: '#6a0dad', emoji: '👑', footer: 'Royal Theme • Majestic presence' },
                    fire: { color: '#ff4500', emoji: '🔥', footer: 'Fire Theme • Burning passion' },
                    default: { color: '#9945ff', emoji: '✨', footer: 'Default Theme • Classic style' }
                };
                
                const currentTheme = themes[profile.profile_theme] || themes.default;
                
                const profileEmbed = new EmbedBuilder()
                    .setTitle(`${currentTheme.emoji} ${profile.custom_title || '👤'} ${targetUser.username}'s Profile`)
                    .setThumbnail(targetUser.displayAvatarURL())
                    .setColor(currentTheme.color);

                // Add profile banner if available
                if (profile.profile_banner) {
                    profileEmbed.setImage(profile.profile_banner);
                }

                // Basic profile information with emojis
                profileEmbed.addFields(
                    { name: '👤 Name', value: `${profile.first_name || 'Not set'} ${profile.last_name || ''}`.trim() || 'Not set', inline: true },
                    { name: '🎂 Age', value: profile.age?.toString() || 'Not set', inline: true },
                    { name: '⚧️ Gender', value: profile.gender || 'Not set', inline: true },
                    { name: '🌍 Race', value: profile.race || 'Not set', inline: true },
                    { name: '📍 Location', value: profile.location || 'Not set', inline: true },
                    { name: `${isVerified ? '✅' : '❌'} Verified`, value: isVerified ? 'Wallet Linked' : 'Link Wallet', inline: true }
                );

                // Add XP and VEXIUM balance
                profileEmbed.addFields(
                    { name: '📈 Level', value: `Level ${user.level || 1}`, inline: true },
                    { name: '⚡ XP', value: xpBar, inline: false },
                    { name: '💰 VEXIUM Balance', value: `${wallet?.balance?.toLocaleString() || '0'} VXM`, inline: true }
                );

                // Add verified wallet link
                if (isVerified) {
                    profileEmbed.addFields({
                        name: '🔗 Phantom Wallet',
                        value: `[View Wallet](https://solscan.io/account/${wallet.phantomAddress})`,
                        inline: false
                    });
                }

                // Add Discord timestamps
                profileEmbed.addFields(
                    { name: '📆 Discord Join', value: `<t:${Math.floor(targetUser.createdTimestamp / 1000)}:D>`, inline: true },
                    { name: '📥 Server Join', value: `<t:${Math.floor(interaction.member.joinedTimestamp / 1000)}:D>`, inline: true }
                );

                // Add custom status if available
                if (profile.custom_status) {
                    profileEmbed.addFields({ name: '💬 Status', value: profile.custom_status, inline: false });
                }

                // Add biography
                if (profile.biography) {
                    profileEmbed.addFields({ name: '📖 Biography', value: profile.biography, inline: false });
                }

                // Add badges section
                if (displayBadges.length > 0) {
                    const badgeDisplay = displayBadges.map(badge => `${badge.iconUrl || '🏆'} ${badge.displayName}`).join('\n');
                    profileEmbed.addFields({ 
                        name: `🏆 Badges (${userBadges.length})`, 
                        value: badgeDisplay + (userBadges.length > 5 ? '\n*...and more*' : ''), 
                        inline: false 
                    });
                }

                // Add social links if available
                if (profile.social_links && Object.keys(profile.social_links).length > 0) {
                    const socialDisplay = Object.entries(profile.social_links)
                        .map(([platform, url]) => `[${platform}](${url})`)
                        .join(' • ');
                    profileEmbed.addFields({ name: '🌐 Social Links', value: socialDisplay, inline: false });
                }

                profileEmbed.setTimestamp()
                    .setFooter({ text: currentTheme.footer });

                await interaction.reply({ embeds: [profileEmbed] });
                break;

            case 'create':
                const existingProfile = await storage.getProfile(user.id);
                if (existingProfile) {
                    return await interaction.reply({
                        content: '❌ You already have a profile. Use `/profile edit` to modify it.',
                        ephemeral: true
                    });
                }

                const createModal = new ModalBuilder()
                    .setCustomId('create_profile_modal')
                    .setTitle('Create Your Profile');

                const firstNameInput = new TextInputBuilder()
                    .setCustomId('first_name')
                    .setLabel('First Name')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setRequired(true);

                const lastNameInput = new TextInputBuilder()
                    .setCustomId('last_name')
                    .setLabel('Last Name')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setRequired(true);

                const ageInput = new TextInputBuilder()
                    .setCustomId('age')
                    .setLabel('Age')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(3)
                    .setRequired(true);

                const genderInput = new TextInputBuilder()
                    .setCustomId('gender')
                    .setLabel('Gender')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(20)
                    .setRequired(true);

                const raceInput = new TextInputBuilder()
                    .setCustomId('race')
                    .setLabel('Race/Ethnicity')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setRequired(true);

                const firstActionRow = new ActionRowBuilder().addComponents(firstNameInput);
                const secondActionRow = new ActionRowBuilder().addComponents(lastNameInput);
                const thirdActionRow = new ActionRowBuilder().addComponents(ageInput);
                const fourthActionRow = new ActionRowBuilder().addComponents(genderInput);
                const fifthActionRow = new ActionRowBuilder().addComponents(raceInput);

                createModal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow, fifthActionRow);

                await interaction.showModal(createModal);
                break;

            case 'edit':
                const userProfile = await storage.getProfile(user.id);
                if (!userProfile) {
                    return await interaction.reply({
                        content: '❌ You don\'t have a profile yet. Use `/profile create` to create one first.',
                        ephemeral: true
                    });
                }

                const editModal = new ModalBuilder()
                    .setCustomId('edit_profile_modal')
                    .setTitle('Edit Your Profile');

                const editFirstNameInput = new TextInputBuilder()
                    .setCustomId('first_name')
                    .setLabel('First Name')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setValue(userProfile.first_name || '')
                    .setRequired(false);

                const editLastNameInput = new TextInputBuilder()
                    .setCustomId('last_name')
                    .setLabel('Last Name')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setValue(userProfile.last_name || '')
                    .setRequired(false);

                const editLocationInput = new TextInputBuilder()
                    .setCustomId('location')
                    .setLabel('Location')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(100)
                    .setValue(userProfile.location || '')
                    .setRequired(false);

                const editBioInput = new TextInputBuilder()
                    .setCustomId('biography')
                    .setLabel('Biography')
                    .setStyle(TextInputStyle.Paragraph)
                    .setMaxLength(1000)
                    .setValue(userProfile.biography || '')
                    .setRequired(false);

                const editFirstActionRow = new ActionRowBuilder().addComponents(editFirstNameInput);
                const editSecondActionRow = new ActionRowBuilder().addComponents(editLastNameInput);
                const editThirdActionRow = new ActionRowBuilder().addComponents(editLocationInput);
                const editFourthActionRow = new ActionRowBuilder().addComponents(editBioInput);

                editModal.addComponents(editFirstActionRow, editSecondActionRow, editThirdActionRow, editFourthActionRow);

                await interaction.showModal(editModal);
                break;

            case 'delete':
                // Get user's data to show what will be deleted
                const userToDelete = await storage.getUserByDiscordId(interaction.user.id);
                if (!userToDelete) {
                    return await interaction.reply({
                        content: '❌ You don\'t have an economy account to delete.',
                        ephemeral: true
                    });
                }

                const profileToDelete = await storage.getProfile(userToDelete.id);
                const walletToDelete = await storage.getWallet(userToDelete.id);
                const bankingToDelete = await storage.getBankingAccount(userToDelete.id);
                const loansToDelete = await storage.getUserLoans(userToDelete.id);
                const investmentsToDelete = await storage.getUserInvestments(userToDelete.id);
                const transactionsToDelete = await storage.getUserTransactions(userToDelete.id, 5);

                // Create warning embed
                const warningEmbed = new EmbedBuilder()
                    .setTitle('⚠️ Delete Economy Account')
                    .setDescription('**WARNING: This action cannot be undone!**\n\nThe following data will be permanently deleted:')
                    .addFields(
                        { name: '👤 Profile', value: profileToDelete ? '✅ Will be deleted' : '❌ Not found', inline: true },
                        { name: '💰 Wallet', value: walletToDelete ? `✅ ${walletToDelete.balance} Vexium will be lost` : '❌ Not found', inline: true },
                        { name: '🏦 Banking', value: bankingToDelete ? `✅ ${bankingToDelete.balance} Vexium will be lost` : '❌ Not found', inline: true },
                        { name: '💳 Loans', value: `${loansToDelete.length} loan(s) will be deleted`, inline: true },
                        { name: '📊 Investments', value: `${investmentsToDelete.length} investment(s) will be deleted`, inline: true },
                        { name: '📋 Transactions', value: `${transactionsToDelete.length}+ transaction(s) will be deleted`, inline: true }
                    )
                    .setColor('#ff0000')
                    .setFooter({ text: 'This action cannot be undone!' })
                    .setTimestamp();

                // Create confirmation buttons
                const confirmRow = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('confirm_account_deletion')
                            .setLabel('YES, DELETE MY ACCOUNT')
                            .setStyle(ButtonStyle.Danger)
                            .setEmoji('🗑️'),
                        new ButtonBuilder()
                            .setCustomId('cancel_account_deletion')
                            .setLabel('Cancel')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('❌')
                    );

                await interaction.reply({
                    embeds: [warningEmbed],
                    components: [confirmRow],
                    ephemeral: true
                });

                // Store deletion session
                if (!interaction.client.deletionSessions) {
                    interaction.client.deletionSessions = new Map();
                }
                
                const sessionData = {
                    userId: userToDelete.id,
                    timestamp: Date.now()
                };
                
                console.log('Creating deletion session:', { discordId: interaction.user.id, sessionData });
                interaction.client.deletionSessions.set(interaction.user.id, sessionData);

                // Auto-cancel after 30 seconds
                setTimeout(() => {
                    if (interaction.client.deletionSessions.has(interaction.user.id)) {
                        interaction.client.deletionSessions.delete(interaction.user.id);
                    }
                }, 30000);
                break;
        }
    },

    async handleCustomizeProfile(interaction, user) {
        const profile = await storage.getProfile(user.id);
        
        if (!profile) {
            return await interaction.reply({
                content: '❌ You need to create a profile first. Use `/profile create`.',
                ephemeral: true
            });
        }

        // Theme-based customization for customize menu
        const themes = {
            ocean: { color: '#0077be', emoji: '🌊', footer: 'Ocean Theme • Dive into the depths' },
            sunset: { color: '#ff6b35', emoji: '🌅', footer: 'Sunset Theme • Golden hour vibes' },
            forest: { color: '#228b22', emoji: '🌲', footer: 'Forest Theme • Nature\'s embrace' },
            neon: { color: '#00ff41', emoji: '💚', footer: 'Neon Theme • Electric energy' },
            royal: { color: '#6a0dad', emoji: '👑', footer: 'Royal Theme • Majestic presence' },
            fire: { color: '#ff4500', emoji: '🔥', footer: 'Fire Theme • Burning passion' },
            default: { color: '#9945ff', emoji: '✨', footer: 'Default Theme • Classic style' }
        };
        
        const currentTheme = themes[profile.profile_theme] || themes.default;

        const embed = new EmbedBuilder()
            .setTitle(`${currentTheme.emoji} Profile Customization`)
            .setDescription('Customize your profile appearance and settings')
            .addFields(
                { name: '🎨 Favorite Color', value: profile.favorite_color || '#9945ff', inline: true },
                { name: '📝 Custom Title', value: profile.custom_title || 'None', inline: true },
                { name: '💬 Custom Status', value: profile.custom_status || 'None', inline: false }
            )
            .setColor(currentTheme.color)
            .setFooter({ text: currentTheme.footer });

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('customize_theme')
                    .setLabel('Change Theme')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🎭'),
                new ButtonBuilder()
                    .setCustomId('customize_color')
                    .setLabel('Change Color')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🎨'),
                new ButtonBuilder()
                    .setCustomId('customize_title')
                    .setLabel('Set Title')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📝'),
                new ButtonBuilder()
                    .setCustomId('customize_status')
                    .setLabel('Set Status')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('💬')
            );

        await interaction.reply({
            embeds: [embed],
            components: [row],
            ephemeral: true
        });
    },

    async handleProfileThemes(interaction, user) {
        const profile = await storage.getProfile(user.id);
        
        if (!profile) {
            return await interaction.reply({
                content: '❌ You need to create a profile first. Use `/profile create`.',
                ephemeral: true
            });
        }

        // Get available themes (simplified for now)
        const availableThemes = [
            { id: 1, name: 'ocean', displayName: 'Ocean', description: 'Dive into the depths', price: 0 },
            { id: 2, name: 'sunset', displayName: 'Sunset', description: 'Golden hour vibes', price: 0 },
            { id: 3, name: 'forest', displayName: 'Forest', description: 'Nature\'s embrace', price: 0 },
            { id: 4, name: 'neon', displayName: 'Neon', description: 'Electric energy', price: 0 },
            { id: 5, name: 'royal', displayName: 'Royal', description: 'Majestic presence', price: 0 },
            { id: 6, name: 'fire', displayName: 'Fire', description: 'Burning passion', price: 0 },
            { id: 7, name: 'default', displayName: 'Default', description: 'Classic style', price: 0 }
        ];
        
        // Theme-based customization for themes menu
        const themes = {
            ocean: { color: '#0077be', emoji: '🌊', footer: 'Ocean Theme • Dive into the depths' },
            sunset: { color: '#ff6b35', emoji: '🌅', footer: 'Sunset Theme • Golden hour vibes' },
            forest: { color: '#228b22', emoji: '🌲', footer: 'Forest Theme • Nature\'s embrace' },
            neon: { color: '#00ff41', emoji: '💚', footer: 'Neon Theme • Electric energy' },
            royal: { color: '#6a0dad', emoji: '👑', footer: 'Royal Theme • Majestic presence' },
            fire: { color: '#ff4500', emoji: '🔥', footer: 'Fire Theme • Burning passion' },
            default: { color: '#9945ff', emoji: '✨', footer: 'Default Theme • Classic style' }
        };
        
        const currentTheme = themes[profile.profile_theme] || themes.default;

        const embed = new EmbedBuilder()
            .setTitle(`${currentTheme.emoji} Profile Themes`)
            .setDescription('Browse and apply different themes to your profile')
            .setColor(currentTheme.color)
            .setFooter({ text: currentTheme.footer });

        // Add theme fields
        availableThemes.forEach(theme => {
            const isCurrent = profile.profile_theme === theme.name;
            const themeEmoji = themes[theme.name]?.emoji || '✨';
            
            embed.addFields({
                name: `${themeEmoji} ${theme.displayName} ${isCurrent ? '(Current)' : ''}`,
                value: `${theme.description}\nPrice: Free`,
                inline: true
            });
        });

        const row = new ActionRowBuilder()
            .addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('theme_select')
                    .setPlaceholder('Select a theme to apply or purchase')
                    .addOptions(
                        availableThemes.map(theme => {
                            const themeEmoji = themes[theme.name]?.emoji || '✨';
                            return {
                                label: theme.displayName,
                                description: `${theme.description} - Free`,
                                value: theme.name,
                                emoji: themeEmoji
                            };
                        })
                    )
            );

        await interaction.reply({
            embeds: [embed],
            components: [row],
            ephemeral: true
        });
    },

    async handleProfileBadges(interaction, user) {
        const profile = await storage.getProfile(user.id);
        
        if (!profile) {
            return await interaction.reply({
                content: '❌ You need to create a profile first. Use `/profile create`.',
                ephemeral: true
            });
        }

        const userBadges = await storage.getUserBadges(user.id);
        const allBadges = await storage.getProfileBadges();
        
        const embed = new EmbedBuilder()
            .setTitle('🏆 Profile Badges')
            .setDescription('Manage your earned badges and achievements')
            .setColor('#ffd700');

        if (userBadges.length === 0) {
            embed.addFields({
                name: 'No Badges Yet',
                value: 'Complete activities to earn badges!'
            });
        } else {
            // Group badges by rarity
            const rarityGroups = {
                legendary: [],
                epic: [],
                rare: [],
                uncommon: [],
                common: []
            };

            userBadges.forEach(badge => {
                const badgeInfo = allBadges.find(b => b.id === badge.badgeId);
                if (badgeInfo) {
                    rarityGroups[badgeInfo.rarity].push(badgeInfo);
                }
            });

            Object.entries(rarityGroups).forEach(([rarity, badges]) => {
                if (badges.length > 0) {
                    embed.addFields({
                        name: `${rarity.charAt(0).toUpperCase() + rarity.slice(1)} Badges`,
                        value: badges.map(b => `${b.iconUrl} ${b.displayName}`).join('\n'),
                        inline: true
                    });
                }
            });
        }

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('badge_display')
                    .setLabel('Manage Display')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🏆'),
                new ButtonBuilder()
                    .setCustomId('badge_progress')
                    .setLabel('View Progress')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📊')
            );

        await interaction.reply({
            embeds: [embed],
            components: [row],
            ephemeral: true
        });
    },

    async handleProfileSettings(interaction, user) {
        const profile = await storage.getProfile(user.id);
        
        if (!profile) {
            return await interaction.reply({
                content: '❌ You need to create a profile first. Use `/profile create`.',
                ephemeral: true
            });
        }

        const privacySettings = profile.privacySettings || {};
        const displayPreferences = profile.displayPreferences || {};
        
        const embed = new EmbedBuilder()
            .setTitle('⚙️ Profile Settings')
            .setDescription('Manage your profile privacy and display preferences')
            .addFields(
                { name: '🔒 Privacy Settings', value: 
                    `• Profile Visibility: ${privacySettings.profileVisible !== false ? 'Public' : 'Private'}\n` +
                    `• Show Wallet Balance: ${privacySettings.showWalletBalance !== false ? 'Yes' : 'No'}\n` +
                    `• Show Investment Data: ${privacySettings.showInvestments !== false ? 'Yes' : 'No'}\n` +
                    `• Show Activity History: ${privacySettings.showActivity !== false ? 'Yes' : 'No'}`, 
                    inline: false },
                { name: '🎨 Display Preferences', value: 
                    `• Show Badges: ${displayPreferences.showBadges !== false ? 'Yes' : 'No'}\n` +
                    `• Show Statistics: ${displayPreferences.showStats !== false ? 'Yes' : 'No'}\n` +
                    `• Show Social Links: ${displayPreferences.showSocial !== false ? 'Yes' : 'No'}\n` +
                    `• Compact View: ${displayPreferences.compactView === true ? 'Yes' : 'No'}`, 
                    inline: false }
            )
            .setColor('#9945ff');

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('settings_privacy')
                    .setLabel('Privacy')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🔒'),
                new ButtonBuilder()
                    .setCustomId('settings_display')
                    .setLabel('Display')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🎨'),
                new ButtonBuilder()
                    .setCustomId('settings_social')
                    .setLabel('Social Links')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('👥')
            );

        await interaction.reply({
            embeds: [embed],
            components: [row],
            ephemeral: true
        });
    }
};
