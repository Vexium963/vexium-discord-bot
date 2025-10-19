const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require("../utils/safeInteraction");
const xpService = require('../services/xpService');
const curatedEmojis = require('../utils/CuratedEmojiService');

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
        // 🛡️ Stability: Logging Enhancement
        console.log(`[PROFILE] User ${interaction.user.id} executing subcommand: ${interaction.options.getSubcommand()}`);
        
        try {
            // 🛡️ Stability: Interaction Deferral Safety for long-running tasks
            await interaction.deferReply({ flags: 64 });
            
            const subcommand = interaction.options.getSubcommand();
            const targetUser = interaction.options.getUser('user') || interaction.user;

            // 🛡️ Stability: Null and Type Checks
            if (!targetUser || typeof targetUser.id !== 'string') {
                console.error(`[PROFILE] Invalid target user:`, targetUser);
                return await interaction.editReply({
                    content: '❌ Unable to identify target user. Please try again.',
                });
            }

            // Check if user exists, create if not
            let user = await storage.getUserByDiscordId(targetUser.id);
            if (!user) {
                // 🛡️ Stability: No Overwrite Safeguard
                console.log(`[PROFILE] Creating new user for ${targetUser.id}`);
                user = await storage.createUser({
                    discordId: targetUser.id,
                    username: targetUser.username || 'Unknown',
                    discriminator: targetUser.discriminator || '0000',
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
                    
                    // 🛡️ Stability: Schema Guardrails
                    if (!profile || typeof profile !== 'object') {
                        console.log(`[PROFILE] No profile found for user ${user.id}`);
                        if (targetUser.id === interaction.user.id) {
                            return await interaction.editReply({
                                content: '❌ You don\'t have a profile yet. Use `/profile create` to create one.',
                            });
                        } else {
                            return await interaction.editReply({
                                content: '❌ This user doesn\'t have a profile yet.',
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

                    // 🛡️ Stability: Schema Guardrails for badges
                    const userBadges = await storage.getUserBadges(user.id);
                    const displayBadges = Array.isArray(userBadges) ? userBadges.slice(0, 5) : [];
                    
                    // 🛡️ Stability: Schema Guardrails for wallet
                    const wallet = await storage.getWallet(user.id);
                    console.log(`[PROFILE] Wallet data for user ${user.id}:`, wallet);
                    const isVerified = wallet && 
                                     typeof wallet === 'object' && 
                                     wallet.isLinked === true && 
                                     typeof wallet.phantomAddress === 'string';
                
                    // Get XP profile from XP Service
                    let xpProfile;
                    try {
                        xpProfile = await xpService.getProfile(user.id);
                    } catch (xpError) {
                        console.error('Error loading XP profile:', xpError);
                        xpProfile = {
                            level: 1,
                            globalXP: 0,
                            breakdown: { skill: 0, financial: 0, lifestyle: 0, affinity: 0 },
                            progress: { current: 0, needed: 100, pct: 0 },
                            perks: { activeBooster: false, boosterPct: 0 },
                            nextUnlock: null
                        };
                    }

                    // Generate XP progress bar using vitals-style bar
                    const progressPct = Math.min(100, Math.max(0, xpProfile.progress.pct));
                    const filled = Math.round(progressPct / 10);
                    const empty = 10 - filled;
                    const xpBar = '▰'.repeat(filled) + '▱'.repeat(empty);
                    
                    // Get wallet balance
                    const walletBalance = wallet && typeof wallet.balance === 'string' ? 
                                        parseFloat(wallet.balance).toLocaleString() : '0';
                    
                    // Get Credit Score
                    const creditService = require('../services/creditService');
                    let creditScore = 600;
                    let creditRating = 'Fair';
                    try {
                        creditScore = await creditService.getCreditScore(user.id);
                        creditRating = creditScore >= 750 ? 'Excellent' : creditScore >= 650 ? 'Good' : creditScore >= 550 ? 'Fair' : 'Poor';
                    } catch (err) {
                        console.log('Credit score unavailable, using default');
                    }
                    
                    // Get Vitals Percentage (matches /vitals view flow)
                    const { VitalityService } = require('../utils/vitality');
                    let vitalsAvg = 100;
                    let vitalsEmoji = '💚';
                    try {
                        // Use the same flow as /vitals view command
                        const vitals = await VitalityService.get(user.id);
                        if (vitals) {
                            const vi = VitalityService.computeVI(vitals);
                            vitalsAvg = Math.round(vi); // VI is the overall vitality integrity percentage
                            vitalsEmoji = vitalsAvg >= 80 ? '💚' : vitalsAvg >= 60 ? '💛' : vitalsAvg >= 40 ? '🧡' : '❤️';
                        }
                    } catch (err) {
                        console.error('Error fetching vitals for profile:', err);
                        // Default to 100% if vitals system not initialized yet
                    }
                    
                    // Prestigious Reputation Card
                    const profileEmbed = new EmbedBuilder()
                        .setColor(xpProfile.level >= 50 ? '#FFD700' : xpProfile.level >= 25 ? '#C0C0C0' : '#CD7F32')
                        .setAuthor({ 
                            name: `${targetUser.username}'s Reputation Card`,
                            iconURL: targetUser.displayAvatarURL()
                        })
                        .setDescription(
                            `╔═══════════════════════════╗\n` +
                            `   **LEVEL ${xpProfile.level}** ${curatedEmojis.get('level')} • ${xpProfile.globalXP.toLocaleString()} Total XP\n` +
                            `   \`${xpBar}\` ${progressPct.toFixed(0)}% to Level ${xpProfile.level + 1}\n` +
                            `╚═══════════════════════════╝`
                        )
                        .addFields(
                            {
                                name: `${curatedEmojis.get('skill')} Skill XP`,
                                value: `**${xpProfile.breakdown.skill.toLocaleString()}**`,
                                inline: true
                            },
                            {
                                name: `${curatedEmojis.get('gem')} Credit Score`,
                                value: `**${creditScore}** • ${creditRating}`,
                                inline: true
                            },
                            {
                                name: `${vitalsEmoji} Vitals`,
                                value: `**${vitalsAvg}%** Health`,
                                inline: true
                            },
                            {
                                name: `${curatedEmojis.get('affinity')} Social XP`,
                                value: `**${xpProfile.breakdown.affinity.toLocaleString()}**`,
                                inline: true
                            },
                            {
                                name: `${curatedEmojis.get('wallet')} Wallet`,
                                value: `**${walletBalance}** VXM\n${isVerified ? '✅ Verified' : '🔒 Unlinked'}`,
                                inline: true
                            },
                            {
                                name: `${curatedEmojis.get('trophy')} Reputation`,
                                value: `**${Math.floor(xpProfile.globalXP / 100)}** Points`,
                                inline: true
                            }
                        );

                    // Add active booster if any
                    if (xpProfile.perks.activeBooster) {
                        const boosterEnd = new Date(xpProfile.perks.boosterUntil);
                        const hoursLeft = Math.floor((boosterEnd - new Date()) / (1000 * 60 * 60));
                        profileEmbed.addFields({
                            name: `${curatedEmojis.get('boost')} Active Boost`,
                            value: `**+${xpProfile.perks.boosterPct}%** Work Payout\nExpires in ${hoursLeft}h`,
                            inline: true
                        });
                    }

                    // Show next unlock if available
                    if (xpProfile.nextUnlock) {
                        const unlockText = 
                            `Level **${xpProfile.nextUnlock.level}**\n` +
                            `${xpProfile.nextUnlock.badge}` +
                            (xpProfile.nextUnlock.apr ? `\n+${xpProfile.nextUnlock.apr}% APR` : '');
                        profileEmbed.addFields({
                            name: `${curatedEmojis.get('gift')} Next Unlock`,
                            value: unlockText,
                            inline: true
                        });
                    }

                    // Add badges if any
                    if (displayBadges.length > 0) {
                        const badgeDisplay = displayBadges.slice(0, 3).map(badge => {
                            const icon = badge && badge.iconUrl ? badge.iconUrl : curatedEmojis.get('trophy');
                            const name = badge && badge.displayName ? badge.displayName : 'Badge';
                            return `${icon} ${name}`;
                        }).join(' • ');
                        
                        profileEmbed.addFields({ 
                            name: `${curatedEmojis.get('trophy')} Achievements`,
                            value: badgeDisplay + (userBadges.length > 3 ? ` • +${userBadges.length - 3} more` : ''),
                            inline: false
                        });
                    }

                    // Add wallet link if verified
                    if (isVerified && wallet.phantomAddress) {
                        profileEmbed.addFields({
                            name: 'Phantom Wallet',
                            value: `[\`${wallet.phantomAddress.substring(0, 8)}...${wallet.phantomAddress.substring(wallet.phantomAddress.length - 8)}\`](https://solscan.io/account/${wallet.phantomAddress})`,
                            inline: false
                        });
                    }

                    // Footer with timestamp
                    const joinDate = targetUser.createdTimestamp ? 
                        new Date(targetUser.createdTimestamp).toLocaleDateString() : 'Unknown';
                    profileEmbed.setFooter({ text: `Member since ${joinDate}` })
                        .setTimestamp();

                    // Handle both slash and prefix commands properly
                    if (interaction.isCommand && interaction.isCommand()) {
                        await interaction.editReply({ embeds: [profileEmbed] });
                    } else {
                        // For prefix commands, use followUp or send to channel
                        await interaction.followUp({ embeds: [profileEmbed] });
                    }
                break;

                case 'create':
                    // 🛡️ Stability: No Overwrite Safeguard
                    const existingProfile = await storage.getProfile(user.id);
                    if (existingProfile) {
                        console.log(`[PROFILE] User ${user.id} attempted to create profile but already exists`);
                        // Handle both slash and prefix commands properly
                        if (interaction.isCommand && interaction.isCommand()) {
                            return await interaction.editReply({
                                content: '❌ You already have a profile. Use `/profile edit` to modify it.',
                            });
                        } else {
                            return await interaction.followUp({
                                content: '❌ You already have a profile. Use `/profile edit` to modify it.',
                            });
                        }
                    }

                    // 🛡️ Stability: Modal creation with safety checks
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

                    // 🛡️ Stability: Modal display safety
                    try {
                        await interaction.showModal(createModal);
                    } catch (modalError) {
                        console.error(`[PROFILE] Modal creation error:`, modalError);
                        await interaction.editReply({
                            content: '❌ Unable to display profile creation form. Please try again.',
                        });
                    }
                    break;

                case 'edit':
                    // 🛡️ Stability: Safe edit implementation
                    const userProfile = await storage.getProfile(user.id);
                    if (!userProfile) {
                        return await interaction.editReply({
                            content: '❌ You don\'t have a profile yet. Use `/profile create` to create one first.',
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

                    // 🛡️ Stability: Modal display safety
                    try {
                        await interaction.showModal(editModal);
                    } catch (modalError) {
                        console.error(`[PROFILE] Edit modal error:`, modalError);
                        await interaction.editReply({
                            content: '❌ Unable to display profile edit form. Please try again.',
                        });
                    }
                    break;

                case 'delete':
                    // 🛡️ Stability: Safe delete implementation
                    const userToDelete = await storage.getUserByDiscordId(interaction.user.id);
                    if (!userToDelete) {
                        return await interaction.editReply({
                            content: '❌ You don\'t have an economy account to delete.',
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

                    // 🛡️ Stability: Safe deletion UI display
                    try {
                        if (interaction.isCommand && interaction.isCommand()) {
                            // Slash command
                            await interaction.editReply({
                                embeds: [warningEmbed],
                                components: [confirmRow],
                            });
                        } else {
                            // Prefix command
                            await interaction.reply({
                                embeds: [warningEmbed],
                                components: [confirmRow],
                            });
                        }
                    } catch (deleteError) {
                        console.error(`[PROFILE] Delete UI error:`, deleteError);
                        await SafeInteractionHandler.safeReply(interaction, {
                            content: '❌ Unable to display deletion confirmation. Please try again.',
                        });
                    }

                    // 🛡️ Stability: Session Cleanup Fallback
                    if (!interaction.client.deletionSessions) {
                        interaction.client.deletionSessions = new Map();
                    }
                    
                    const sessionData = {
                        userId: userToDelete.id,
                        timestamp: Date.now()
                    };
                    
                    console.log(`[PROFILE] Creating deletion session:`, { discordId: interaction.user.id, sessionData });
                    interaction.client.deletionSessions.set(interaction.user.id, sessionData);

                    // 🛡️ Stability: Session timeout with cleanup
                    setTimeout(() => {
                        if (interaction.client.deletionSessions && interaction.client.deletionSessions.has(interaction.user.id)) {
                            interaction.client.deletionSessions.delete(interaction.user.id);
                            console.log(`[PROFILE] Auto-cancelled deletion session for ${interaction.user.id}`);
                        }
                    }, 30000);
                break;
        }
        
        } catch (error) {
            // 🛡️ Stability: Fail-Safe Execution Wrappers
            console.error(`[PROFILE] Error in execute function:`, error);
            
            // Check if we can still respond to the interaction
            if (!interaction.replied && !interaction.deferred) {
                await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ An error occurred while processing your profile command. Please try again.',
                    flags: 64
                });
            } else if (interaction.deferred) {
                await interaction.editReply({
                    content: '❌ An error occurred while processing your profile command. Please try again.',
                });
            }
        }
    },

    async handleCustomizeProfile(interaction, user) {
        // 🛡️ Stability: Logging Enhancement
        console.log(`[PROFILE] handleCustomizeProfile called for user ${user.id}`);
        
        try {
            const profile = await storage.getProfile(user.id);
            
            // 🛡️ Stability: Schema Guardrails
            if (!profile || typeof profile !== 'object') {
                console.log(`[PROFILE] No profile found for customization user ${user.id}`);
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ You need to create a profile first. Use `/profile create`.',
                    flags: 64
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

            // 🛡️ Stability: Null and Type Checks for customization display
            const favoriteColor = typeof profile.favorite_color === 'string' ? profile.favorite_color : '#9945ff';
            const customTitle = typeof profile.custom_title === 'string' ? profile.custom_title : 'None';
            const customStatus = typeof profile.custom_status === 'string' ? profile.custom_status : 'None';
            
            const embed = new EmbedBuilder()
                .setTitle(`${currentTheme.emoji} Profile Customization`)
                .setDescription('Customize your profile appearance and settings')
                .addFields(
                    { name: '🎨 Favorite Color', value: favoriteColor, inline: true },
                    { name: '📝 Custom Title', value: customTitle, inline: true },
                    { name: '💬 Custom Status', value: customStatus, inline: false }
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

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row],
            flags: 64
        });
        
        } catch (error) {
            // 🛡️ Stability: Fail-Safe Execution Wrappers
            console.error(`[PROFILE] Error in handleCustomizeProfile:`, error);
            
            if (!interaction.replied && !interaction.deferred) {
                await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Unable to display profile customization. Please try again.',
                    flags: 64
                });
            }
        }
    },

    async handleProfileThemes(interaction, user) {
        const profile = await storage.getProfile(user.id);
        
        if (!profile) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to create a profile first. Use `/profile create`.',
                flags: 64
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

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row],
            flags: 64
        });
    },

    async handleProfileBadges(interaction, user) {
        const profile = await storage.getProfile(user.id);
        
        if (!profile) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to create a profile first. Use `/profile create`.',
                flags: 64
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

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row],
            flags: 64
        });
    },

    async handleProfileSettings(interaction, user) {
        const profile = await storage.getProfile(user.id);
        
        if (!profile) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to create a profile first. Use `/profile create`.',
                flags: 64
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

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row],
            flags: 64
        });
    }
};
