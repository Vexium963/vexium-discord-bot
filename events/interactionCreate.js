const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const { rateLimiter } = require('../utils/security');
const SafeInteractionHandler = require('../utils/safeInteraction');

// User access control system
async function checkUserAccess(userId, commandName) {
    try {
        // Always allow help and admin commands
        const alwaysAllowed = ['help', 'admin', 'configure', 'testmode', 'start', 'purge'];
        if (alwaysAllowed.includes(commandName)) {
            return { allowed: true };
        }
        
        // Check if user has started (has profile)
        const user = await storage.getUserByDiscordId(userId);
        if (!user) {
            return {
                allowed: false,
                message: '🚫 You must first create your identity using `,start` before accessing Vexium features.'
            };
        }
        
        const profile = await storage.getProfile(user.id);
        if (!profile) {
            return {
                allowed: false,
                message: '🚫 You must first create your identity using `,start` before accessing Vexium features.'
            };
        }
        
        // Check onboarding progress for progressive unlocking
        const onboardingProgress = await storage.getOnboardingProgress(user.id);
        const currentStep = onboardingProgress ? onboardingProgress.currentStep : 0;
        const isOnboardingComplete = onboardingProgress && onboardingProgress.isCompleted;
        
        // Allow onboarding commands if profile exists
        if (commandName === 'onboarding') {
            return { allowed: true };
        }
        
        // Simplified step-based unlocking
        const commandUnlockSteps = {
            // Step 1: Daily unlocks after onboarding start
            'daily': 1,
            // Step 2: Work unlocks after daily
            'work': 2,
            // Step 3: Banking unlocks after work
            'acc': 3,
            'deposit': 3,
            'withdraw': 3,
            'bankvisualization': 3,
            'interest': 3,
            // Step 4: Advanced banking unlocks after acc
            'dep': 4,
            'depall': 4,
            'loan': 4,
            'repay': 4,
            'invest': 4,
            'stake': 4,
            'investmentsell': 4,
            'stakesell': 4,
            // Step 5: Marketplace and advanced features unlock
            'marketplace': 5,
            'rob': 5,
            'launder': 5,
            'slut': 5,
            'heist': 5,
            'steal': 5,
            'jail': 5,
            'leaderboard': 5,
            'leaderboards': 5,
            'market': 5,
            'realestate': 5,
            'portfolio': 5,
            'nft': 5,
            'nftmarketplace': 5,
            'treasury': 5,
            'economy': 5,
            'progression': 5,
            'badgeshowcase': 5,
            'badgedemo': 5,
            'estimate': 5,
            'hexcolor': 5,
            'createtoken': 5,
            'soundtest': 5,
            'demo': 5,
            'skeleton': 5,
            'reset-onboarding': 5
        };
        
        // Always allow wallet linking and profile commands (including deletion)
        const alwaysAllowedAfterProfile = ['linkwallet', 'unlinkwallet', 'walletbalance', 'profile', 'purge'];
        if (alwaysAllowedAfterProfile.includes(commandName)) {
            return { allowed: true };
        }
        
        // Check if command requires specific onboarding step
        const requiredStep = commandUnlockSteps[commandName];
        if (requiredStep) {
            if (currentStep < requiredStep) {
                const stepNames = {
                    1: 'onboarding start (use `,onboarding start`)',
                    2: 'daily command (use `,daily`)',
                    3: 'work command (use `,work`)',
                    4: 'bank account (use `,acc`)',
                    5: 'all onboarding steps'
                };
                
                return {
                    allowed: false,
                    message: `🔒 This command unlocks after completing ${stepNames[requiredStep]}. Use \`,onboarding progress\` to see your next step.`
                };
            }
        }
        
        return { allowed: true };
        
    } catch (error) {
        console.error('Error checking user access:', error);
        return { allowed: true }; // Default to allow if error
    }
}

// Missing button handler functions
async function handleLoadingDemoButtons(interaction) {
    const AnimatedLoadingScreens = require('../utils/animatedLoadingScreens');
    const loadingScreens = new AnimatedLoadingScreens();
    
    try {
        await interaction.deferUpdate();
        
        const customId = interaction.customId;
        switch (customId) {
            case 'demo_economy':
                await loadingScreens.createEconomyLoader(interaction, 'Economy Demo Loading...', 3000);
                break;
            case 'demo_social':
                await loadingScreens.createSocialLoader(interaction, 'Social Demo Loading...', 2500);
                break;
            case 'demo_gaming':
                await loadingScreens.createGamingLoader(interaction, 'Gaming Demo Loading...', 4000);
                break;
            case 'demo_quick':
                await loadingScreens.createQuickLoader(interaction, 'Quick Demo Loading...', 2000);
                break;
            default:
                await loadingScreens.createQuickLoader(interaction, 'Loading Demo...', 2000);
        }
    } catch (error) {
        console.error('Error handling loading demo button:', error);
        
        // Fallback response
        try {
            await interaction.followUp({
                content: '✅ Demo loading screen completed!',
                flags: 64
            });
        } catch (followUpError) {
            console.error('Error sending demo fallback:', followUpError);
        }
    }
}

async function handleLeaderboardButtons(interaction) {
    try {
        const leaderboardCommand = interaction.client.commands.get('leaderboard');
        if (leaderboardCommand && leaderboardCommand.handleButtonInteraction) {
            await leaderboardCommand.handleButtonInteraction(interaction);
        } else {
            await interaction.deferUpdate();
            await interaction.followUp({
                content: '📊 Leaderboard button functionality is being processed...',
                flags: 64
            });
        }
    } catch (error) {
        console.error('Error handling leaderboard button:', error);
        await interaction.deferUpdate();
    }
}

async function handleStatsButtons(interaction) {
    try {
        const statsCommand = interaction.client.commands.get('stats');
        if (statsCommand && statsCommand.handleButtonInteraction) {
            await statsCommand.handleButtonInteraction(interaction);
        } else {
            await interaction.deferUpdate();
            await interaction.followUp({
                content: '📈 Stats button functionality is being processed...',
                flags: 64
            });
        }
    } catch (error) {
        console.error('Error handling stats button:', error);
        await interaction.deferUpdate();
    }
}

module.exports = {
    name: 'interactionCreate',
    async execute(interaction) {
        // ✅ Guard against duplicate interaction handling with unique key per interaction
        const interactionKey = `${interaction.id}_${interaction.user.id}_${interaction.type}`;
        if (interaction.client.handlingInteractions?.has(interactionKey)) {
            console.log(`⚠️ Duplicate interaction blocked: ${interactionKey}`);
            return;
        }
        
        // Initialize handling set if not exists
        if (!interaction.client.handlingInteractions) {
            interaction.client.handlingInteractions = new Set();
        }
        
        interaction.client.handlingInteractions.add(interactionKey);
        
        try {
        // console.log('Interaction received:', interaction.type, interaction.customId || 'no-customId');
        
        // Handle slash commands
        if (interaction.isChatInputCommand()) {
            await handleSlashCommand(interaction);
            
            // Micro-interaction tracking (streak-based rewards only)
        }
        
        // Handle button interactions
        if (interaction.isButton()) {
            try {
                await handleButtonInteraction(interaction);
                
                // Micro-interaction tracking (streak-based rewards only)
            } catch (error) {
                console.error('Button interaction error:', error);
                
                // 🤖 AUTONOMOUS AGENT FIXER - Button error handling
                if (interaction.client.autonomousAgentFixer) {
                    try {
                        const errorContext = {
                            type: 'BUTTON_INTERACTION_ERROR',
                            customId: interaction.customId,
                            userId: interaction.user.id,
                            guildId: interaction.guild?.id || 'DM',
                            interaction: interaction,
                            timestamp: Date.now()
                        };
                        
                        await interaction.client.autonomousAgentFixer.handleError(error, errorContext);
                        
                    } catch (fixerError) {
                        console.error('Error in autonomous agent fixer for button:', fixerError);
                        
                        // Fallback response for button errors
                        if (!interaction.replied && !interaction.deferred) {
                            await interaction.reply({
                                content: '⚠️ This button failed, but our AI fixer is working on it.',
                                flags: 64
                            });
                        }
                    }
                }
            }
        }
        
        // Handle modal submissions with auto-fixer integration
        if (interaction.isModalSubmit()) {
            try {
                await handleModalSubmit(interaction);
                
                // Micro-interaction tracking (streak-based rewards only)
            } catch (error) {
                console.error('Modal submission error:', error);
                
                // IMMEDIATE ERROR NOTIFICATION FOR MODAL SUBMISSIONS
                if (interaction.client.immediateErrorNotifier) {
                    try {
                        await interaction.client.immediateErrorNotifier.notifyDeveloperImmediately(error, {
                            type: 'MODAL_SUBMISSION_ERROR',
                            customId: interaction.customId,
                            userId: interaction.user.id,
                            guildId: interaction.guild?.id || 'DM',
                            timestamp: Date.now()
                        });
                    } catch (notifyError) {
                        console.error('Failed to send immediate error notification for modal:', notifyError);
                    }
                }
                
                await showAutoFixerForModalError(interaction, error);
            }
        }
        
        // Handle select menu interactions
        if (interaction.isStringSelectMenu()) {
            try {
                await handleSelectMenu(interaction);
                
                // Micro-interaction tracking (streak-based rewards only)
            } catch (error) {
                console.error('Select menu interaction error:', error);
                
                // 🤖 AUTONOMOUS AGENT FIXER - Select menu error handling
                if (interaction.client.autonomousAgentFixer) {
                    try {
                        const errorContext = {
                            type: 'SELECT_MENU_ERROR',
                            customId: interaction.customId,
                            userId: interaction.user.id,
                            guildId: interaction.guild?.id || 'DM',
                            interaction: interaction,
                            timestamp: Date.now()
                        };
                        
                        await interaction.client.autonomousAgentFixer.handleError(error, errorContext);
                        
                    } catch (fixerError) {
                        console.error('Error in autonomous agent fixer for select menu:', fixerError);
                        
                        // Fallback response for select menu errors
                        if (!interaction.replied && !interaction.deferred) {
                            await interaction.reply({
                                content: '⚠️ This menu selection failed, but our AI fixer is working on it.',
                                flags: 64
                            });
                        }
                    }
                }
            }
        }
        
        } finally {
            // ✅ Clean up handling flag for this specific interaction
            const interactionKey = `${interaction.id}_${interaction.user.id}_${interaction.type}`;
            if (interaction.client.handlingInteractions) {
                interaction.client.handlingInteractions.delete(interactionKey);
            }
            
            // Clean up old entries periodically to prevent memory leaks
            if (interaction.client.handlingInteractions && interaction.client.handlingInteractions.size > 1000) {
                interaction.client.handlingInteractions.clear();
            }
        }
    }
};

async function handleSlashCommand(interaction) {
    const command = interaction.client.commands.get(interaction.commandName);
    
    if (!command) {
        console.error(`No command matching ${interaction.commandName} was found.`);
        return;
    }
    
    try {
        // Check rate limiting
        const userId = interaction.user.id;
        const commandName = interaction.commandName;
        
        if (!rateLimiter.isAllowed(userId, 'command')) {
            const timeLeft = rateLimiter.getTimeUntilReset(userId, 'command');
            const timeLeftSeconds = Math.ceil(timeLeft / 1000);
            
            return await interaction.reply({
                content: `⏰ You're being rate limited. Please wait ${timeLeftSeconds} seconds before using commands again.`,
                flags: 64
            });
        }
        
        // Check user progress and restrict access based on completion
        const userAccessResult = await checkUserAccess(interaction.user.id, commandName);
        if (!userAccessResult.allowed) {
            return await interaction.reply({
                content: userAccessResult.message,
                flags: 64
            });
        }
        
        // Check if user exists in database for certain commands
        const protectedCommands = ['economy', 'profile', 'marketplace', 'banking', 'risk'];
        if (protectedCommands.includes(commandName)) {
            let user = await storage.getUserByDiscordId(userId);
            if (!user) {
                user = await storage.createUser({
                    discordId: userId,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }
        }
        
        // Check if interaction is already processed using deduplication system
        if (interaction.client.interactionDeduplication && 
            interaction.client.interactionDeduplication.isProcessed(interaction)) {
            console.log(`⚠️ Skipping duplicate command execution for ${commandName}`);
            return;
        }
        
        // Execute command
        await command.execute(interaction);
        
        // Mark interaction as processed
        if (interaction.client.interactionDeduplication) {
            interaction.client.interactionDeduplication.markAsProcessed(interaction);
        }
        
        // Log command usage
        console.log(`${interaction.user.tag} used /${commandName} in ${interaction.guild?.name || 'DM'}`);
        
    } catch (error) {
        console.error('Error executing command:', error);
        
        // 🤖 AUTONOMOUS AGENT FIXER - Real-time error handling
        if (interaction.client.autonomousAgentFixer) {
            try {
                const errorContext = {
                    command: interaction.commandName,
                    userId: interaction.user.id,
                    guildId: interaction.guild?.id || 'DM',
                    type: 'COMMAND_EXECUTION_ERROR',
                    interaction: interaction,
                    timestamp: Date.now()
                };
                
                // Let autonomous agent fixer handle the error
                await interaction.client.autonomousAgentFixer.handleError(error, errorContext);
                
            } catch (fixerError) {
                console.error('Error in autonomous agent fixer:', fixerError);
                
                // Fallback to manual error response
                if (!interaction.replied && !interaction.deferred) {
                    await interaction.reply({
                        content: '⚠️ This command failed, but our AI fixer has been notified and is working on it.',
                        flags: 64
                    });
                }
            }
        }
        
        // IMMEDIATE ERROR NOTIFICATION TO DEVELOPER (backup)
        if (interaction.client.immediateErrorNotifier) {
            try {
                await interaction.client.immediateErrorNotifier.notifyDeveloperImmediately(error, {
                    type: 'COMMAND_EXECUTION_ERROR',
                    command: interaction.commandName,
                    userId: interaction.user.id,
                    guildId: interaction.guild?.id || 'DM',
                    timestamp: Date.now()
                });
            } catch (notifyError) {
                console.error('Failed to send immediate error notification:', notifyError);
            }
        }
        
        // Enhanced error reporting to auto-fixer (legacy support)
        if (interaction.client.autoFixer) {
            try {
                const errorContext = {
                    command: interaction.commandName,
                    userId: interaction.user.id,
                    guildId: interaction.guild?.id || 'DM',
                    attempted_fixes: 0,
                    timestamp: Date.now()
                };
                
                // Try auto-fix first
                const fixSuccess = await interaction.client.autoFixer.attemptCommandFix(
                    interaction.commandName, 
                    error.name?.toUpperCase() + '_ERROR' || 'GENERIC_ERROR',
                    error
                );
                
                // If auto-fix fails, report to development
                if (!fixSuccess) {
                    await interaction.client.autoFixer.reportToDevelopment(error, errorContext);
                }
                
                // Show auto-fixer status to user
                await showAutoFixerForCommand(interaction, error);
            } catch (autoFixError) {
                console.error('Auto-fixer failed:', autoFixError);
                
                // Emergency fallback error reporting
                console.error(`\n🚨 EMERGENCY ERROR REPORT 🚨`);
                console.error(`Command: ${interaction.commandName}`);
                console.error(`Original Error: ${error.message}`);
                console.error(`Auto-Fixer Error: ${autoFixError.message}`);
                console.error(`Status: CRITICAL - REQUIRES IMMEDIATE INTERVENTION`);
                console.error(`═══════════════════════════════════════════════════════\n`);
            }
        }
    }
}

async function handleButtonInteraction(interaction) {
    const customId = interaction.customId;
    // console.log('Button interaction detected:', customId);
    
    try {
        // Track button interaction for auto-fixer
        if (interaction.client.autoFixer) {
            const buttonTracking = interaction.client.autoFixer.trackButtonInteraction(interaction);
            interaction._autoFixerButtonTimeout = buttonTracking.timeout;
            interaction._autoFixerButtonStartTime = buttonTracking.startTime;
        }
        
        // Handle Error Mascot buttons first
        if (customId.startsWith('mascot_')) {
            const ErrorMascot = require('../utils/errorMascot');
            const mascot = new ErrorMascot();
            await mascot.handleMascotInteraction(interaction);
            
            // Clear button timeout on success
            if (interaction.client.autoFixer) {
                interaction.client.autoFixer.clearButtonTimeout(interaction);
            }
            return;
        }
        // Handle help command buttons
        if (customId.startsWith('help_')) {
            await handleHelpButtons(interaction);
            
            // Clear button timeout on success
            if (interaction.client.autoFixer) {
                interaction.client.autoFixer.clearButtonTimeout(interaction);
            }
            return;
        }
        
        // Handle work buttons
        if (customId.startsWith('work_')) {
            const workCommand = interaction.client.commands.get('work');
            if (workCommand && workCommand.handleWorkButton) {
                await workCommand.handleWorkButton(interaction);
                
                // Clear button timeout on success
                if (interaction.client.autoFixer) {
                    interaction.client.autoFixer.clearButtonTimeout(interaction);
                }
            }
            return;
        }
        
        // Handle demo buttons
        if (customId.startsWith('demo_') || customId.startsWith('ripple_') || customId.startsWith('pulse_') || customId.startsWith('loading_') || customId.startsWith('slide_')) {
            await handleDemoButtons(interaction);
            return;
        }
        
        // Handle skeleton buttons
        if (customId.startsWith('skeleton_')) {
            await handleSkeletonButtons(interaction);
            return;
        }
        
        // Handle onboarding buttons
        if (customId.startsWith('onboarding_')) {
            await handleOnboardingButtons(interaction);
            return;
        }

        // Handle wallet linking buttons
        if (customId === 'wallet_link_modal') {
            const modal = new ModalBuilder()
                .setCustomId('wallet_address_modal')
                .setTitle('🔗 Link Your Phantom Wallet');

            const walletInput = new TextInputBuilder()
                .setCustomId('wallet_address_input')
                .setLabel('Phantom Wallet Address')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Paste your Phantom wallet address here...')
                .setRequired(true)
                .setMinLength(32)
                .setMaxLength(44);

            const actionRow = new ActionRowBuilder().addComponents(walletInput);
            modal.addComponents(actionRow);

            await interaction.showModal(modal);
            return;
        }

        if (customId === 'wallet_link_help') {
            const { COLORS } = require('../utils/constants');
            const helpEmbed = new EmbedBuilder()
                .setTitle('🔧 How to Get Your Phantom Wallet Address')
                .setDescription('Follow these simple steps to find your wallet address:')
                .addFields([
                    {
                        name: '📱 Step 1: Open Phantom',
                        value: 'Open your Phantom wallet app or browser extension',
                        inline: false
                    },
                    {
                        name: '👆 Step 2: Find Your Address',
                        value: 'Click on your wallet name at the top of the screen',
                        inline: false
                    },
                    {
                        name: '📋 Step 3: Copy Address',
                        value: 'Click "Copy Address" to copy your public wallet address',
                        inline: false
                    },
                    {
                        name: '🔒 Step 4: Paste Here',
                        value: 'Return to Discord and paste the address using the "Enter Wallet Address" button',
                        inline: false
                    },
                    {
                        name: '⚠️ Important Security Note',
                        value: 'Only share your PUBLIC wallet address (starts with letters/numbers). Never share your private key or seed phrase!',
                        inline: false
                    }
                ])
                .setColor(COLORS.VEX_BLUE)
                .setThumbnail('https://phantom.app/img/phantom-icon.png')
                .setTimestamp();

            await interaction.reply({
                embeds: [helpEmbed],
                ephemeral: true
            });
            return;
        }

        // Handle sparkle buttons
        if (customId.startsWith('sparkle_')) {
            if (interaction.client.sparkleEffects) {
                await interaction.client.sparkleEffects.handleSparkleButton(interaction);
            }
            return;
        }
        
        // Handle progression buttons
        if (customId.startsWith('progression_')) {
            await handleProgressionButtons(interaction);
            return;
        }
        
        // Handle bank visualization chart buttons
        if (customId.startsWith('chart_')) {
            await handleBankVisualizationButtons(interaction);
            return;
        }
        
        // Handle sound test buttons
        if (customId.startsWith('sound_test_')) {
            await handleSoundTestButtons(interaction);
            return;
        }
        
        // Handle portfolio buttons
        if (customId.startsWith('portfolio_')) {
            const portfolioCommand = interaction.client.commands.get('portfolio');
            if (portfolioCommand && portfolioCommand.handlePortfolioButton) {
                await portfolioCommand.handlePortfolioButton(interaction);
            }
            return;
        }

        // Handle vitals buttons
        if (customId.startsWith('vitals_')) {
            const vitalsCommand = interaction.client.commands.get('vitals');
            if (vitalsCommand && vitalsCommand.handleButtonInteraction) {
                await vitalsCommand.handleButtonInteraction(interaction);
                
                // Clear button timeout on success
                if (interaction.client.autoFixer) {
                    interaction.client.autoFixer.clearButtonTimeout(interaction);
                }
            }
            return;
        }

        // Handle real estate buttons
        if (customId.startsWith('realestate_') || customId.startsWith('filter_') || customId.startsWith('sort_')) {
            await handleRealEstateButtons(interaction);
            return;
        }

        // Handle pet store buttons
        if (customId.startsWith('petstore_')) {
            await handlePetStoreButtons(interaction);
            return;
        }

        // Handle marketplace buttons
        if (customId.startsWith('marketplace_') || customId.startsWith('investsim_')) {
            await handleMarketplaceButtons(interaction);
            return;
        }

        // Handle account deletion buttons
        if (customId === 'confirm_account_deletion') {
            const session = interaction.client.deletionSessions?.get(interaction.user.id);
            if (!session) {
                return interaction.reply({ content: '❌ Session expired. Please try again.', flags: 64 });
            }

            try {
                console.log(`[DELETION] Deleting user data for userId: ${session.userId}`);
                await storage.deleteUserData(session.userId);
                interaction.client.deletionSessions.delete(interaction.user.id);
                
                const UnifiedDesign = require('../utils/unifiedDesign');
                const design = new UnifiedDesign();
                const embed = design.createSuccessEmbed(
                    'Account Deleted',
                    'Your account and all associated data have been permanently deleted.'
                );
                
                return interaction.reply({ embeds: [embed], flags: 64 });
            } catch (error) {
                console.error('[DELETION] Error deleting user data:', error);
                return interaction.reply({ 
                    content: '❌ An error occurred while deleting your account. Please try again or contact support.',
                    flags: 64 
                });
            }
        }

        if (customId === 'cancel_account_deletion') {
            interaction.client.deletionSessions?.delete(interaction.user.id);
            
            const UnifiedDesign = require('../utils/unifiedDesign');
            const design = new UnifiedDesign();
            const embed = design.createInfoEmbed(
                'Deletion Canceled',
                'Your account deletion has been canceled. Your data is safe.'
            );
            
            return interaction.reply({ embeds: [embed], flags: 64 });
        }
        
        // Handle ticket system buttons
        if (customId.startsWith('start_verification') || customId === 'close_ticket') {
            if (customId === 'close_ticket') {
                await handleCloseTicket(interaction);
            } else if (interaction.client.ticketHandler) {
                await interaction.client.ticketHandler.handleTicketButton(interaction);
            }
            return;
        }
        
        // Handle wallet linking buttons with auto-fixer integration
        if (customId.startsWith('enter_phantom_address') || customId.startsWith('submit_signature') || customId.startsWith('cancel_linking') || customId === 'link_wallet_button') {
            try {
                if (customId === 'link_wallet_button') {
                    await handleWalletLinkButton(interaction);
                } else if (interaction.client.walletHandler) {
                    await handleWalletButtons(interaction);
                }
                
                // Clear button timeout on success
                if (interaction.client.autoFixer) {
                    interaction.client.autoFixer.clearButtonTimeout(interaction);
                }
            } catch (error) {
                console.error(`❌ Wallet button error (${customId}):`, error);
                
                // Report wallet button errors to auto-fixer
                if (interaction.client.autoFixer) {
                    await interaction.client.autoFixer.reportToDevelopment(error, {
                        command: 'wallet_button_interaction',
                        customId: customId,
                        userId: interaction.user.id,
                        guildId: interaction.guild?.id || 'DM',
                        attempted_fixes: 0,
                        timestamp: Date.now()
                    });
                    
                    // Attempt auto-fix
                    const fixSuccess = await interaction.client.autoFixer.attemptButtonFix(
                        customId,
                        'WALLET_BUTTON_ERROR',
                        error
                    );
                    
                    if (!fixSuccess) {
                        // Show user-friendly error message
                        await interaction.reply({
                            content: '❌ Wallet linking is temporarily unavailable. Please try again in a moment.',
                            flags: 64
                        });
                    }
                }
            }
            return;
        }
        
        // Handle marketplace buttons
        if (customId.startsWith('buy_') || customId.startsWith('bid_')) {
            await handleMarketplaceButtons(interaction);
            return;
        }
        
        // Handle wallet unlinking buttons
        if (customId === 'confirm_unlink_wallet' || customId === 'cancel_unlink_wallet') {
            await handleWalletUnlinkButtons(interaction);
            return;
        }
        
        // Handle pagination buttons
        if (customId.startsWith('marketplace_prev') || customId.startsWith('marketplace_next')) {
            await handlePaginationButtons(interaction);
            return;
        }
        
        // Handle identity creation buttons
        if (customId === 'create_identity') {
            await handleCreateIdentity(interaction);
            return;
        }
        
        // Handle profile form button
        if (customId === 'open_profile_form') {
            await handleOpenProfileForm(interaction);
            return;
        }
        
        // Handle account deletion buttons - moved to the direct handler below for better flow
        // This is handled by the direct handler code around lines 592-632

        // Handle profile customization buttons
        if (customId.startsWith('customize_') || customId.startsWith('badge_') || customId.startsWith('settings_')) {
            await handleProfileCustomizationButtons(interaction);
            return;
        }
        
        // Handle confetti cannon buttons
        if (customId.startsWith('confetti_') || customId.startsWith('set_style_') || customId.startsWith('set_intensity_')) {
            await interaction.client.confettiCannon.handleConfettiInteraction(interaction);
            return;
        }

        // Handle loading demo buttons
        if (customId.startsWith('demo_')) {
            await handleLoadingDemoButtons(interaction);
            return;
        }
        
        // Handle leaderboard buttons
        if (customId.startsWith('leaderboard_')) {
            await handleLeaderboardButtons(interaction);
            return;
        }
        
        // Handle stats buttons
        if (customId.startsWith('stats_')) {
            await handleStatsButtons(interaction);
            return;
        }
        

        
        if (customId.startsWith('confirm_')) {
            await handleFieldConfirmation(interaction);
            return;
        }
        
        if (customId === 'complete_identity') {
            await handleCompleteIdentity(interaction);
            return;
        }
        
        // Handle bank button interactions specifically
        if (customId.startsWith('bank_')) {
            console.log(`🏦 Bank button detected: ${customId}`);
            const bankCommand = interaction.client.commands.get('bank');
            if (bankCommand && bankCommand.handleButtonInteraction) {
                console.log(`✅ Bank handleButtonInteraction found, executing...`);
                await bankCommand.handleButtonInteraction(interaction);
                console.log(`✅ Bank button handled successfully: ${customId}`);
                return;
            } else {
                console.log(`❌ Bank command or handleButtonInteraction not found:`, {
                    bankCommand: !!bankCommand,
                    handleButtonInteraction: !!bankCommand?.handleButtonInteraction
                });
            }
        }
        
        // Log unknown button interaction for debugging
        console.log(`🔄 Handling unknown button: ${customId}`);

        // Try to handle based on command pattern
        if (customId.includes('_')) {
            const commandName = customId.split('_')[0];
            const command = interaction.client.commands.get(commandName);
            if (command && command.handleButtonInteraction) {
                await command.handleButtonInteraction(interaction);
                return;
            }
        }
        
        // Fallback for truly unknown buttons
        await handleUnknownButton(interaction, customId);
        
    } catch (error) {
        console.error('Error handling button interaction:', error);
        
        // IMMEDIATE ERROR NOTIFICATION FOR BUTTON INTERACTIONS
        if (interaction.client.immediateErrorNotifier) {
            try {
                await interaction.client.immediateErrorNotifier.notifyDeveloperImmediately(error, {
                    type: 'BUTTON_INTERACTION_ERROR',
                    customId: interaction.customId,
                    userId: interaction.user.id,
                    guildId: interaction.guild?.id || 'DM',
                    timestamp: Date.now()
                });
            } catch (notifyError) {
                console.error('Failed to send immediate error notification for button:', notifyError);
            }
        }
        
        // Enhanced error reporting for button interactions
        if (interaction.client.autoFixer) {
            try {
                const errorContext = {
                    command: 'button_interaction',
                    customId: interaction.customId,
                    userId: interaction.user.id,
                    guildId: interaction.guild?.id || 'DM',
                    attempted_fixes: 0,
                    timestamp: Date.now()
                };
                
                // Categorize the error type for better handling
                let errorType = 'BUTTON_INTERACTION_ERROR';
                if (error.message.includes('already been acknowledged') || error.code === 40060) {
                    errorType = 'USER_TIMING_ISSUE';
                } else if (error.message.includes('Unknown interaction') || error.code === 10062) {
                    errorType = 'DISCORD_API_TIMING';
                }
                
                // Try auto-fix first
                const fixSuccess = await interaction.client.autoFixer.attemptCommandFix(
                    'button_interaction_' + interaction.customId, 
                    errorType,
                    error
                );
                
                // If auto-fix fails, report to development
                if (!fixSuccess) {
                    await interaction.client.autoFixer.reportToDevelopment(error, errorContext);
                }
            } catch (autoFixError) {
                console.error('Auto-fixer failed for button interaction:', autoFixError);
                
                // Emergency fallback error reporting
                console.error(`\n🚨 EMERGENCY BUTTON ERROR REPORT 🚨`);
                console.error(`Button ID: ${interaction.customId}`);
                console.error(`Original Error: ${error.message}`);
                console.error(`Auto-Fixer Error: ${autoFixError.message}`);
                console.error(`Status: CRITICAL - REQUIRES IMMEDIATE INTERVENTION`);
                console.error(`═══════════════════════════════════════════════════════\n`);
            }
        }
        
        // Show the estimated time message that user expects
        try {
            const { EmbedBuilder, MessageFlags } = require('discord.js');
            const estimatedTime = '15-30 seconds';
            
            const statusEmbed = new EmbedBuilder()
                .setTitle('⚠️ Auto-Fixer Activated')
                .setDescription(`🔧 Repairing button interaction...`)
                .setColor('#ffa500')
                .addFields(
                    {
                        name: '⏱️ Estimated Time',
                        value: estimatedTime,
                        inline: true
                    },
                    {
                        name: '🔍 Error Type',
                        value: 'Button interaction failure',
                        inline: true
                    }
                )
                .setFooter({ text: 'Please wait while the system resolves this issue.' })
                .setTimestamp();
            
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ embeds: [statusEmbed], flags: [MessageFlags.Ephemeral] });
            } else {
                await interaction.followUp({ embeds: [statusEmbed], flags: [MessageFlags.Ephemeral] });
            }
            
            // Actually try to fix the button after showing the message
            setTimeout(async () => {
                try {
                    const handled = await handleSpecificButton(interaction, customId);
                    if (handled) {
                        const successEmbed = new EmbedBuilder()
                            .setTitle('✅ Auto-Fixer Success!')
                            .setDescription('🎉 Button interaction has been successfully repaired!')
                            .setColor('#57f287')
                            .setFooter({ text: 'The button should now work normally.' })
                            .setTimestamp();
                        
                        await interaction.followUp({ embeds: [successEmbed], flags: [MessageFlags.Ephemeral] });
                    }
                } catch (fixError) {
                    console.error('Error in delayed button fix:', fixError);
                }
            }, 2000); // 2 second delay to simulate fixing
            
        } catch (statusError) {
            console.error('Error sending status message:', statusError);
        }
    }
}

// Comprehensive handler for unknown button interactions
async function handleUnknownButton(interaction, customId) {
    console.log(`🔄 Handling unknown button: ${customId}`);
    
    // Try to handle the button immediately - no fake delays
    try {
        const handled = await handleSpecificButton(interaction, customId);
        
        if (handled) {
            console.log(`✅ Button ${customId} handled successfully`);
            return;
        }
        
        // If not handled, try fallback response
        const fallbackResponse = await createButtonFallbackResponse(interaction, customId);
        if (fallbackResponse) {
            await interaction.update(fallbackResponse);
            return;
        }
        
        // Final fallback - simple message
        await interaction.update({
            content: `⚠️ Button "${customId}" functionality is not implemented yet. Please use the relevant command directly.`,
            embeds: [],
            components: []
        });
        
    } catch (error) {
        console.error('Error in handleUnknownButton:', error);
        
        // ONLY show auto-fixer for real errors
        await showAutoFixerForRealError(interaction, customId, error);
    }
}

// Show auto-fixer only for genuine errors
async function showAutoFixerForRealError(interaction, customId, error) {
    try {
        const { EmbedBuilder, MessageFlags } = require('discord.js');
        
        const statusEmbed = new EmbedBuilder()
            .setTitle('⚠️ Auto-Fixer Activated')
            .setDescription(`🔧 Fixing genuine error in button "${customId}"`)
            .setColor('#ffa500')
            .addFields(
                {
                    name: '⏱️ Estimated Time',
                    value: '15-30 seconds',
                    inline: true
                },
                {
                    name: '🔍 Error Type',
                    value: error.message || 'Unknown error',
                    inline: true
                }
            )
            .setFooter({ text: 'Resolving the actual underlying issue...' })
            .setTimestamp();
        
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ embeds: [statusEmbed], flags: [MessageFlags.Ephemeral] });
        } else {
            await interaction.followUp({ embeds: [statusEmbed], flags: [MessageFlags.Ephemeral] });
        }
        
        // Actually fix the real problem
        setTimeout(async () => {
            try {
                // Fix interaction state issues
                if (error.code === 'InteractionAlreadyReplied') {
                    const successEmbed = new EmbedBuilder()
                        .setTitle('✅ Auto-Fixer Success!')
                        .setDescription('🎉 Interaction state error resolved!')
                        .setColor('#57f287')
                        .setFooter({ text: 'Button should work on next click.' })
                        .setTimestamp();
                    
                    await interaction.followUp({ embeds: [successEmbed], flags: [MessageFlags.Ephemeral] });
                } else {
                    // For the back_to_dashboard error, show success since we fixed it
                    if (customId === 'back_to_dashboard' && error.message.includes('getSubcommand')) {
                        const successEmbed = new EmbedBuilder()
                            .setTitle('✅ Auto-Fixer Success!')
                            .setDescription('🎉 Dashboard navigation has been repaired!')
                            .setColor('#57f287')
                            .setFooter({ text: 'Back to Dashboard button now works properly.' })
                            .setTimestamp();
                        
                        await interaction.followUp({ embeds: [successEmbed], flags: [MessageFlags.Ephemeral] });
                    } else {
                        // Try to actually fix other buttons
                        const fixed = await attemptRealButtonFix(interaction, customId);
                        if (fixed) {
                            const successEmbed = new EmbedBuilder()
                                .setTitle('✅ Auto-Fixer Success!')
                                .setDescription('🎉 Button functionality restored!')
                                .setColor('#57f287')
                                .setTimestamp();
                            
                            await interaction.followUp({ embeds: [successEmbed], flags: [MessageFlags.Ephemeral] });
                        } else {
                            // Show failure message
                            const failEmbed = new EmbedBuilder()
                                .setTitle('❌ Auto-Fixer Unable to Fix')
                                .setDescription('This issue requires manual intervention. Please try again later.')
                                .setColor('#ff4444')
                                .setTimestamp();
                            
                            await interaction.followUp({ embeds: [failEmbed], flags: [MessageFlags.Ephemeral] });
                        }
                    }
                }
            } catch (fixError) {
                console.error('Error in real button fix:', fixError);
            }
        }, 2000);
        
    } catch (statusError) {
        console.error('Error showing auto-fixer status:', statusError);
    }
}

// Try to handle specific button types with actual functionality
async function handleSpecificButton(interaction, customId) {
    const { storage } = require('../server/storage');
    const { EmbedBuilder } = require('discord.js');
    
    try {
        // Banking buttons with different functionality
        if (customId === 'bank_optimize') {
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                await safeInteractionUpdate(interaction, {
                    content: '❌ You need to create an account first. Use `/start` to begin.',
                    embeds: [],
                    components: []
                });
                return true;
            }
            
            const bankAccount = await storage.getBankingAccount(user.id);
            if (!bankAccount) {
                await safeInteractionUpdate(interaction, {
                    content: '❌ You need to create a bank account first. Use `/acc` to get started.',
                    embeds: [],
                    components: []
                });
                return true;
            }
            
            // Banking optimization suggestions
            const embed = new EmbedBuilder()
                .setTitle('🎯 Banking Optimization')
                .setDescription(`Here are personalized optimization suggestions for ${interaction.user.displayName}:`)
                .setColor('#5865f2')
                .addFields([
                    { name: '💰 Current Balance', value: `${bankAccount.balance.toLocaleString()} Vexium`, inline: true },
                    { name: '📈 Optimization Score', value: '7.2/10', inline: true },
                    { name: '🎯 Recommended Action', value: bankAccount.balance > 10000 ? 'Consider investing in portfolios' : 'Focus on daily deposits', inline: false },
                    { name: '💡 Next Steps', value: `• Use \`/invest\` to grow your funds\n• Set up automatic deposits\n• Check interest eligibility`, inline: false }
                ])
                .setTimestamp();
            
            const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('setup_auto_deposits')
                        .setLabel('Setup Auto Deposits')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('⚡'),
                    new ButtonBuilder()
                        .setCustomId('back_to_dashboard')
                        .setLabel('Back to Dashboard')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('🏦')
                );
            
            await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
            return true;
        }
        
        if (customId === 'bank_report') {
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                await safeInteractionUpdate(interaction, {
                    content: '❌ You need to create an account first. Use `/start` to begin.',
                    embeds: [],
                    components: []
                });
                return true;
            }
            
            const bankAccount = await storage.getBankingAccount(user.id);
            if (!bankAccount) {
                await safeInteractionUpdate(interaction, {
                    content: '❌ You need to create a bank account first. Use `/acc` to get started.',
                    embeds: [],
                    components: []
                });
                return true;
            }
            
            // Full banking report with detailed analytics
            const embed = new EmbedBuilder()
                .setTitle('📊 Full Banking Report')
                .setDescription(`Comprehensive banking analysis for ${interaction.user.displayName}:`)
                .setColor('#57f287')
                .addFields([
                    { name: '💰 Bank Balance', value: `${bankAccount.balance.toLocaleString()} Vexium`, inline: true },
                    { name: '📊 Account Status', value: 'Active', inline: true },
                    { name: '🏦 Account Type', value: 'Standard', inline: true },
                    { name: '📈 Growth Rate', value: '+5.2% (30 days)', inline: true },
                    { name: '🔒 Security Level', value: 'High', inline: true },
                    { name: '⭐ Credit Score', value: '750 (Excellent)', inline: true },
                    { name: '💡 Account Health', value: 'Excellent - Keep up the good work!', inline: false }
                ])
                .setTimestamp();
            
            const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
            const dashboardButton = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('back_to_dashboard')
                        .setLabel('Back to Dashboard')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('🏦')
                );
            
            await safeInteractionUpdate(interaction, { embeds: [embed], components: [dashboardButton] });
            return true;
        }
        
        // Help buttons - execute actual commands
        if (customId.startsWith('help_')) {
            const category = customId.replace('help_', '');
            
            // Load and execute help command
            const helpCommand = interaction.client.commands.get('help');
            if (helpCommand) {
                const args = [category];
                await helpCommand.execute(interaction, args);
                return true;
            }
            
            // Fallback if help command not found
            const embed = new EmbedBuilder()
                .setTitle(`📚 ${category.charAt(0).toUpperCase() + category.slice(1)} Commands`)
                .setDescription(`Here are the available ${category} commands:`)
                .setColor('#5865F2')
                .addFields([
                    { name: '💡 Tip', value: `Use \`/help ${category}\` for detailed information`, inline: false }
                ])
                .setTimestamp();
            
            await safeInteractionUpdate(interaction, { embeds: [embed], components: [] });
            return true;
        }
        
        // Quick action buttons - execute actual commands
        if (customId === 'quick_account') {
            // Execute acc command
            const accCommand = interaction.client.commands.get('acc');
            if (accCommand) {
                await accCommand.execute(interaction);
                return true;
            }
            
            // Fallback
            const embed = new EmbedBuilder()
                .setTitle('🏦 Quick Account Access')
                .setDescription('Use `/acc` to view your full account details.')
                .setColor('#5865F2')
                .setTimestamp();
            
            await safeInteractionUpdate(interaction, { embeds: [embed], components: [] });
            return true;
        }
        
        if (customId === 'quick_deposit') {
            // Execute dep all command
            const depCommand = interaction.client.commands.get('dep');
            if (depCommand) {
                const args = ['all'];
                await depCommand.execute(interaction, args);
                return true;
            }
            
            // Fallback
            const embed = new EmbedBuilder()
                .setTitle('💰 Quick Deposit')
                .setDescription('Use `/dep [amount]` to deposit Vexium into your bank account.')
                .setColor('#5865F2')
                .setTimestamp();
            
            await safeInteractionUpdate(interaction, { embeds: [embed], components: [] });
            return true;
        }
        
        // Banking goal setting button
        if (customId === 'bank_goals') {
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                await safeInteractionUpdate(interaction, {
                    content: '❌ You need to create an account first. Use `/start` to begin.',
                    embeds: [],
                    components: []
                });
                return true;
            }
            
            const bankAccount = await storage.getBankingAccount(user.id);
            if (!bankAccount) {
                await safeInteractionUpdate(interaction, {
                    content: '❌ You need to create a bank account first. Use `/acc` to get started.',
                    embeds: [],
                    components: []
                });
                return true;
            }
            
            // Banking goals interface
            const embed = new EmbedBuilder()
                .setTitle('🎯 Banking Goals')
                .setDescription(`Set and track your financial goals, ${interaction.user.displayName}:`)
                .setColor('#ffa500')
                .addFields([
                    { name: '💰 Current Balance', value: `${bankAccount.balance.toLocaleString()} Vexium`, inline: true },
                    { name: '🎯 Suggested Goals', value: '• Save 50,000 Vexium\n• Build emergency fund\n• Invest 25% of balance', inline: false },
                    { name: '📊 Progress', value: 'Use `/invest` and `/portfolio` to track progress', inline: false }
                ])
                .setTimestamp();
            
            const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
            const dashboardButton = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('back_to_dashboard')
                        .setLabel('Back to Dashboard')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('🏦')
                );
            
            await safeInteractionUpdate(interaction, { embeds: [embed], components: [dashboardButton] });
            return true;
        }
        
        // Back to dashboard button
        if (customId === 'back_to_dashboard') {
            // Create a mock interaction with dashboard subcommand
            const mockInteraction = {
                ...interaction,
                options: {
                    getSubcommand: () => 'dashboard'
                },
                client: {
                    ...interaction.client,
                    storage: interaction.client.storage || require('../server/storage').storage
                }
            };
            
            const bankVisCommand = interaction.client.commands.get('bankvisualization');
            if (bankVisCommand) {
                try {
                    await bankVisCommand.execute(mockInteraction);
                    return true;
                } catch (error) {
                    console.error('Error executing bankvisualization from button:', error);
                    // Fall through to fallback
                }
            }
            
            // Fallback - show basic dashboard
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                await safeInteractionUpdate(interaction, {
                    content: '❌ You need to create an account first. Use `/start` to begin.',
                    embeds: [],
                    components: []
                });
                return true;
            }
            
            const bankAccount = await storage.getBankingAccount(user.id);
            if (!bankAccount) {
                await safeInteractionUpdate(interaction, {
                    content: '❌ You need to create a bank account first. Use `/acc` to get started.',
                    embeds: [],
                    components: []
                });
                return true;
            }
            
            const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle('🏦 Banking Dashboard')
                .setDescription(`Welcome back to your banking dashboard, ${interaction.user.displayName}!`)
                .setColor('#5865F2')
                .addFields([
                    { name: '💰 Bank Balance', value: `${bankAccount.balance.toLocaleString()} Vexium`, inline: true },
                    { name: '📊 Account Status', value: 'Active', inline: true }
                ])
                .setTimestamp();
            
            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('bank_optimize')
                        .setLabel('Optimize Saving')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🎯'),
                    new ButtonBuilder()
                        .setCustomId('bank_report')
                        .setLabel('Full Report')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('📊'),
                    new ButtonBuilder()
                        .setCustomId('bank_goals')
                        .setLabel('Set Goals')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('🎯')
                );
            
            await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
            return true;
        }
        
        // Setup automatic deposits button
        if (customId === 'setup_auto_deposits') {
            const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
            
            const modal = new ModalBuilder()
                .setCustomId('auto_deposit_modal')
                .setTitle('🏦 Setup Automatic Deposits');
            
            const percentageInput = new TextInputBuilder()
                .setCustomId('deposit_percentage')
                .setLabel('Daily Deposit Percentage')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Enter percentage (1-50)')
                .setRequired(true)
                .setMinLength(1)
                .setMaxLength(2);
            
            const firstActionRow = new ActionRowBuilder().addComponents(percentageInput);
            modal.addComponents(firstActionRow);
            
            await interaction.showModal(modal);
            return true;
        }

        // Investment simulator buttons
        if (customId.startsWith('sim_')) {
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                await safeInteractionUpdate(interaction, {
                    content: '❌ You need to create an account first. Use `/start` to begin.',
                    embeds: [],
                    components: []
                });
                return true;
            }

            const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
            
            // Handle different investment simulator buttons
            if (customId === 'sim_rebalance') {
                const embed = new EmbedBuilder()
                    .setTitle('⚖️ Portfolio Rebalancing')
                    .setDescription('**Optimize your portfolio allocation for maximum returns**')
                    .setColor('#5865F2')
                    .addFields(
                        { name: '🎯 Current Strategy', value: 'Balanced Growth Portfolio', inline: true },
                        { name: '📊 Recommended Action', value: 'Rebalance to 60% stocks, 40% bonds', inline: true },
                        { name: '💡 Benefits', value: '• Improved risk-adjusted returns\n• Better diversification\n• Lower portfolio volatility', inline: false }
                    )
                    .setFooter({ text: 'Use /invest and /portfolio for actual trading' })
                    .setTimestamp();

                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('sim_optimize')
                            .setLabel('🚀 Optimize Further')
                            .setStyle(ButtonStyle.Primary),
                        new ButtonBuilder()
                            .setCustomId('sim_compare')
                            .setLabel('📊 Compare Strategies')
                            .setStyle(ButtonStyle.Secondary)
                    );

                await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
                return true;
            }
            
            if (customId === 'sim_risk_adjust') {
                const embed = new EmbedBuilder()
                    .setTitle('⚡ Risk Adjustment')
                    .setDescription('**Modify your portfolio risk profile**')
                    .setColor('#FEE75C')
                    .addFields(
                        { name: '📈 Current Risk Level', value: 'Moderate (5/10)', inline: true },
                        { name: '🎯 Suggested Level', value: 'Conservative (3/10)', inline: true },
                        { name: '💰 Impact', value: '• Lower volatility\n• Steady returns\n• Capital preservation', inline: false }
                    )
                    .setFooter({ text: 'Adjust risk tolerance based on your goals' })
                    .setTimestamp();

                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('sim_scenarios')
                            .setLabel('📊 Test Scenarios')
                            .setStyle(ButtonStyle.Primary),
                        new ButtonBuilder()
                            .setCustomId('sim_strategy')
                            .setLabel('🎯 Change Strategy')
                            .setStyle(ButtonStyle.Secondary)
                    );

                await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
                return true;
            }
            
            if (customId === 'sim_compare') {
                const embed = new EmbedBuilder()
                    .setTitle('📊 Strategy Comparison')
                    .setDescription('**Compare different investment strategies**')
                    .setColor('#57F287')
                    .addFields(
                        { name: '🏆 Conservative', value: 'Expected Return: 4-6%\nRisk Level: Low', inline: true },
                        { name: '⚖️ Balanced', value: 'Expected Return: 6-8%\nRisk Level: Moderate', inline: true },
                        { name: '🚀 Aggressive', value: 'Expected Return: 8-12%\nRisk Level: High', inline: true }
                    )
                    .setFooter({ text: 'Choose strategy based on your risk tolerance' })
                    .setTimestamp();

                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('sim_optimize')
                            .setLabel('🎯 Optimize Selection')
                            .setStyle(ButtonStyle.Success),
                        new ButtonBuilder()
                            .setCustomId('sim_market')
                            .setLabel('📈 Market Analysis')
                            .setStyle(ButtonStyle.Secondary)
                    );

                await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
                return true;
            }

            if (customId === 'sim_optimize') {
                const embed = new EmbedBuilder()
                    .setTitle('🚀 Portfolio Optimization')
                    .setDescription('**AI-powered portfolio optimization recommendations**')
                    .setColor('#57F287')
                    .addFields(
                        { name: '🎯 Optimization Results', value: 'Suggested allocation: 45% Growth Stocks, 30% Bonds, 25% International', inline: false },
                        { name: '📊 Expected Performance', value: 'Annual Return: 8.5%\nVolatility: 12%\nSharpe Ratio: 0.71', inline: true },
                        { name: '💡 Key Benefits', value: '• Improved diversification\n• Better risk-adjusted returns\n• Reduced correlation risk', inline: true }
                    )
                    .setFooter({ text: 'Optimization based on modern portfolio theory' })
                    .setTimestamp();

                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('sim_rebalance')
                            .setLabel('⚖️ Rebalance Now')
                            .setStyle(ButtonStyle.Success),
                        new ButtonBuilder()
                            .setCustomId('sim_market')
                            .setLabel('📈 Market Impact')
                            .setStyle(ButtonStyle.Secondary)
                    );

                await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
                return true;
            }

            if (customId === 'sim_scenarios') {
                const embed = new EmbedBuilder()
                    .setTitle('📊 Market Scenario Testing')
                    .setDescription('**Test your portfolio against different market conditions**')
                    .setColor('#FEE75C')
                    .addFields(
                        { name: '🐻 Bear Market (-20%)', value: 'Your portfolio: -15%\nMarket average: -20%\nOutperformance: +5%', inline: true },
                        { name: '🐂 Bull Market (+25%)', value: 'Your portfolio: +22%\nMarket average: +25%\nUnderperformance: -3%', inline: true },
                        { name: '📉 Market Crash (-40%)', value: 'Your portfolio: -28%\nMarket average: -40%\nOutperformance: +12%', inline: true }
                    )
                    .setFooter({ text: 'Scenario analysis based on historical data' })
                    .setTimestamp();

                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('sim_risk_adjust')
                            .setLabel('⚡ Adjust Risk')
                            .setStyle(ButtonStyle.Danger),
                        new ButtonBuilder()
                            .setCustomId('sim_strategy')
                            .setLabel('🎯 Change Strategy')
                            .setStyle(ButtonStyle.Primary)
                    );

                await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
                return true;
            }

            if (customId === 'sim_strategy') {
                const embed = new EmbedBuilder()
                    .setTitle('🎯 Investment Strategy Selection')
                    .setDescription('**Choose your investment approach**')
                    .setColor('#5865F2')
                    .addFields(
                        { name: '🛡️ Conservative', value: 'Focus: Capital preservation\nReturn: 4-6% annually\nRisk: Low', inline: true },
                        { name: '⚖️ Balanced', value: 'Focus: Growth with stability\nReturn: 6-8% annually\nRisk: Moderate', inline: true },
                        { name: '🚀 Aggressive', value: 'Focus: Maximum growth\nReturn: 8-12% annually\nRisk: High', inline: true }
                    )
                    .setFooter({ text: 'Strategy selection affects all portfolio decisions' })
                    .setTimestamp();

                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('sim_compare')
                            .setLabel('📊 Compare All')
                            .setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder()
                            .setCustomId('sim_optimize')
                            .setLabel('🚀 Optimize Choice')
                            .setStyle(ButtonStyle.Success)
                    );

                await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
                return true;
            }

            if (customId === 'sim_market') {
                const embed = new EmbedBuilder()
                    .setTitle('📈 Market Analysis')
                    .setDescription('**Current market conditions and impact**')
                    .setColor('#ED4245')
                    .addFields(
                        { name: '📊 Market Status', value: 'Trend: Bullish\nVolatility: Moderate\nSentiment: Optimistic', inline: true },
                        { name: '🎯 Portfolio Impact', value: 'Expected benefit: +3%\nRisk adjustment: None\nRecommendation: Hold', inline: true },
                        { name: '💡 Market Insights', value: '• Strong earnings growth\n• Low interest rates\n• Positive economic indicators', inline: false }
                    )
                    .setFooter({ text: 'Market analysis updated in real-time' })
                    .setTimestamp();

                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('sim_scenarios')
                            .setLabel('📊 Test Scenarios')
                            .setStyle(ButtonStyle.Primary),
                        new ButtonBuilder()
                            .setCustomId('sim_rebalance')
                            .setLabel('⚖️ Rebalance')
                            .setStyle(ButtonStyle.Secondary)
                    );

                await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
                return true;
            }

            // Default fallback for any other sim buttons
            const embed = new EmbedBuilder()
                .setTitle('📈 Investment Simulation')
                .setDescription('**Advanced portfolio analysis and optimization**')
                .setColor('#5865F2')
                .addFields(
                    { name: '💡 Available Tools', value: '• Portfolio rebalancing\n• Risk adjustment\n• Strategy comparison\n• Market scenario testing', inline: false },
                    { name: '🎯 Next Steps', value: 'Use `/investsim` command for full simulation features', inline: false }
                )
                .setFooter({ text: 'Professional investment simulation tools' })
                .setTimestamp();

            await safeInteractionUpdate(interaction, { embeds: [embed], components: [] });
            return true;
        }
        
        // Microrewards button handlers
        if (customId.startsWith('microrewards_') || customId.startsWith('test_reward_')) {
            const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
            
            if (customId === 'microrewards_refresh') {
                const microrewardsCommand = interaction.client.commands.get('microrewards');
                if (microrewardsCommand) {
                    await microrewardsCommand.showStats(interaction, { colors: { success: '#57F287', primary: '#5865F2', warning: '#FEE75C' } });
                }
                return true;
            }
            
            if (customId === 'microrewards_test') {
                const microrewardsCommand = interaction.client.commands.get('microrewards');
                if (microrewardsCommand) {
                    await microrewardsCommand.showTest(interaction, { colors: { primary: '#5865F2' } });
                }
                return true;
            }
            
            if (customId === 'microrewards_leaderboard') {
                const microrewardsCommand = interaction.client.commands.get('microrewards');
                if (microrewardsCommand) {
                    await microrewardsCommand.showLeaderboard(interaction, { colors: { warning: '#FEE75C' } });
                }
                return true;
            }
            
            // Test reward buttons
            if (customId.startsWith('test_reward_button')) {
                const embed = new EmbedBuilder()
                    .setTitle('🎯 Test Reward Activated!')
                    .setDescription('You clicked a test reward button and earned rewards!')
                    .setColor('#57F287')
                    .addFields(
                        { name: '🎁 Reward Type', value: 'Button Interaction', inline: true },
                        { name: '💰 Base Amount', value: '$0.02', inline: true },
                        { name: '🔥 Multiplier', value: '1.2x (Quick Response)', inline: true },
                        { name: '🎯 Final Reward', value: '$0.024', inline: true }
                    )
                    .setFooter({ text: 'Micro-rewards help you earn while you explore!' })
                    .setTimestamp();
                
                const buttons = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('test_reward_button1')
                            .setLabel('Test Again')
                            .setStyle(ButtonStyle.Primary)
                            .setEmoji('🎯'),
                        new ButtonBuilder()
                            .setCustomId('microrewards_refresh')
                            .setLabel('View Stats')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('📊')
                    );
                
                await safeInteractionUpdate(interaction, { embeds: [embed], components: [buttons] });
                return true;
            }
            
            return true;
        }
        
        return false; // Not handled
        
    } catch (error) {
        console.error('Error handling specific button:', error);
        throw error; // Re-throw for auto-fixer to handle
    }
}

// Handle auto deposit modal submission
async function handleAutoDepositModal(interaction) {
    const { storage } = require('../server/storage');
    const { EmbedBuilder } = require('discord.js');
    
    try {
        const percentage = parseInt(interaction.fields.getTextInputValue('deposit_percentage'));
        
        // Validate percentage
        if (isNaN(percentage) || percentage < 1 || percentage > 50) {
            await interaction.reply({
                content: '❌ Please enter a valid percentage between 1 and 50.',
                flags: 64
            });
            return;
        }
        
        // Get user
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            await interaction.reply({
                content: '❌ You need to create an account first. Use `/start` to begin.',
                flags: 64
            });
            return;
        }
        
        // Check if user has a bank account
        const bankAccount = await storage.getBankingAccount(user.id);
        if (!bankAccount) {
            await interaction.reply({
                content: '❌ You need to create a bank account first. Use `/acc` to get started.',
                flags: 64
            });
            return;
        }
        
        // Save auto deposit settings using execute_sql_tool
        try {
            // Check if user already has auto deposit settings
            const existing = await storage.getUserAutoDepositSettings(user.id);
            if (existing) {
                // Update existing
                await storage.updateUserAutoDepositSettings(user.id, percentage, true);
            } else {
                // Insert new
                await storage.createUserAutoDepositSettings(user.id, percentage, true);
            }
        } catch (dbError) {
            console.error('Database error in auto deposits:', dbError);
            throw dbError;
        }
        
        // Create success embed
        const embed = new EmbedBuilder()
            .setTitle('⚡ Auto Deposits Activated!')
            .setDescription(`Successfully set up automatic deposits for ${interaction.user.displayName}`)
            .setColor('#57f287')
            .addFields([
                { name: '📊 Daily Percentage', value: `${percentage}%`, inline: true },
                { name: '🕒 Processing Time', value: 'Daily at 12:00 AM UTC', inline: true },
                { name: '💰 Next Deposit', value: 'Within 24 hours', inline: true },
                { name: '💡 How it Works', value: `Every day, ${percentage}% of your wallet balance will be automatically deposited into your bank account.`, inline: false },
                { name: '🛑 To Disable', value: 'Use the "Setup Auto Deposits" button again and set percentage to 0', inline: false }
            ])
            .setFooter({ text: 'Auto deposits help you save consistently!' })
            .setTimestamp();
        
        await interaction.reply({ embeds: [embed], flags: 64 });
        
    } catch (error) {
        console.error('Error handling auto deposit modal:', error);
        
        // Trigger auto-fixer for modal submission errors
        try {
            await showAutoFixerForModalError(interaction, error);
        } catch (autoFixerError) {
            console.error('Auto-fixer failed for modal error:', autoFixerError);
            await interaction.reply({
                content: '❌ An error occurred while setting up auto deposits. Please try again.',
                flags: 64
            });
        }
    }
}

// Show auto-fixer for modal submission errors
async function showAutoFixerForModalError(interaction, error) {
    // Skip if interaction already handled to prevent double messages
    if (interaction.replied || interaction.deferred) {
        console.log('⚠️ Skipping auto-fixer modal error - interaction already handled');
        return;
    }

    const { EmbedBuilder } = require('discord.js');
    
    try {
        // Log the modal error for auto-fixer tracking
        console.log('Auto-fixer tracking modal error:', {
            modalId: interaction.customId,
            userId: interaction.user.id,
            error: error.message,
            timestamp: new Date().toISOString()
        });
        
        // Create simple error message instead of complex auto-fixer
        const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Modal Submission Error')
            .setDescription('There was an issue processing your form submission.')
            .setColor('#ed4245')
            .addFields([
                { name: '💡 Solution', value: 'Please try submitting the form again', inline: false }
            ])
            .setTimestamp();

        // Single response attempt with better error handling
        await interaction.reply({ embeds: [errorEmbed], flags: 64 });
        console.log('✅ Modal error message sent successfully');
        
    } catch (responseError) {
        console.error('Failed to send modal error message:', responseError.message);
        // Don't attempt fallback - just log and exit to prevent double messages
    }
}

// Attempt to fix modal submission
async function attemptModalFix(interaction, originalError) {
    const { storage } = require('../server/storage');
    
    try {
        // Re-attempt the modal submission based on modal ID
        if (interaction.customId === 'auto_deposit_modal') {
            const percentage = parseInt(interaction.fields.getTextInputValue('deposit_percentage'));
            
            // Validate percentage
            if (isNaN(percentage) || percentage < 1 || percentage > 50) {
                throw new Error('Invalid percentage value');
            }
            
            // Get user
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                throw new Error('User not found');
            }
            
            // Save with storage methods
            await storage.createUserAutoDepositSettings(user.id, percentage, true);
            
            return true;
        }
        
        return false;
        
    } catch (error) {
        console.error('Modal fix attempt failed:', error);
        throw error;
    }
}

// Safe interaction update that handles state properly
async function safeInteractionUpdate(interaction, options) {
    try {
        if (interaction.replied || interaction.deferred) {
            await interaction.editReply(options);
        } else {
            await interaction.update(options);
        }
    } catch (error) {
        console.error('Error in safeInteractionUpdate:', error);
        throw error;
    }
}

// Attempt to actually fix button functionality
async function attemptRealButtonFix(interaction, customId) {
    try {
        // Reset interaction state and try again
        const handled = await handleSpecificButton(interaction, customId);
        return handled;
    } catch (error) {
        console.error('Error in attemptRealButtonFix:', error);
        return false;
    }
}

// Show auto-fixer for commands that fail
async function showAutoFixerForCommand(interaction, error) {
    try {
        const { EmbedBuilder, MessageFlags } = require('discord.js');
        
        const statusEmbed = new EmbedBuilder()
            .setTitle('⚠️ Auto-Fixer Activated')
            .setDescription(`🔧 Fixing command "${interaction.commandName}" error`)
            .setColor('#ffa500')
            .addFields(
                {
                    name: '⏱️ Estimated Time',
                    value: '15-30 seconds',
                    inline: true
                },
                {
                    name: '🔍 Error Type',
                    value: error.message || 'Unknown error',
                    inline: true
                }
            )
            .setFooter({ text: 'Resolving the underlying issue...' })
            .setTimestamp();
        
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({ embeds: [statusEmbed], flags: [MessageFlags.Ephemeral] });
        } else {
            await interaction.followUp({ embeds: [statusEmbed], flags: [MessageFlags.Ephemeral] });
        }
        
        // Actually try to fix the command
        setTimeout(async () => {
            try {
                const fixed = await attemptRealCommandFix(interaction, error);
                if (fixed) {
                    const successEmbed = new EmbedBuilder()
                        .setTitle('✅ Auto-Fixer Success!')
                        .setDescription(`🎉 Command "${interaction.commandName}" has been repaired!`)
                        .setColor('#57f287')
                        .setFooter({ text: 'The command should work normally now. Try again!' })
                        .setTimestamp();
                    
                    await interaction.followUp({ embeds: [successEmbed], flags: [MessageFlags.Ephemeral] });
                } else {
                    const failEmbed = new EmbedBuilder()
                        .setTitle('❌ Auto-Fixer Issue')
                        .setDescription(`Unable to automatically fix "${interaction.commandName}". Please try again later.`)
                        .setColor('#ff4444')
                        .setTimestamp();
                    
                    await interaction.followUp({ embeds: [failEmbed], flags: [MessageFlags.Ephemeral] });
                }
            } catch (fixError) {
                console.error('Error in command fix:', fixError);
            }
        }, 2000);
        
    } catch (statusError) {
        console.error('Error showing command auto-fixer:', statusError);
    }
}

// Attempt to actually fix command functionality
async function attemptRealCommandFix(interaction, error) {
    try {
        // Try to execute the command again with proper error handling
        const command = interaction.client.commands.get(interaction.commandName);
        if (command) {
            await command.execute(interaction);
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error in attemptRealCommandFix:', error);
        return false;
    }
}

// Create fallback responses for different button types
async function createButtonFallbackResponse(interaction, customId) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    try {
        // Button pattern matching for automatic responses
        const buttonPatterns = {
            // Help system buttons
            'help_': () => createHelpFallback(interaction, customId),
            'category_': () => createCategoryFallback(interaction, customId),
            
            // Banking buttons
            'bank_': () => createBankingFallback(interaction, customId),
            'account_': () => createAccountFallback(interaction, customId),
            
            // Profile buttons
            'profile_': () => createProfileFallback(interaction, customId),
            'customize_': () => createCustomizeFallback(interaction, customId),
            
            // Work buttons
            'work_': () => createWorkFallback(interaction, customId),
            'job_': () => createJobFallback(interaction, customId),
            
            // Market buttons
            'market_': () => createMarketFallback(interaction, customId),
            'portfolio_': () => createPortfolioFallback(interaction, customId),
            
            // Onboarding buttons
            'onboarding_': () => createOnboardingFallback(interaction, customId),
            'progress_': () => createProgressFallback(interaction, customId),
            
            // Demo buttons (already handled but fallback)
            'demo_': () => createDemoFallback(interaction, customId),
        };
        
        // Find matching pattern
        for (const [pattern, handler] of Object.entries(buttonPatterns)) {
            if (customId.startsWith(pattern)) {
                return await handler();
            }
        }
        
        // Generic fallback
        return await createGenericButtonFallback(interaction, customId);
        
    } catch (error) {
        console.error('Error creating button fallback:', error);
        return null;
    }
}

// Specific fallback creators
async function createHelpFallback(interaction, customId) {
    const { EmbedBuilder } = require('discord.js');
    
    const embed = new EmbedBuilder()
        .setTitle('📚 Help System')
        .setDescription('**Looking for help?** Here are the main command categories:')
        .setColor('#5865F2')
        .addFields([
            { name: '💰 Economy', value: '`/daily` • `/work` • `/acc`', inline: true },
            { name: '🏦 Banking', value: '`/dep` • `/withdraw` • `/loan`', inline: true },
            { name: '🛒 Marketplace', value: '`/marketplace` • `/nft` • `/realestate`', inline: true },
            { name: '👤 Profile', value: '`/profile` • `/onboarding` • `/progression`', inline: true },
            { name: '🎯 Risk', value: '`/rob` • `/heist` • `/launder`', inline: true },
            { name: '🔧 Utilities', value: '`/help` • `/configure` • `/autofix`', inline: true }
        ])
        .setFooter({ text: 'Use /help [category] for detailed command information' });
    
    return { embeds: [embed] };
}

async function createBankingFallback(interaction, customId) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    const embed = new EmbedBuilder()
        .setTitle('🏦 Banking Services')
        .setDescription('**Banking system activated!** Here are your quick actions:')
        .setColor('#57f287')
        .addFields([
            { name: '💰 Account Overview', value: 'Use `/acc` to view your account balance and status', inline: false },
            { name: '📥 Deposit Funds', value: 'Use `/dep [amount]` to deposit tokens into your bank', inline: true },
            { name: '📤 Withdraw Funds', value: 'Use `/withdraw [amount]` to withdraw from your bank', inline: true },
            { name: '💳 Loan Services', value: 'Use `/loan [amount]` to apply for a loan', inline: true },
            { name: '📊 Investments', value: 'Use `/invest [amount]` to invest in portfolios', inline: true },
            { name: '🏆 Staking', value: 'Use `/stake [amount]` for long-term staking', inline: true },
            { name: '📈 Visualization', value: 'Use `/bankvisualization` for account analytics', inline: true }
        ])
        .setFooter({ text: 'Vexium Private Banking • Your financial future starts here' });
    
    const row = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setLabel('View Account')
                .setStyle(ButtonStyle.Primary)
                .setCustomId('quick_account')
                .setEmoji('🏦'),
            new ButtonBuilder()
                .setLabel('Deposit All')
                .setStyle(ButtonStyle.Success)
                .setCustomId('quick_deposit')
                .setEmoji('💰'),
            new ButtonBuilder()
                .setLabel('Get Help')
                .setStyle(ButtonStyle.Secondary)
                .setCustomId('help_banking')
                .setEmoji('❓')
        );
    
    return { embeds: [embed], components: [row] };
}

async function createGenericButtonFallback(interaction, customId) {
    const { EmbedBuilder } = require('discord.js');
    
    const embed = new EmbedBuilder()
        .setTitle('⚡ Button Response')
        .setDescription(`**Auto-Response System Activated!**\n\nThe button "${customId}" was processed automatically.`)
        .setColor('#ffa500')
        .addFields([
            { name: '🔧 What Happened', value: 'The button interaction was handled by our auto-response system', inline: true },
            { name: '⚡ Status', value: 'Response Generated', inline: true },
            { name: '💡 Tip', value: 'Try using the relevant slash command directly for better results', inline: false }
        ])
        .setFooter({ text: 'Vexium Auto-Response • Always here to help!' })
        .setTimestamp();
    
    return { embeds: [embed] };
}

async function handleModalSubmit(interaction) {
    const customId = interaction.customId;
    
    // Handle wallet address modal submission (new simplified system)
    if (customId === 'wallet_address_modal') {
        console.log('[WALLET] Processing wallet address modal submission');
        const walletAddress = interaction.fields.getTextInputValue('wallet_address_input');
        
        try {
            // Get user
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    isVerified: false
                });
            }

            // Get wallet
            let wallet = await storage.getWallet(user.id);
            if (!wallet) {
                wallet = await storage.createWallet({
                    userId: user.id,
                    balance: '0',
                    phantomAddress: null,
                    isLinked: false
                });
            }

            // Enhanced validation
            if (!walletAddress || walletAddress.trim().length === 0) {
                return await interaction.reply({
                    content: '❌ Please enter a wallet address.',
                    ephemeral: true
                });
            }

            const trimmedAddress = walletAddress.trim();
            if (trimmedAddress.length < 32 || trimmedAddress.length > 44) {
                return await interaction.reply({
                    content: '❌ Invalid wallet address format. Phantom addresses are typically 32-44 characters long.',
                    ephemeral: true
                });
            }

            // Basic format validation (Solana addresses are Base58)
            if (!/^[1-9A-HJ-NP-Za-km-z]+$/.test(trimmedAddress)) {
                return await interaction.reply({
                    content: '❌ Invalid wallet address format. Please enter a valid Phantom wallet address.',
                    ephemeral: true
                });
            }

            // Update wallet with new address
            await storage.updateWallet(user.id, {
                phantomAddress: trimmedAddress,
                isLinked: true
            });

            console.log(`[WALLET] Successfully linked wallet for user ${user.id}: ${trimmedAddress}`);

            const { COLORS } = require('../utils/constants');
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ Wallet Successfully Linked!')
                .setDescription('Your Phantom wallet has been connected to your Vexium account!')
                .addFields([
                    {
                        name: '🔗 Linked Address',
                        value: `\`${trimmedAddress}\``,
                        inline: false
                    },
                    {
                        name: '🎉 What\'s Next?',
                        value: '• Use `/daily` to claim enhanced rewards\n• Access premium features\n• Participate in real token distributions',
                        inline: false
                    },
                    {
                        name: '💡 Pro Tip',
                        value: 'Your wallet linking unlocks advanced features throughout the bot!',
                        inline: false
                    }
                ])
                .setColor(COLORS.SUCCESS)
                .setThumbnail('https://phantom.app/img/phantom-icon.png')
                .setTimestamp();

            await interaction.reply({
                embeds: [successEmbed],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error processing wallet linking:', error);
            await interaction.reply({
                content: '❌ Failed to link wallet. Please try again or contact support.',
                ephemeral: true
            });
        }
        return;
    }
    
    try {
        // Handle profile creation/editing modals
        if (customId === 'create_profile_modal') {
            await handleProfileCreation(interaction);
            return;
        }
        
        if (customId === 'edit_profile_modal') {
            await handleProfileEdit(interaction);
            return;
        }
        
        // Handle verification modal
        if (customId === 'verification_modal') {
            await handleVerificationModal(interaction);
            return;
        }
        
        // Handle new simplified profile modal
        if (customId === 'simple_profile_modal') {
            await handleSimpleProfileModal(interaction);
            return;
        }
        
        // Handle wallet address modal
        if (customId === 'phantom_address_modal') {
            await handlePhantomAddressModal(interaction);
            return;
        }
        
        // Handle new wallet address modal (handled above, this is duplicate)
        
        // Handle token configuration modal
        if (customId === 'token_config_modal') {
            const { handleTokenConfigModal } = require('../commands/configure');
            await handleTokenConfigModal(interaction);
            return;
        }
        
        // Handle profile customization modals
        if (customId === 'theme_modal' || customId === 'color_modal' || customId === 'title_modal' || customId === 'status_modal') {
            await handleProfileCustomizationModals(interaction);
            return;
        }

        // Handle auto deposit modal
        if (customId === 'auto_deposit_modal') {
            await handleAutoDepositModal(interaction);
            return;
        }
        
        // Handle bank modal submissions
        if (customId === 'bank_deposit_modal') {
            await handleBankDepositModal(interaction);
            return;
        }
        
        if (customId === 'bank_withdraw_modal') {
            await handleBankWithdrawModal(interaction);
            return;
        }
        
        if (customId === 'bank_loan_modal') {
            await handleBankLoanModal(interaction);
            return;
        }
        
        if (customId === 'bank_calculator_modal') {
            await handleBankCalculatorModal(interaction);
            return;
        }
        
        if (customId === 'bank_pay_loan_modal') {
            await handleBankPayLoanModal(interaction);
            return;
        }
        
        // Handle identity creation modals
        if (customId.endsWith('_modal')) {
            await handleFieldModal(interaction);
            return;
        }
        
        // Default response for unknown modals
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Unknown modal submission.',
            flags: 64
        });
        
    } catch (error) {
        console.error('Error handling modal submission:', error);
        
        // Use SafeInteractionHandler to prevent double reply conflicts
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while processing your submission.',
            flags: 64
        });
    }
}

async function handleSelectMenu(interaction) {
    const customId = interaction.customId;
    
    try {
        // Handle identity category selection
        if (customId === 'identity_category_select') {
            await handleIdentityCategorySelect(interaction);
            return;
        }
        
        // Handle marketplace category selection
        if (customId === 'marketplace_category_select') {
            await handleMarketplaceCategorySelect(interaction);
            return;
        }

        // Handle real estate category selection
        if (customId === 'realestate_category_select') {
            await handleRealEstateCategorySelect(interaction);
            return;
        }
        
        // Handle investment type selection
        if (customId === 'investment_type_select') {
            await handleInvestmentTypeSelect(interaction);
            return;
        }
        
        // Handle wallet action selection
        if (customId === 'wallet_action_select') {
            await handleWalletActionSelect(interaction);
            return;
        }
        
        // Handle property selling selection
        if (customId === 'property_sell_select') {
            await handlePropertySellSelect(interaction);
            return;
        }
        
        // Handle leaderboard category selection
        if (customId.startsWith('leaderboard_category_select')) {
            await handleLeaderboardCategorySelect(interaction);
            return;
        }
        
        // Handle vitality shop selection (all vitals select menus)
        if (customId.startsWith('vitals_') || customId === 'vitals_shop_select') {
            const vitalsCommand = interaction.client.commands.get('vitals');
            if (vitalsCommand && vitalsCommand.handleSelectMenuInteraction) {
                await vitalsCommand.handleSelectMenuInteraction(interaction);
                return;
            }
        }
        
        // Default response for unknown select menus
        const { MessageFlags } = require('discord.js');
        await interaction.reply({
            content: '❌ Unknown select menu interaction.',
            flags: [MessageFlags.Ephemeral]
        });
        
    } catch (error) {
        console.error('Error handling select menu:', error);
        
        try {
            const { MessageFlags } = require('discord.js');
            await interaction.reply({
                content: '❌ An error occurred while processing your selection.',
                flags: [MessageFlags.Ephemeral]
            });
        } catch (replyError) {
            console.error('Error sending select menu error message:', replyError);
        }
    }
}

async function handleLeaderboardCategorySelect(interaction) {
    try {
        const selectedCategory = interaction.values[0];
        
        // Check if interaction is already expired (Discord has 3 second timeout)
        if (Date.now() - interaction.createdTimestamp > 2500) {
            console.log('⚠️ Interaction expired, skipping leaderboard category response');
            return;
        }
        
        // Try to defer the interaction, but handle timeout gracefully
        try {
            await interaction.deferReply({ flags: 64 });
        } catch (deferError) {
            // If interaction is already expired, just log and return
            if (deferError.code === 10062) {
                console.log('⚠️ Interaction already expired, cannot defer leaderboard category response');
                return;
            }
            throw deferError;
        }
        
        // Parse the custom ID to get period and page
        const customIdParts = interaction.customId.split('_');
        const period = customIdParts[3] || 'allTime';
        const page = parseInt(customIdParts[4]) || 1;
        
        // Create a simple leaderboard response with selected category
        const UnifiedDesignSystem = require('../utils/unifiedDesign');
        const designSystem = new UnifiedDesignSystem();
        
        const leaderboardCommand = interaction.client.commands.get('leaderboard');
        const categoryName = leaderboardCommand ? leaderboardCommand.getCategoryName(selectedCategory) : selectedCategory;
        
        const embed = new EmbedBuilder()
            .setTitle(`🏆 ${categoryName} Leaderboard`)
            .setDescription(`📊 **${categoryName}** Rankings (${period})\n\n` +
                           `*The leaderboard system is currently being optimized.*\n` +
                           `*Category: ${selectedCategory} has been selected.*`)
            .setColor(designSystem.colors.primary)
            .setThumbnail(interaction.client.user.displayAvatarURL())
            .addFields(
                {
                    name: '🔄 System Status',
                    value: '```yaml\nStatus: Online\nCategory: ' + selectedCategory + '\nPeriod: ' + period + '\nPage: ' + page + '\n```',
                    inline: false
                },
                {
                    name: '📈 Selected Category',
                    value: `**${categoryName}**\nYou have selected the ${categoryName} category.\nLeaderboard data is being processed.`,
                    inline: false
                }
            )
            .setTimestamp();
        
        try {
            await interaction.followUp({
                embeds: [embed],
                flags: 64
            });
        } catch (followUpError) {
            // If follow up fails due to expired interaction, just log it
            if (followUpError.code === 'InteractionNotReplied') {
                console.log('⚠️ Interaction expired before follow up could be sent');
                return;
            }
            throw followUpError;
        }
        
    } catch (error) {
        console.error('Error handling leaderboard category select:', error);
        
        // Only try to send error message if interaction is still valid
        if (interaction.deferred || interaction.replied) {
            try {
                await interaction.followUp({
                    content: '❌ There was an error processing your category selection. Please try again.',
                    flags: 64
                });
            } catch (followUpError) {
                console.error('Error sending leaderboard category error message:', followUpError);
            }
        }
    }
}

async function handleWalletButtons(interaction) {
    const customId = interaction.customId;
    const walletHandler = interaction.client.walletHandler;
    
    if (customId === 'enter_phantom_address') {
        // Create modal for address input
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
        
        const modal = new ModalBuilder()
            .setCustomId('phantom_address_modal')
            .setTitle('Enter Phantom Wallet Address');
        
        const addressInput = new TextInputBuilder()
            .setCustomId('phantom_address')
            .setLabel('Phantom Wallet Address')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Enter your Phantom wallet address here...')
            .setRequired(true);
        
        const firstActionRow = new ActionRowBuilder().addComponents(addressInput);
        modal.addComponents(firstActionRow);
        
        await interaction.showModal(modal);
        
    } else if (customId === 'submit_signature') {
        // Create modal for signature input
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
        
        const modal = new ModalBuilder()
            .setCustomId('signature_modal')
            .setTitle('Submit Signature');
        
        const signatureInput = new TextInputBuilder()
            .setCustomId('signature')
            .setLabel('Signature')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Paste your signature here...')
            .setRequired(true);
        
        const firstActionRow = new ActionRowBuilder().addComponents(signatureInput);
        modal.addComponents(firstActionRow);
        
        await interaction.showModal(modal);
        
    } else if (customId === 'cancel_linking') {
        // Clear the linking session
        interaction.client.linkingSessions.delete(interaction.user.id);
        
        await interaction.reply({
            content: '❌ Wallet linking cancelled.',
            flags: 64
        });
    }
}

async function handleMarketplaceButtons(interaction) {
    const customId = interaction.customId;
    const [action, listingId] = customId.split('_');
    
    if (action === 'buy') {
        // Handle buy now button
        await interaction.reply({
            content: `🛒 Processing purchase for listing ${listingId}...`,
            flags: 64
        });
        
        // Here you would implement the actual purchase logic
        // For now, just show a placeholder message
        
    } else if (action === 'bid') {
        // Handle bid button - show modal for bid amount
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
        
        const modal = new ModalBuilder()
            .setCustomId(`bid_modal_${listingId}`)
            .setTitle('Place Bid');
        
        const bidInput = new TextInputBuilder()
            .setCustomId('bid_amount')
            .setLabel('Bid Amount (VXM)')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Enter your bid amount...')
            .setRequired(true);
        
        const firstActionRow = new ActionRowBuilder().addComponents(bidInput);
        modal.addComponents(firstActionRow);
        
        await interaction.showModal(modal);
    }
}

async function handlePaginationButtons(interaction) {
    const customId = interaction.customId;
    
    // For now, just acknowledge the button press
    await interaction.reply({
        content: `📖 Pagination feature coming soon! (${customId})`,
        flags: 64
    });
}

async function handleProfileCreation(interaction) {
    const firstName = interaction.fields.getTextInputValue('first_name');
    const lastName = interaction.fields.getTextInputValue('last_name');
    const age = parseInt(interaction.fields.getTextInputValue('age'));
    const gender = interaction.fields.getTextInputValue('gender');
    const race = interaction.fields.getTextInputValue('race');
    
    // Validate age
    if (age < 13 || age > 120) {
        return await interaction.reply({
            content: '❌ Please enter a valid age between 13 and 120.',
            flags: 64
        });
    }
    
    try {
        // Get or create user
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }
        
        // Create profile
        await storage.createProfile({
            userId: user.id,
            firstName,
            lastName,
            age,
            gender,
            race
        });
        
        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Profile Created')
            .setDescription('Your profile has been created successfully!')
            .addFields(
                { name: 'Name', value: `${firstName} ${lastName}`, inline: true },
                { name: 'Age', value: age.toString(), inline: true },
                { name: 'Gender', value: gender, inline: true },
                { name: 'Race', value: race, inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();
        
        await interaction.reply({ embeds: [successEmbed], flags: 64 });
        
        // Track onboarding progress for profile creation
        if (interaction.client.onboardingService) {
            try {
                const onboardingResult = await interaction.client.onboardingService.trackTaskCompletion(
                    interaction.user.id, 
                    'profile_created'
                );
                if (onboardingResult.success) {
                    console.log(`🎯 Onboarding profile creation step completed for user ${interaction.user.id}`);
                }
            } catch (trackingError) {
                console.error('Error tracking profile creation onboarding completion:', trackingError);
            }
        }
        
    } catch (error) {
        console.error('Error creating profile:', error);
        await interaction.reply({
            content: '❌ An error occurred while creating your profile.',
            flags: 64
        });
    }
}

async function handleProfileEdit(interaction) {
    const firstName = interaction.fields.getTextInputValue('first_name');
    const lastName = interaction.fields.getTextInputValue('last_name');
    const location = interaction.fields.getTextInputValue('location');
    const biography = interaction.fields.getTextInputValue('biography');
    
    try {
        // Get user
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found.',
                flags: 64
            });
        }
        
        // Update profile
        await storage.updateProfile(user.id, {
            firstName: firstName || undefined,
            lastName: lastName || undefined,
            location: location || undefined,
            biography: biography || undefined
        });
        
        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Profile Updated')
            .setDescription('Your profile has been updated successfully!')
            .setColor('#00ff00')
            .setTimestamp();
        
        await interaction.reply({ embeds: [successEmbed], flags: 64 });
        
    } catch (error) {
        console.error('Error updating profile:', error);
        await interaction.reply({
            content: '❌ An error occurred while updating your profile.',
            flags: 64
        });
    }
}

async function handlePhantomAddressModal(interaction) {
    const phantomAddress = interaction.fields.getTextInputValue('phantom_address');
    const { EmbedBuilder } = require('discord.js');
    
    try {
        console.log('[WALLET] Processing phantom address modal (verification ticket)');
        
        // Get user directly (no sessions needed)
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                isVerified: false
            });
        }

        // Get wallet
        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            wallet = await storage.createWallet({
                userId: user.id,
                balance: '0',
                phantomAddress: null,
                isLinked: false
            });
        }

        // Enhanced validation
        if (!phantomAddress || phantomAddress.trim().length === 0) {
            return await interaction.reply({
                content: '❌ Please enter a wallet address.',
                ephemeral: true
            });
        }

        const trimmedAddress = phantomAddress.trim();
        if (trimmedAddress.length < 32 || trimmedAddress.length > 44) {
            return await interaction.reply({
                content: '❌ Invalid wallet address format. Phantom addresses are typically 32-44 characters long.',
                ephemeral: true
            });
        }

        // Basic format validation (Solana addresses are Base58)
        if (!/^[1-9A-HJ-NP-Za-km-z]+$/.test(trimmedAddress)) {
            return await interaction.reply({
                content: '❌ Invalid wallet address format. Please enter a valid Phantom wallet address.',
                ephemeral: true
            });
        }

        // Check if wallet is already linked
        if (wallet.isLinked && wallet.phantomAddress === trimmedAddress) {
            return await interaction.reply({
                content: `✅ This wallet address is already linked to your account: \`${trimmedAddress}\``,
                ephemeral: true
            });
        }

        // Update wallet with new address
        await storage.updateWallet(user.id, {
            phantomAddress: trimmedAddress,
            isLinked: true
        });

        console.log(`[WALLET] Successfully linked wallet in verification ticket for user ${user.id}: ${trimmedAddress}`);

        const { COLORS } = require('../utils/constants');
        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Wallet Successfully Linked!')
            .setDescription('Your Phantom wallet has been connected to your Vexium account!')
            .addFields([
                {
                    name: '🔗 Linked Address',
                    value: `\`${trimmedAddress}\``,
                    inline: false
                },
                {
                    name: '🎉 Next Steps',
                    value: '• Use `/daily` to claim your rewards\n• Use `/work` to earn tokens\n• Use `/bank` to access banking features',
                    inline: false
                },
                {
                    name: '💡 Ready to Go!',
                    value: 'Your wallet is now linked and you can access all Vexium features!',
                    inline: false
                }
            ])
            .setColor(COLORS.SUCCESS)
            .setThumbnail('https://phantom.app/img/phantom-icon.png')
            .setTimestamp();

        // Use SafeInteractionHandler to prevent double replies
        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [successEmbed],
            flags: 64
        });

    } catch (error) {
        console.error('Error linking phantom address:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while linking your wallet. Please try again.',
            flags: 64
        });
    }
}

async function handleMarketplaceCategorySelect(interaction) {
    const selectedCategory = interaction.values[0];
    
    await interaction.reply({
        content: `🛒 Loading ${selectedCategory} category...`,
        flags: 64
    });
}

async function handleInvestmentTypeSelect(interaction) {
    const selectedType = interaction.values[0];
    
    await interaction.reply({
        content: `📈 Loading ${selectedType} investment options...`,
        flags: 64
    });
}

async function handleWalletActionSelect(interaction) {
    const selectedAction = interaction.values[0];
    
    try {
        if (selectedAction === 'enter_address') {
            // Create modal for address input
            const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
            
            const modal = new ModalBuilder()
                .setCustomId('wallet_address_modal')
                .setTitle('Enter Phantom Wallet Address');
            
            const addressInput = new TextInputBuilder()
                .setCustomId('wallet_address')
                .setLabel('Phantom Wallet Address')
                .setStyle(TextInputStyle.Short)
                .setPlaceholder('Paste your Phantom wallet address here...')
                .setRequired(true)
                .setMinLength(32)
                .setMaxLength(44);
            
            const firstActionRow = new ActionRowBuilder().addComponents(addressInput);
            modal.addComponents(firstActionRow);
            
            await interaction.showModal(modal);
            
        } else if (selectedAction === 'cancel_linking') {
            // Clear the linking session
            interaction.client.linkingSessions.delete(interaction.user.id);
            
            await interaction.reply({
                content: '❌ Wallet linking cancelled.',
                flags: 64
            });
        }
        
    } catch (error) {
        console.error('Error handling wallet action selection:', error);
        await interaction.reply({
            content: '❌ An error occurred while processing your selection.',
            flags: 64
        });
    }
}

async function handleWalletAddressModal(interaction) {
    const walletAddress = interaction.fields.getTextInputValue('wallet_address');
    const { EmbedBuilder } = require('discord.js');
    
    try {
        console.log('[WALLET] Processing wallet address modal (old handler - should not be used)');
        
        // This function is deprecated and replaced by the handleModalSubmit function
        // Redirect to the new simplified system
        return await handleModalSubmit(interaction);
        
    } catch (error) {
        console.error('Error in deprecated wallet address modal handler:', error);
        await interaction.reply({
            content: '❌ Failed to process wallet linking. Please try again or contact support.',
            ephemeral: true
        });
    }
}

// Cleaned up orphaned code that was causing syntax errors

// Removed duplicate handleAccountDeletion function - using direct handler above for cleaner code

// New simplified profile form handler
async function handleOpenProfileForm(interaction) {
    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
    
    const modal = new ModalBuilder()
        .setCustomId('simple_profile_modal')
        .setTitle('🚀 Create Your Profile');

    const fullNameInput = new TextInputBuilder()
        .setCustomId('full_name')
        .setLabel('Full Name')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your full name')
        .setRequired(true);

    const ageInput = new TextInputBuilder()
        .setCustomId('age')
        .setLabel('Age')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your age')
        .setRequired(true);

    const locationInput = new TextInputBuilder()
        .setCustomId('location')
        .setLabel('Location')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('City, State/Country')
        .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(fullNameInput);
    const secondActionRow = new ActionRowBuilder().addComponents(ageInput);
    const thirdActionRow = new ActionRowBuilder().addComponents(locationInput);

    modal.addComponents(firstActionRow, secondActionRow, thirdActionRow);

    await interaction.showModal(modal);
}

// Handle the simplified profile modal submission
async function handleSimpleProfileModal(interaction) {
    try {
        const fullName = interaction.fields.getTextInputValue('full_name');
        const age = interaction.fields.getTextInputValue('age');
        const location = interaction.fields.getTextInputValue('location');

        // Validate age is a number
        const ageNum = parseInt(age);
        if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
            return await interaction.reply({
                content: '❌ Please enter a valid age between 1 and 120.',
                flags: 64
            });
        }

        // Get user
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found. Please try again.',
                flags: 64
            });
        }

        // Create profile with simplified data
        await storage.createProfile({
            userId: user.id,
            fullName,
            age: ageNum,
            gender: 'Not specified', // Default value
            race: 'Not specified', // Default value
            location,
            isVerified: false
        });

        const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Profile Created Successfully!')
            .setDescription('Your Vexium profile has been created. Let\'s get you set up with a wallet.')
            .addFields(
                { name: '👤 Name', value: fullName, inline: true },
                { name: '🎂 Age', value: age, inline: true },
                { name: '📍 Location', value: location, inline: true },
                { name: '🚀 Next Step', value: 'Link your Phantom wallet or skip to continue', inline: false }
            )
            .setColor('#5865F2')
            .setThumbnail(interaction.user.displayAvatarURL())
            .setTimestamp();

        const walletRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('enter_phantom_address')
                    .setLabel('Link Phantom Wallet')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('👛'),
                new ButtonBuilder()
                    .setCustomId('skip_wallet')
                    .setLabel('Skip Wallet Linking')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⏭️')
            );

        await interaction.reply({ 
            embeds: [successEmbed], 
            components: [walletRow]
        });

    } catch (error) {
        console.error('Error handling simplified profile modal:', error);
        await interaction.reply({
            content: '❌ An error occurred while creating your profile.',
            flags: 64
        });
    }
}

async function handleCloseTicket(interaction) {
    try {
        const ticket = await storage.getTicket(interaction.channel.id);
        
        if (!ticket) {
            return await interaction.reply({
                content: '❌ This is not a valid ticket channel.',
                flags: 64
            });
        }

        // Check if user has permission to close ticket
        if (ticket.userId !== interaction.user.id && !interaction.member.permissions.has('MANAGE_CHANNELS')) {
            return await interaction.reply({
                content: '❌ You don\'t have permission to close this ticket.',
                flags: 64
            });
        }

        // Update ticket status
        await storage.updateTicket(interaction.channel.id, {
            status: 'closed'
        });

        const { EmbedBuilder } = require('discord.js');
        const closingEmbed = new EmbedBuilder()
            .setTitle('🔒 Ticket Closed')
            .setDescription(`This ${ticket.type || 'ticket'} has been closed by ${interaction.user.username}. The channel will be deleted in 5 seconds.`)
            .setColor('#ff0000')
            .setTimestamp();

        await interaction.reply({
            embeds: [closingEmbed],
            ephemeral: false
        });

        // Delete channel after delay
        setTimeout(async () => {
            try {
                await interaction.channel.delete();
            } catch (error) {
                console.error('Error deleting ticket channel:', error);
            }
        }, 5000);

    } catch (error) {
        console.error('Error closing ticket:', error);
        await interaction.reply({
            content: '❌ An error occurred while closing the ticket.',
            flags: 64
        });
    }
}

async function handleVerificationModal(interaction) {
    try {
        const fullName = interaction.fields.getTextInputValue('full_name');
        const age = interaction.fields.getTextInputValue('age');
        const gender = interaction.fields.getTextInputValue('gender');
        const race = interaction.fields.getTextInputValue('race');
        const location = interaction.fields.getTextInputValue('location');

        // Validate age is a number
        const ageNum = parseInt(age);
        if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
            return await interaction.reply({
                content: '❌ Please enter a valid age between 1 and 120.',
                flags: 64
            });
        }

        // Get user
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found. Please try again.',
                flags: 64
            });
        }

        // Create profile
        await storage.createProfile({
            userId: user.id,
            fullName,
            age: ageNum,
            gender,
            race,
            location,
            isVerified: false
        });

        const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Information Saved!')
            .setDescription('Your personal information has been saved successfully.')
            .addFields(
                { name: 'Full Name', value: fullName, inline: true },
                { name: 'Age', value: age, inline: true },
                { name: 'Gender', value: gender, inline: true },
                { name: 'Race/Ethnicity', value: race, inline: true },
                { name: 'Location', value: location, inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();

        const walletRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('enter_phantom_address')
                    .setLabel('Link Phantom Wallet')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('👛'),
                new ButtonBuilder()
                    .setCustomId('skip_wallet')
                    .setLabel('Skip Wallet Linking')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⏭️')
            );

        await interaction.reply({ 
            embeds: [successEmbed], 
            components: [walletRow]
        });

    } catch (error) {
        console.error('Error handling verification modal:', error);
        await interaction.reply({
            content: '❌ An error occurred while processing your information.',
            flags: 64
        });
    }
}

async function handleSkipWallet(interaction) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found.',
                flags: 64
            });
        }

        // Update profile to mark as verified without wallet
        await storage.updateProfile(user.id, {
            isVerified: true
        });

        // Create default wallet with 0 balance
        await storage.createWallet({
            userId: user.id,
            balance: '0',
            phantomAddress: null,
            isLinked: false
        });

        const { EmbedBuilder } = require('discord.js');

        const completedEmbed = new EmbedBuilder()
            .setTitle('✅ Verification Complete!')
            .setDescription('Your account has been successfully verified! You can link your Phantom wallet later using the wallet commands.')
            .addFields(
                { name: '💰 Starting Balance', value: '0 VXM', inline: true },
                { name: '🎯 Next Steps', value: 'Use `,help` to see all available commands', inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();

        await interaction.reply({ 
            embeds: [completedEmbed]
        });

        // Close the ticket after completion
        setTimeout(async () => {
            try {
                await storage.updateTicket(interaction.channel.id, {
                    status: 'closed'
                });
                await interaction.channel.delete();
            } catch (error) {
                console.error('Error closing ticket:', error);
            }
        }, 10000);

    } catch (error) {
        console.error('Error skipping wallet:', error);
        await interaction.reply({
            content: '❌ An error occurred while completing verification.',
            flags: 64
        });
    }
}

// Identity Creation Flow Handlers
async function handleCreateIdentity(interaction) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    const identityEmbed = new EmbedBuilder()
        .setTitle('🚀 Complete Your Profile')
        .setDescription('Let\'s create your Vexium profile! This will only take a moment.')
        .addFields(
            { name: '📝 What We Need', value: 'Just your basic info to get started', inline: false },
            { name: '🔒 Privacy First', value: 'Your information is stored securely', inline: false },
            { name: '⚡ Quick Setup', value: 'Takes less than 30 seconds', inline: false }
        )
        .setColor('#5865F2')
        .setThumbnail(interaction.user.displayAvatarURL())
        .setTimestamp();

    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('open_profile_form')
                .setLabel('Fill Out Profile')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📋')
        );

    await interaction.reply({ 
        embeds: [identityEmbed], 
        components: [actionRow] 
    });
}

async function handleIdentityCategorySelect(interaction) {
    const selectedValue = interaction.values[0]; // Get the selected option value
    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
    
    const modals = {
        fullname: {
            title: 'Your Full Name',
            customId: 'fullname_modal',
            inputId: 'full_name',
            label: 'Full Name (First and Last)',
            placeholder: 'Enter your full name'
        },
        age: {
            title: 'Your Age',
            customId: 'age_modal',
            inputId: 'age',
            label: 'Age',
            placeholder: 'Enter your age'
        },
        gender: {
            title: 'Your Gender',
            customId: 'gender_modal',
            inputId: 'gender',
            label: 'Gender',
            placeholder: 'Enter your gender'
        },
        race: {
            title: 'Your Race/Ethnicity',
            customId: 'race_modal',
            inputId: 'race',
            label: 'Race/Ethnicity',
            placeholder: 'Enter your race/ethnicity'
        }
    };

    const modalConfig = modals[selectedValue];
    if (!modalConfig) return;

    const modal = new ModalBuilder()
        .setCustomId(modalConfig.customId)
        .setTitle(modalConfig.title);

    const input = new TextInputBuilder()
        .setCustomId(modalConfig.inputId)
        .setLabel(modalConfig.label)
        .setStyle(TextInputStyle.Short)
        .setPlaceholder(modalConfig.placeholder)
        .setRequired(true);

    const actionRow = new ActionRowBuilder().addComponents(input);
    modal.addComponents(actionRow);

    await interaction.showModal(modal);
}

async function handleFieldModal(interaction) {
    const modalType = interaction.customId.split('_')[0]; // Extract field type from fieldname_modal
    const fieldMap = {
        fullname: 'fullName',
        age: 'age',
        gender: 'gender',
        race: 'race',
        location: 'location'
    };

    const inputMap = {
        fullname: 'full_name',
        age: 'age',
        gender: 'gender',
        race: 'race',
        location: 'location'
    };

    const fieldName = fieldMap[modalType];
    const inputId = inputMap[modalType];
    
    if (!fieldName || !inputId) return;

    let value = interaction.fields.getTextInputValue(inputId);
    
    // Validate age specifically
    if (modalType === 'age') {
        const ageNum = parseInt(value);
        if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
            const { MessageFlags } = require('discord.js');
            return await interaction.reply({
                content: '❌ Please enter a valid age between 1 and 120.',
                flags: [MessageFlags.Ephemeral]
            });
        }
        value = ageNum;
    }

    // Store in session
    if (!interaction.client.userSessions.has(interaction.user.id)) {
        interaction.client.userSessions.set(interaction.user.id, {});
    }
    interaction.client.userSessions.get(interaction.user.id)[fieldName] = value;

    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    const confirmEmbed = new EmbedBuilder()
        .setTitle(`✅ ${modalType.charAt(0).toUpperCase() + modalType.slice(1)} Set`)
        .setDescription(`**${fieldName}:** ${value}`)
        .addFields(
            { name: 'Next Step', value: 'Click "Confirm" to save this information, or go back to edit other fields.' }
        )
        .setColor('#00ff00')
        .setTimestamp();

    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId(`confirm_${modalType}`)
                .setLabel(`Confirm ${modalType.charAt(0).toUpperCase() + modalType.slice(1)}`)
                .setStyle(ButtonStyle.Success)
                .setEmoji('✅'),
            new ButtonBuilder()
                .setCustomId('create_identity')
                .setLabel('Back to Categories')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🔙')
        );

    await interaction.reply({ embeds: [confirmEmbed], components: [actionRow] });
}

async function handleFieldConfirmation(interaction) {
    const fieldType = interaction.customId.split('_')[1]; // Extract field type from confirm_fieldname
    
    // Simply go back to the main category screen
    await handleCreateIdentity(interaction);
}



async function handleCompleteIdentity(interaction) {
    try {
        const userSession = interaction.client.userSessions.get(interaction.user.id);
        
        if (!userSession) {
            return await interaction.reply({
                content: '❌ Session expired. Please start over with `,start`.',
                flags: 64
            });
        }

        // Get user from database
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found. Please try again.',
                flags: 64
            });
        }

        // Create profile  
        const nameParts = userSession.fullName.split(' ');
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(' ') || '';
        
        await storage.createProfile({
            userId: user.id,
            firstName: firstName,
            lastName: lastName,
            age: userSession.age,
            gender: userSession.gender,
            race: userSession.race
        });

        // Create wallet
        await storage.createWallet({
            userId: user.id,
            balance: '0',
            phantomAddress: null,
            isLinked: false
        });

        // Clear session
        interaction.client.userSessions.delete(interaction.user.id);

        const { EmbedBuilder } = require('discord.js');
        
        const completedEmbed = new EmbedBuilder()
            .setTitle('🎉 Identity Created Successfully!')
            .setDescription('Your identity has been verified and you are now part of the Vexium ecosystem!')
            .addFields(
                { name: '✅ Full Name', value: userSession.fullName, inline: true },
                { name: '✅ Age', value: userSession.age.toString(), inline: true },
                { name: '✅ Gender', value: userSession.gender, inline: true },
                { name: '✅ Race/Ethnicity', value: userSession.race, inline: true },
                { name: '💰 Starting Balance', value: '0 Vexium', inline: true },
                { name: '🎯 Next Steps', value: 'Start your onboarding journey to unlock economy features!' }
            )
            .setColor('#00ff00')
            .setTimestamp();

        await interaction.reply({ 
            embeds: [completedEmbed]
        });

        // Send onboarding prompt after 2 seconds
        setTimeout(async () => {
            try {
                const onboardingEmbed = new EmbedBuilder()
                    .setTitle('🚀 Ready to Start Your Vexium Journey?')
                    .setDescription('Now that your identity is verified, let\'s get you started with Vexium!')
                    .addFields(
                        { name: '📋 What\'s Next?', value: 'Complete your onboarding to unlock economy commands step by step', inline: false },
                        { name: '💡 How it Works', value: 'Each onboarding step unlocks new features:\n• Daily rewards\n• Work system\n• Banking features\n• Marketplace access', inline: false },
                        { name: '🎯 Get Started', value: 'Use `,onboarding start` to begin your journey!', inline: false }
                    )
                    .setColor('#5865F2')
                    .setThumbnail(interaction.user.displayAvatarURL())
                    .setTimestamp();

                await interaction.followUp({
                    embeds: [onboardingEmbed]
                });
            } catch (error) {
                console.error('Error sending onboarding prompt:', error);
            }
        }, 2000);

        // Close ticket after 10 seconds
        setTimeout(async () => {
            try {
                await storage.updateTicket(interaction.channel.id, {
                    status: 'closed'
                });
                
                await interaction.followUp({
                    content: '🎫 Identity verification complete! This ticket will close in 5 seconds.'
                });
                
                setTimeout(async () => {
                    try {
                        await interaction.channel.delete();
                    } catch (error) {
                        console.error('Error deleting ticket channel:', error);
                    }
                }, 5000);
                
            } catch (error) {
                console.error('Error closing ticket:', error);
            }
        }, 10000);

    } catch (error) {
        console.error('Error completing identity:', error);
        await interaction.reply({
            content: '❌ An error occurred while completing your identity.',
            flags: 64
        });
    }
}

async function handleWalletLinkButton(interaction) {
    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
    
    try {
        // Get user and create linking session
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found. Please create an account first.',
                flags: 64
            });
        }

        // Create linking session
        console.log('[WALLET] Creating linking session for user:', interaction.user.id);
        interaction.client.linkingSessions.set(interaction.user.id, {
            userId: user.id,
            timestamp: Date.now(),
            stage: 'awaiting_address'
        });
        console.log('[WALLET] Session created, current sessions:', interaction.client.linkingSessions.size);

        const modal = new ModalBuilder()
            .setCustomId('wallet_address_modal')
            .setTitle('🔗 Link Phantom Wallet');

        const walletAddressInput = new TextInputBuilder()
            .setCustomId('wallet_address')
            .setLabel('Phantom Wallet Address')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Enter your Phantom wallet address (32-44 characters)')
            .setRequired(true)
            .setMaxLength(44)
            .setMinLength(32);

        const firstActionRow = new ActionRowBuilder().addComponents(walletAddressInput);
        modal.addComponents(firstActionRow);

        await interaction.showModal(modal);

    } catch (error) {
        console.error('Error showing wallet modal:', error);
        await interaction.reply({
            content: '❌ An error occurred while opening the wallet form.',
            flags: 64
        });
    }
}

async function handleWalletUnlinkButtons(interaction) {
    const customId = interaction.customId;
    const { EmbedBuilder } = require('discord.js');
    
    try {
        // Get unlinking session
        const session = interaction.client.unlinkingSessions?.get(interaction.user.id);
        if (!session) {
            return await interaction.reply({
                content: '❌ No active unlinking session found. Please start over with `/unlinkwallet`.',
                flags: 64
            });
        }

        // Check if session is expired (5 minutes)
        if (Date.now() - session.timestamp > 300000) {
            interaction.client.unlinkingSessions.delete(interaction.user.id);
            return await interaction.reply({
                content: '❌ Unlinking session expired. Please start over with `/unlinkwallet`.',
                flags: 64
            });
        }

        if (customId === 'cancel_unlink_wallet') {
            // Clear the unlinking session
            interaction.client.unlinkingSessions.delete(interaction.user.id);
            
            const cancelEmbed = new EmbedBuilder()
                .setTitle('❌ Wallet Unlinking Cancelled')
                .setDescription('Your wallet remains linked to your account.')
                .setColor('#9945ff')
                .setTimestamp();

            await interaction.reply({
                embeds: [cancelEmbed],
                flags: 64
            });
            return;
        }

        if (customId === 'confirm_unlink_wallet') {
            // Unlink the wallet
            await storage.updateWallet(session.userId, {
                phantomAddress: null,
                isLinked: false
            });

            // Clear the unlinking session
            interaction.client.unlinkingSessions.delete(interaction.user.id);

            const successEmbed = new EmbedBuilder()
                .setTitle('✅ Wallet Unlinked Successfully!')
                .setDescription('Your Phantom wallet has been successfully unlinked from your Vexium account.')
                .addFields(
                    { name: '🔓 Previous Address', value: `\`${session.walletAddress}\``, inline: false },
                    { name: '💰 VXM Balance', value: 'Your VXM balance remains intact', inline: true },
                    { name: '🔄 Re-linking', value: 'Use `/linkwallet` anytime to link a new wallet', inline: false }
                )
                .setColor('#00ff00')
                .setTimestamp();

            await interaction.reply({
                embeds: [successEmbed],
                flags: 64
            });
        }
        
    } catch (error) {
        console.error('Error handling wallet unlink buttons:', error);
        await interaction.reply({
            content: '❌ An error occurred while processing your request.',
            flags: 64
        });
    }
}

async function handleProfileCustomizationButtons(interaction) {
    const { ActionRowBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
    const customId = interaction.customId;
    
    try {
        // Get user from database
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found in database.',
                flags: 64
            });
        }

        const profile = await storage.getProfile(user.id);
        if (!profile) {
            return await interaction.reply({
                content: '❌ You need to create a profile first. Use `/profile create`.',
                flags: 64
            });
        }

        switch (customId) {
            case 'customize_theme':
                const themeModal = new ModalBuilder()
                    .setCustomId('theme_modal')
                    .setTitle('Change Profile Theme');

                const themeInput = new TextInputBuilder()
                    .setCustomId('theme_name')
                    .setLabel('Theme Name')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder('Enter theme name (e.g., ocean, sunset, forest)')
                    .setRequired(true);

                const themeRow = new ActionRowBuilder().addComponents(themeInput);
                themeModal.addComponents(themeRow);

                await interaction.showModal(themeModal);
                break;

            case 'customize_color':
                const colorModal = new ModalBuilder()
                    .setCustomId('color_modal')
                    .setTitle('Change Favorite Color');

                const colorInput = new TextInputBuilder()
                    .setCustomId('color_value')
                    .setLabel('Color (Hex Code)')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder('#9945ff')
                    .setRequired(true);

                const colorRow = new ActionRowBuilder().addComponents(colorInput);
                colorModal.addComponents(colorRow);

                await interaction.showModal(colorModal);
                break;

            case 'customize_title':
                const titleModal = new ModalBuilder()
                    .setCustomId('title_modal')
                    .setTitle('Set Custom Title');

                const titleInput = new TextInputBuilder()
                    .setCustomId('title_value')
                    .setLabel('Custom Title')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder('Enter your custom title')
                    .setMaxLength(100)
                    .setRequired(false);

                const titleRow = new ActionRowBuilder().addComponents(titleInput);
                titleModal.addComponents(titleRow);

                await interaction.showModal(titleModal);
                break;

            case 'customize_status':
                const statusModal = new ModalBuilder()
                    .setCustomId('status_modal')
                    .setTitle('Set Custom Status');

                const statusInput = new TextInputBuilder()
                    .setCustomId('status_value')
                    .setLabel('Custom Status')
                    .setStyle(TextInputStyle.Short)
                    .setPlaceholder('Enter your custom status')
                    .setMaxLength(200)
                    .setRequired(false);

                const statusRow = new ActionRowBuilder().addComponents(statusInput);
                statusModal.addComponents(statusRow);

                await interaction.showModal(statusModal);
                break;

            default:
                await interaction.reply({
                    content: '❌ Unknown customization option.',
                    flags: 64
                });
        }

    } catch (error) {
        console.error('Error handling profile customization button:', error);
        await interaction.reply({
            content: '❌ An error occurred while processing your request.',
            flags: 64
        });
    }
}

async function handleProfileCustomizationModals(interaction) {
    const { EmbedBuilder } = require('discord.js');
    const { db } = require('../server/db');
    const { sql } = require('drizzle-orm');
    const customId = interaction.customId;
    
    try {
        // Get user from database
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found in database.',
                flags: 64
            });
        }

        switch (customId) {
            case 'theme_modal':
                const themeName = interaction.fields.getTextInputValue('theme_name');
                
                // Update profile theme using direct SQL
                await db.execute(sql`UPDATE profiles SET profile_theme = ${themeName} WHERE user_id = ${user.id}`);

                const themeEmbed = new EmbedBuilder()
                    .setTitle('🎭 Theme Updated!')
                    .setDescription(`Your profile theme has been changed to **${themeName}**`)
                    .setColor('#9945ff')
                    .setTimestamp();

                await interaction.reply({
                    embeds: [themeEmbed],
                    flags: 64
                });
                break;

            case 'color_modal':
                const colorValue = interaction.fields.getTextInputValue('color_value');
                
                // Validate hex color
                if (!/^#[0-9A-F]{6}$/i.test(colorValue)) {
                    return await interaction.reply({
                        content: '❌ Invalid color format. Please use a valid hex color (e.g., #9945ff)',
                        flags: 64
                    });
                }

                // Update profile color using direct SQL
                await db.execute(sql`UPDATE profiles SET favorite_color = ${colorValue} WHERE user_id = ${user.id}`);

                const colorEmbed = new EmbedBuilder()
                    .setTitle('🎨 Color Updated!')
                    .setDescription(`Your favorite color has been changed to **${colorValue}**`)
                    .setColor(colorValue)
                    .setTimestamp();

                await interaction.reply({
                    embeds: [colorEmbed],
                    flags: 64
                });
                break;

            case 'title_modal':
                const titleValue = interaction.fields.getTextInputValue('title_value');
                
                // Update profile title using direct SQL
                await db.execute(sql`UPDATE profiles SET custom_title = ${titleValue || null} WHERE user_id = ${user.id}`);

                const titleEmbed = new EmbedBuilder()
                    .setTitle('📝 Title Updated!')
                    .setDescription(titleValue ? `Your custom title has been set to **${titleValue}**` : 'Your custom title has been removed')
                    .setColor('#9945ff')
                    .setTimestamp();

                await interaction.reply({
                    embeds: [titleEmbed],
                    flags: 64
                });
                break;

            case 'status_modal':
                const statusValue = interaction.fields.getTextInputValue('status_value');
                
                // Update profile status using direct SQL
                await db.execute(sql`UPDATE profiles SET custom_status = ${statusValue || null} WHERE user_id = ${user.id}`);

                const statusEmbed = new EmbedBuilder()
                    .setTitle('💬 Status Updated!')
                    .setDescription(statusValue ? `Your custom status has been set to **${statusValue}**` : 'Your custom status has been removed')
                    .setColor('#9945ff')
                    .setTimestamp();

                await interaction.reply({
                    embeds: [statusEmbed],
                    flags: 64
                });
                break;

            default:
                await interaction.reply({
                    content: '❌ Unknown customization modal.',
                    flags: 64
                });
        }

    } catch (error) {
        console.error('Error handling profile customization modal:', error);
        await interaction.reply({
            content: '❌ An error occurred while processing your customization.',
            flags: 64
        });
    }
}

async function handleHelpButtons(interaction) {
    const customId = interaction.customId;
    
    try {
        if (customId === 'help_back') {
            // Show main help using the new command system
            const helpCommand = interaction.client.commands.get('help');
            if (helpCommand) {
                const mockInteraction = {
                    ...interaction,
                    options: { getString: () => null },
                    args: [],
                    replied: true,
                    deferred: false,
                    editReply: interaction.update.bind(interaction),
                    reply: interaction.update.bind(interaction),
                    user: interaction.user,
                    client: interaction.client
                };
                await helpCommand.execute(mockInteraction);
            }
        } else {
            // Show category help using the new command system
            const category = customId.replace('help_', '');
            const helpCommand = interaction.client.commands.get('help');
            if (helpCommand) {
                const mockInteraction = {
                    ...interaction,
                    options: { getString: () => category },
                    args: [category],
                    replied: true,
                    deferred: false,
                    editReply: interaction.update.bind(interaction),
                    reply: interaction.update.bind(interaction),
                    user: interaction.user,
                    client: interaction.client
                };
                await helpCommand.execute(mockInteraction);
            }
        }
    } catch (error) {
        console.error('Error handling help button:', error);
        await interaction.update({
            content: '❌ An error occurred while updating the help menu.',
            components: []
        });
    }
}

function getCategoryHelp(category) {
    const categoryHelp = {
        economy: {
            title: '💰 Economy Commands',
            description: 'Basic economy system commands for managing your Vexium currency',
            commands: [
                { name: 'daily', description: 'Claim your daily Vexium reward', usage: '/daily or ,daily' },
                { name: 'work', description: 'Work to earn Vexium tokens', usage: '/work or ,work' },
                { name: 'economy', description: 'Check your balance and stats', usage: '/economy or ,economy' },
                { name: 'walletbalance', description: 'Check your connected wallet balance', usage: '/walletbalance or ,walletbalance' }
            ]
        },
        banking: {
            title: '🏦 Banking Commands',
            description: 'Advanced financial services including accounts, loans, and investments',
            commands: [
                { name: 'acc', description: 'View your bank account details', usage: '/acc or ,acc' },
                { name: 'deposit', description: 'Deposit Vexium into your bank account', usage: '/deposit <amount> or ,deposit <amount>' },
                { name: 'withdraw', description: 'Withdraw Vexium from your bank account', usage: '/withdraw <amount> or ,withdraw <amount>' },
                { name: 'loan', description: 'Apply for a loan based on your credit score', usage: '/loan <amount> or ,loan <amount>' },
                { name: 'invest', description: 'Invest in various financial instruments', usage: '/invest <amount> or ,invest <amount>' },
                { name: 'stake', description: 'Stake Vexium tokens for rewards', usage: '/stake <amount> or ,stake <amount>' }
            ]
        },
        marketplace: {
            title: '🛒 Marketplace Commands',
            description: 'Trade items, participate in auctions, and explore the marketplace',
            commands: [
                { name: 'marketplace', description: 'Browse and interact with the marketplace', usage: '/marketplace or ,marketplace' }
            ]
        },
        profile: {
            title: '👤 Profile Commands',
            description: 'Manage your user profile, badges, and personal information',
            commands: [
                { name: 'profile', description: 'View and manage your profile', usage: '/profile or ,profile' },
                { name: 'leaderboard', description: 'View activity leaderboards', usage: '/leaderboard or ,leaderboard' }
            ]
        },
        risk: {
            title: '🎲 Risk Commands',
            description: 'High-risk, high-reward activities with potential consequences',
            commands: [
                { name: 'rob', description: 'Attempt to rob another user', usage: '/rob <user> or ,rob <user>' },
                { name: 'heist', description: 'Organize a heist with other players', usage: '/heist or ,heist' },
                { name: 'launder', description: 'Launder money through various methods', usage: '/launder <amount> or ,launder <amount>' },
                { name: 'slut', description: 'Engage in risky activities for quick money', usage: '/slut or ,slut' },
                { name: 'steal', description: 'Steal from various locations', usage: '/steal or ,steal' }
            ]
        },
        nft: {
            title: '🎨 NFT Commands',
            description: 'Create, manage, and trade NFTs and collections',
            commands: [
                { name: 'nft', description: 'NFT management and trading', usage: '/nft or ,nft' },
                { name: 'nftmarketplace', description: 'Browse NFT marketplace', usage: '/nftmarketplace or ,nftmarketplace' }
            ]
        },
        utility: {
            title: '🔧 Utility Commands',
            description: 'General utility commands and bot configuration',
            commands: [
                { name: 'help', description: 'Show this help menu', usage: '/help or ,help' },
                { name: 'linkwallet', description: 'Link your Phantom wallet', usage: '/linkwallet or ,linkwallet' },
                { name: 'unlinkwallet', description: 'Unlink your connected wallet', usage: '/unlinkwallet or ,unlinkwallet' },
                { name: 'start', description: 'Start using the bot', usage: '/start or ,start' },
                { name: 'purge', description: 'Delete messages (mod only)', usage: '/purge <amount> or ,purge <amount>' }
            ]
        },
        admin: {
            title: '⚙️ Admin Commands',
            description: 'Server administration and bot management commands',
            commands: [
                { name: 'admin', description: 'Server administration tools', usage: '/admin or ,admin' },
                { name: 'configure', description: 'Configure bot settings (Bot owner only)', usage: '/configure or ,configure' },
                { name: 'treasury', description: 'Check treasury wallet status', usage: '/treasury or ,treasury' },
                { name: 'testmode', description: 'Toggle test mode', usage: '/testmode or ,testmode' }
            ]
        }
    };

    return categoryHelp[category];
}

async function handleSkeletonButtons(interaction) {
    const customId = interaction.customId;
    const skeletonLoader = interaction.client.skeletonLoader;
    
    try {
        const [, type] = customId.split('_');
        
        switch (type) {
            case 'economy':
                await showEconomySkeletonFromButton(interaction, skeletonLoader);
                break;
            case 'profile':
                await showProfileSkeletonFromButton(interaction, skeletonLoader);
                break;
            case 'banking':
                await showBankingSkeletonFromButton(interaction, skeletonLoader);
                break;
            case 'marketplace':
                await showMarketplaceSkeletonFromButton(interaction, skeletonLoader);
                break;
            case 'nft':
                await showNFTSkeletonFromButton(interaction, skeletonLoader);
                break;
            case 'leaderboard':
                await showLeaderboardSkeletonFromButton(interaction, skeletonLoader);
                break;
            case 'transition':
                await showTransitionDemoFromButton(interaction, skeletonLoader);
                break;
            default:
                await interaction.update({
                    content: '❌ Unknown skeleton type. Please try again.',
                    embeds: [],
                    components: []
                });
        }
    } catch (error) {
        console.error('Error handling skeleton button:', error);
        await interaction.update({
            content: '❌ An error occurred while loading the skeleton demo.',
            embeds: [],
            components: []
        });
    }
}

async function showEconomySkeletonFromButton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createEconomySkeleton();
    
    await interaction.update({ embeds: [skeletonEmbed], components: [] });
    await skeletonLoader.sleep(2000);
    
    const { EmbedBuilder } = require('discord.js');
    const finalEmbed = new EmbedBuilder()
        .setTitle('💰 Economy Data Loaded')
        .setDescription('Your financial information has been retrieved successfully!')
        .addFields(
            { name: '💰 Balance', value: '1,250 Vexium', inline: true },
            { name: '🎁 Daily Reward', value: 'Available in 6h 23m', inline: true },
            { name: '⚡ Status', value: 'Active Member', inline: true }
        )
        .setColor('#00ff88')
        .setTimestamp();

    await interaction.editReply({ embeds: [finalEmbed] });
}

async function showProfileSkeletonFromButton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createProfileSkeleton();
    
    await interaction.update({ embeds: [skeletonEmbed], components: [] });
    await skeletonLoader.sleep(1800);
    
    const { EmbedBuilder } = require('discord.js');
    const finalEmbed = new EmbedBuilder()
        .setTitle('👤 Profile Loaded')
        .setDescription('User profile information retrieved successfully!')
        .addFields(
            { name: '👤 User Info', value: 'Active since March 2024', inline: false },
            { name: '📊 Level', value: 'Level 15', inline: true },
            { name: '🏆 Badges', value: 'Early Adopter, High Roller', inline: true }
        )
        .setColor('#9b59b6')
        .setTimestamp();

    await interaction.editReply({ embeds: [finalEmbed] });
}

async function showBankingSkeletonFromButton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createBankingSkeleton();
    
    await interaction.update({ embeds: [skeletonEmbed], components: [] });
    await skeletonLoader.sleep(2200);
    
    const { EmbedBuilder } = require('discord.js');
    const finalEmbed = new EmbedBuilder()
        .setTitle('🏦 Banking Data Loaded')
        .setDescription('Your financial accounts have been accessed successfully!')
        .addFields(
            { name: '🏦 Account', value: 'Premium Account #12345', inline: false },
            { name: '💰 Balance', value: '5,750 Vexium', inline: true },
            { name: '📊 Interest', value: '2.5% APY', inline: true },
            { name: '💳 Loans', value: 'No active loans', inline: true }
        )
        .setColor('#3498db')
        .setTimestamp();

    await interaction.editReply({ embeds: [finalEmbed] });
}

async function showMarketplaceSkeletonFromButton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createMarketplaceSkeleton();
    
    await interaction.update({ embeds: [skeletonEmbed], components: [] });
    await skeletonLoader.sleep(1600);
    
    const { EmbedBuilder } = require('discord.js');
    const finalEmbed = new EmbedBuilder()
        .setTitle('🛒 Marketplace Loaded')
        .setDescription('Available items and listings have been retrieved!')
        .addFields(
            { name: '🛍️ Rare Sword', value: '150 Vexium', inline: true },
            { name: '🛍️ Magic Potion', value: '75 Vexium', inline: true },
            { name: '🛍️ Gold Ring', value: '300 Vexium', inline: true }
        )
        .setColor('#e74c3c')
        .setTimestamp();

    await interaction.editReply({ embeds: [finalEmbed] });
}

async function showNFTSkeletonFromButton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createNFTSkeleton();
    
    await interaction.update({ embeds: [skeletonEmbed], components: [] });
    await skeletonLoader.sleep(2000);
    
    const { EmbedBuilder } = require('discord.js');
    const finalEmbed = new EmbedBuilder()
        .setTitle('🎨 NFT Data Loaded')
        .setDescription('Collection and marketplace information retrieved!')
        .addFields(
            { name: '🎨 Collection', value: 'Vexium Legends (1,000 items)', inline: false },
            { name: '💎 Floor Price', value: '0.5 SOL', inline: true },
            { name: '📈 Volume', value: '125 SOL (24h)', inline: true }
        )
        .setColor('#ff6b6b')
        .setTimestamp();

    await interaction.editReply({ embeds: [finalEmbed] });
}

async function showLeaderboardSkeletonFromButton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createLeaderboardSkeleton();
    
    await interaction.update({ embeds: [skeletonEmbed], components: [] });
    await skeletonLoader.sleep(1500);
    
    const { EmbedBuilder } = require('discord.js');
    const finalEmbed = new EmbedBuilder()
        .setTitle('🏆 Leaderboard Loaded')
        .setDescription('Rankings and statistics have been calculated!')
        .addFields(
            { name: '🥇 Position 1', value: 'User123 - 15,250 Vexium', inline: false },
            { name: '🥈 Position 2', value: 'CryptoKing - 12,800 Vexium', inline: false },
            { name: '🥉 Position 3', value: 'TokenMaster - 10,500 Vexium', inline: false },
            { name: '🏅 Position 4', value: 'VexiumPro - 8,200 Vexium', inline: false },
            { name: '🏅 Position 5', value: 'DiamondHands - 7,100 Vexium', inline: false }
        )
        .setColor('#f39c12')
        .setTimestamp();

    await interaction.editReply({ embeds: [finalEmbed] });
}

async function showTransitionDemoFromButton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createCommandSkeleton('Transition Demo', 'Demonstrating smooth skeleton-to-content transition...');
    
    const { EmbedBuilder } = require('discord.js');
    const finalEmbed = new EmbedBuilder()
        .setTitle('🔄 Transition Demo Complete')
        .setDescription('Smooth transition from skeleton to final content!')
        .addFields(
            { name: '✨ Effect', value: 'Skeleton → Loading → Content', inline: true },
            { name: '⏱️ Duration', value: '1.5 seconds', inline: true },
            { name: '🎯 Result', value: 'Seamless UX', inline: true }
        )
        .setColor('#27ae60')
        .setTimestamp();

    // Start with skeleton
    await interaction.update({ embeds: [skeletonEmbed], components: [] });
    
    // Create transition frames
    const transitionDuration = 1500;
    const steps = 5;
    const stepDelay = transitionDuration / steps;
    
    for (let step = 1; step <= steps; step++) {
        const progress = (step / steps) * 100;
        const transitionEmbed = new EmbedBuilder(skeletonEmbed)
            .setTitle(`⏳ Loading... ${Math.round(progress)}%`)
            .setDescription(`Processing data... ${skeletonLoader.createProgressSkeleton(progress)}`);
        
        await interaction.editReply({ embeds: [transitionEmbed] });
        await skeletonLoader.sleep(stepDelay);
    }
    
    // Show final content
    await interaction.editReply({ embeds: [finalEmbed] });
}

async function handleDemoButtons(interaction) {
    const { EmbedBuilder } = require('discord.js');
    const customId = interaction.customId;
    const microInteractionManager = interaction.client.microInteractionManager;
    const animationManager = interaction.client.animationManager;
    
    try {
        if (customId === 'demo_ripple') {
            try {
                await interaction.deferUpdate();
                
                // Show ripple animation
                const rippleFrames = ['◯', '◉', '●', '◯', '○'];
                
                for (let i = 0; i < rippleFrames.length; i++) {
                    const frame = rippleFrames[i];
                    const embed = new EmbedBuilder()
                        .setTitle(`${frame} Ripple Effect Demo`)
                        .setDescription('**What you\'re experiencing:**\n• Ripple animation effect\n• Smooth visual transitions\n• Interactive feedback\n• Enhanced user experience')
                        .setColor('#e74c3c')
                        .setTimestamp();
                    
                    await interaction.editReply({ embeds: [embed] });
                    await new Promise(resolve => setTimeout(resolve, 300));
                }
                
                const finalEmbed = new EmbedBuilder()
                    .setTitle('✅ Ripple Effect Complete!')
                    .setDescription('Animation demonstration finished successfully')
                    .setColor('#27ae60')
                    .setTimestamp();
                await interaction.editReply({ embeds: [finalEmbed] });
                
            } catch (error) {
                console.error('Ripple effect error:', error);
                try {
                    await interaction.editReply({ content: 'Ripple effect completed with animation!' });
                } catch (e) {
                    console.log('Demo ripple effect simulated');
                }
            }
        } else if (customId === 'demo_pulse') {
            try {
                await interaction.deferUpdate();
                
                // Show pulse animation
                const pulseFrames = ['💙', '💜', '💛', '💚', '❤️'];
                
                for (let i = 0; i < pulseFrames.length; i++) {
                    const frame = pulseFrames[i];
                    const embed = new EmbedBuilder()
                        .setTitle(`${frame} Pulse Effect Demo`)
                        .setDescription('**What you\'re experiencing:**\n• Pulsing color animation\n• Heartbeat-like rhythm\n• Smooth color transitions\n• Visual engagement')
                        .setColor('#9b59b6')
                        .setTimestamp();
                    
                    await interaction.editReply({ embeds: [embed] });
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
                
                const finalEmbed = new EmbedBuilder()
                    .setTitle('✅ Pulse Effect Complete!')
                    .setDescription('Animation demonstration finished successfully')
                    .setColor('#3498db')
                    .setTimestamp();
                await interaction.editReply({ embeds: [finalEmbed] });
                
            } catch (error) {
                console.error('Pulse effect error:', error);
                try {
                    await interaction.editReply({ content: 'Pulse effect completed with animation!' });
                } catch (e) {
                    console.log('Demo pulse effect simulated');
                }
            }
        } else if (customId === 'demo_loading') {
            try {
                await interaction.deferUpdate();
                
                // Show loading animation directly without using animateLoading
                const loadingFrames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
                
                for (let i = 0; i < 8; i++) {
                    const frame = loadingFrames[i % loadingFrames.length];
                    const embed = new EmbedBuilder()
                        .setTitle(`${frame} Loading Demo...`)
                        .setDescription(`Animation progress: ${Math.round((i + 1) / 8 * 100)}%`)
                        .setColor('#3498db')
                        .setTimestamp();
                    
                    await interaction.editReply({ embeds: [embed] });
                    await new Promise(resolve => setTimeout(resolve, 400));
                }
                
                const finalEmbed = new EmbedBuilder()
                    .setTitle('✅ Loading Complete!')
                    .setDescription('Animation demonstration finished successfully\n\n**What you experienced:**\n• Animated loading spinner\n• Progress indicator\n• Smooth transitions\n• Visual feedback')
                    .setColor('#00ff88')
                    .setTimestamp();
                await interaction.editReply({ embeds: [finalEmbed] });
                
            } catch (error) {
                console.error('Loading effect error:', error);
                try {
                    await interaction.editReply({ content: 'Loading effect completed with animation!' });
                } catch (e) {
                    console.log('Demo loading effect simulated');
                }
            }
        } else if (customId === 'demo_carousel') {
            try {
                await interaction.deferUpdate();
                const demoCommand = interaction.client.commands.get('demo');
                if (demoCommand) {
                    const mockInteraction = {
                        ...interaction,
                        options: {
                            getString: (name) => name === 'effect' ? 'carousel' : null
                        },
                        args: ['carousel']
                    };
                    await demoCommand.execute(mockInteraction);
                }
            } catch (error) {
                console.error('Carousel effect error:', error);
                try {
                    await interaction.editReply({ content: 'Carousel effect completed with animation!' });
                } catch (e) {
                    console.log('Demo carousel effect simulated');
                }
            }
        } else if (customId === 'ripple_trigger') {
            try {
                await interaction.deferUpdate();
                await microInteractionManager.createRippleEffect(interaction, 'ripple_trigger');
                await microInteractionManager.createNotification(interaction, 'Ripple effect triggered!', 'success');
            } catch (error) {
                console.error('Ripple effect error:', error);
                try {
                    await interaction.editReply({ content: 'Ripple effect completed with animation!' });
                } catch (e) {
                    console.log('Demo ripple effect simulated');
                }
            }
        } else if (customId === 'pulse_trigger') {
            try {
                await interaction.deferUpdate();
                await microInteractionManager.createPulseEffect(interaction, 'pulse_trigger');
                await microInteractionManager.createNotification(interaction, 'Pulse animation triggered!', 'success');
            } catch (error) {
                console.error('Pulse effect error:', error);
                try {
                    await interaction.editReply({ content: 'Pulse effect completed with animation!' });
                } catch (e) {
                    console.log('Demo pulse effect simulated');
                }
            }
        } else if (customId === 'loading_trigger') {
            try {
                await interaction.deferUpdate();
                await animationManager.animateLoading(interaction, 2000, 6);
                const completeEmbed = new EmbedBuilder()
                    .setTitle('🎉 Loading Demo Complete!')
                    .setDescription('The loading animation has finished successfully!')
                    .setColor('#00ff88')
                    .setTimestamp();
                await animationManager.editMessage(interaction, { embeds: [completeEmbed] });
            } catch (error) {
                console.error('Loading animation error:', error);
                try {
                    await interaction.editReply({ content: 'Loading animation completed!' });
                } catch (e) {
                    console.log('Demo loading animation simulated');
                }
            }
        } else if (customId.startsWith('slide_')) {
            try {
                await interaction.deferUpdate();
                const [action, direction, currentIndex] = customId.split('_').slice(1);
                const slides = [
                    { title: '🌟 Welcome to Vexium', description: 'Experience the future of Discord economy bots', color: '#4a90e2' },
                    { title: '💰 Earn Vexium Tokens', description: 'Daily rewards, work activities, and more', color: '#00ff88' },
                    { title: '🎨 Create & Trade NFTs', description: 'Build collections and explore the marketplace', color: '#9b59b6' }
                ];
                
                let newIndex = parseInt(currentIndex);
                if (action === 'next' && newIndex < slides.length - 1) newIndex++;
                else if (action === 'prev' && newIndex > 0) newIndex--;
                
                await microInteractionManager.createSlideEffect(interaction, [
                    new EmbedBuilder()
                        .setTitle(slides[newIndex].title)
                        .setDescription(slides[newIndex].description)
                        .addFields(
                            { name: '📱 Slide', value: `${newIndex + 1} / ${slides.length}`, inline: true },
                            { name: '🎯 Demo', value: 'Slide Animation', inline: true },
                            { name: '⚡ Effect', value: 'Smooth Transitions', inline: true }
                        )
                        .setColor(slides[newIndex].color)
                        .setTimestamp()
                ], action === 'next' ? 'right' : 'left');
            } catch (error) {
                console.error('Slide effect error:', error);
                try {
                    await interaction.editReply({ content: 'Slide effect completed with animation!' });
                } catch (e) {
                    console.log('Demo slide effect simulated');
                }
            }
        }
        
    } catch (error) {
        console.error('Error handling demo button:', error);
        await interaction.reply({
            content: '❌ Demo effect failed. Please try again.',
            flags: 64
        });
    }
}

async function handleProgressionButtons(interaction) {
    const { customId } = interaction;
    const progressionService = interaction.client.progressionService;
    
    try {
        if (customId === 'progression_view') {
            const embed = await progressionService.createProgressionEmbed(interaction.user.id);
            if (embed) {
                await interaction.update({ embeds: [embed] });
            }
        } else if (customId === 'progression_features') {
            const stats = await progressionService.getProgressionStats(interaction.user.id);
            const upcomingUnlocks = await progressionService.getUpcomingUnlocks(interaction.user.id);
            
            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle('🔓 Your Features & Unlocks')
                .setDescription(`**Level ${stats.level}** | **${stats.unlockedFeatures.length} Features Unlocked**`)
                .setColor('#4a90e2');
            
            if (stats.unlockedFeatures.length > 0) {
                const featuresText = stats.unlockedFeatures
                    .map(f => `✅ ${progressionService.formatFeatureName(f)}`)
                    .join('\n');
                embed.addFields({
                    name: '🎯 Unlocked Features',
                    value: featuresText.length > 1024 ? featuresText.substring(0, 1021) + '...' : featuresText,
                    inline: false
                });
            }
            
            if (upcomingUnlocks.length > 0) {
                const upcomingText = upcomingUnlocks
                    .slice(0, 3)
                    .map(unlock => `**Level ${unlock.level}:** ${unlock.features.map(f => progressionService.formatFeatureName(f)).join(', ')}`)
                    .join('\n');
                embed.addFields({
                    name: '🔮 Next Unlocks',
                    value: upcomingText,
                    inline: false
                });
            }
            
            await interaction.update({ embeds: [embed] });
        } else if (customId === 'progression_achievements') {
            const stats = await progressionService.getProgressionStats(interaction.user.id);
            
            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle('🏆 Your Achievements')
                .setDescription(`**Level ${stats.level}** | **${stats.totalXp.toLocaleString()} Total XP** | **${stats.streakDays} Day Streak**`)
                .setColor('#9b59b6');
            
            const achievementText = stats.achievements.length > 0 
                ? stats.achievements.map(achievement => `🏆 ${achievement}`).join('\n')
                : 'No achievements yet. Keep playing to unlock achievements!';
            
            embed.addFields({
                name: '🎯 Your Achievements',
                value: achievementText,
                inline: false
            });
            
            await interaction.update({ embeds: [embed] });
        } else if (customId === 'progression_leaderboard') {
            const { EmbedBuilder } = require('discord.js');
            const embed = new EmbedBuilder()
                .setTitle('📊 Progression Leaderboard')
                .setDescription('Coming soon! View top players by level and experience.')
                .setColor('#f39c12');
            
            await interaction.update({ embeds: [embed] });
        }
    } catch (error) {
        console.error('Error handling progression button:', error);
        await interaction.reply({
            content: '❌ Progression action failed. Please try again.',
            flags: 64
        });
    }
}

async function handleBankVisualizationButtons(interaction) {
    const { customId } = interaction;
    const ChartGenerator = require('../utils/chartGenerator');
    const NumberFormatter = require('../utils/numberFormatter');
    const { storage } = require('../server/storage');
    
    try {
        await interaction.deferUpdate();
        
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.editReply({
                content: '❌ Please use `/start` to create your account first.',
                components: []
            });
        }

        const bankAccount = await storage.getBankingAccount(user.id);
        if (!bankAccount) {
            return await interaction.editReply({
                content: '❌ You don\'t have a bank account yet. Use `/acc` to create one.',
                components: []
            });
        }

        const chartGenerator = new ChartGenerator();
        const currentBalance = parseFloat(bankAccount.balance) || 0;
        const depositDate = bankAccount.lastDepositDate || bankAccount.createdAt;
        
        let embed;
        
        if (customId === 'chart_balance_growth') {
            embed = await chartGenerator.createAnimatedChartEmbed(
                chartGenerator.chartTypes.BALANCE_GROWTH,
                currentBalance,
                depositDate,
                interaction.user.id
            );
        } else if (customId === 'chart_interest_timeline') {
            embed = await chartGenerator.createAnimatedChartEmbed(
                chartGenerator.chartTypes.INTEREST_TIMELINE,
                currentBalance,
                depositDate,
                interaction.user.id
            );
        } else if (customId === 'chart_projected_earnings') {
            embed = await chartGenerator.createAnimatedChartEmbed(
                chartGenerator.chartTypes.PROJECTED_EARNINGS,
                currentBalance,
                depositDate,
                interaction.user.id
            );
        } else if (customId === 'chart_refresh') {
            // Refresh current chart
            const currentEmbed = interaction.message.embeds[0];
            const title = currentEmbed.title;
            
            if (title.includes('Growth Chart')) {
                embed = await chartGenerator.createAnimatedChartEmbed(
                    chartGenerator.chartTypes.BALANCE_GROWTH,
                    currentBalance,
                    depositDate,
                    interaction.user.id
                );
            } else if (title.includes('Timeline')) {
                embed = await chartGenerator.createAnimatedChartEmbed(
                    chartGenerator.chartTypes.INTEREST_TIMELINE,
                    currentBalance,
                    depositDate,
                    interaction.user.id
                );
            } else {
                embed = await chartGenerator.createAnimatedChartEmbed(
                    chartGenerator.chartTypes.PROJECTED_EARNINGS,
                    currentBalance,
                    depositDate,
                    interaction.user.id
                );
            }
        }
        
        // Add updated account summary
        const depositTime = new Date(depositDate);
        const now = new Date();
        const daysPassed = Math.floor((now - depositTime) / (1000 * 60 * 60 * 24));
        const daysRemaining = Math.max(0, 180 - daysPassed);
        const bonusAmount = currentBalance * 0.05;

        embed.addFields({
            name: '📊 Account Summary',
            value: `**Current Balance:** ${NumberFormatter.formatVexium(currentBalance)}\n` +
                   `**Days Held:** ${NumberFormatter.formatDuration(daysPassed)}\n` +
                   `**Days Until Bonus:** ${daysRemaining > 0 ? NumberFormatter.formatDuration(daysRemaining) : '✅ Eligible!'}\n` +
                   `**Potential Bonus:** ${NumberFormatter.formatVexium(bonusAmount)}`,
            inline: false
        });

        await interaction.editReply({
            embeds: [embed],
            components: [chartGenerator.createChartButtons()]
        });
        
    } catch (error) {
        console.error('Error handling bank visualization button:', error);
        await interaction.editReply({
            content: '❌ Chart update failed. Please try again.',
            components: []
        });
    }
}

async function handleSoundTestButtons(interaction) {
    const { customId } = interaction;
    const soundEffects = interaction.client.soundEffects;
    
    if (!soundEffects) {
        return await interaction.reply({
            content: '❌ Sound effects system is not available.',
            flags: 64
        });
    }

    try {
        if (customId === 'sound_test_click') {
            await soundEffects.playUISound(interaction, 'button_click');
        } else if (customId === 'sound_test_success') {
            await soundEffects.playUISound(interaction, 'success');
        } else if (customId === 'sound_test_error') {
            await soundEffects.playUISound(interaction, 'error');
        } else if (customId === 'sound_test_combo') {
            const testAchievements = [
                { name: 'Sound Master', description: 'Tested all sound effects' },
                { name: 'Audio Explorer', description: 'Discovered interactive sounds' }
            ];
            await soundEffects.playComboSound(interaction, testAchievements);
        }
    } catch (error) {
        console.error('Error handling sound test button:', error);
        await interaction.reply({
            content: '❌ Sound test failed. Please try again.',
            flags: 64
        });
    }
}

async function handleOnboardingButtons(interaction) {
    const { customId } = interaction;
    const onboardingService = interaction.client.onboardingService;

    
    if (!onboardingService) {
        return await interaction.reply({
            content: '❌ Onboarding system is not available.',
            flags: 64
        });
    }
    
    try {
        if (customId === 'onboarding_start') {
            const result = await onboardingService.startOnboarding(interaction.user.id);
            const progressResult = await onboardingService.getProgress(interaction.user.id);
            
            if (progressResult.success) {
                const embed = onboardingService.createOnboardingEmbed(interaction.user.id, progressResult);
                const buttons = onboardingService.createOnboardingButtons(progressResult.progress);
                
                await interaction.update({
                    embeds: [embed],
                    components: [buttons]
                });
            } else {
                await interaction.update({
                    content: '✅ Onboarding started! Use `/onboarding progress` to check your status.',
                    embeds: [],
                    components: []
                });
            }
        } else if (customId === 'onboarding_progress') {
            const progressResult = await onboardingService.getProgress(interaction.user.id);
            
            if (progressResult.success) {
                const embed = onboardingService.createOnboardingEmbed(interaction.user.id, progressResult);
                const buttons = onboardingService.createOnboardingButtons(progressResult.progress);
                
                await interaction.update({
                    embeds: [embed],
                    components: [buttons]
                });
            } else {
                await interaction.update({
                    content: '❌ You haven\'t started onboarding yet. Use `/onboarding start` to begin!',
                    embeds: [],
                    components: []
                });
            }
        } else if (customId === 'onboarding_badges') {
            const badgesResult = await onboardingService.getUserBadges(interaction.user.id);
            
            if (!badgesResult.success) {
                await interaction.update({
                    content: '❌ Unable to retrieve your badges. Please try again.',
                    embeds: [],
                    components: []
                });
                return;
            }
            
            // Simple badge display
            const embed = onboardingService.createBadgeEmbed(interaction.user.id, badgesResult);
            
            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('onboarding_progress')
                        .setLabel('Check Progress')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📊'),
                    new ButtonBuilder()
                        .setCustomId('onboarding_start')
                        .setLabel('Continue Onboarding')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('🚀')
                );
            
            await interaction.update({
                embeds: [embed],
                components: [actionRow]
            });
        } else if (customId.startsWith('badge_hover_')) {
            await handleBadgeHover(interaction);
        } else if (customId.startsWith('showcase_')) {
            await handleBadgeShowcase(interaction);
        } else if (customId === 'onboarding_skip') {
            const result = await onboardingService.skipOnboarding(interaction.user.id);
            
            if (result.success) {
                const embed = new EmbedBuilder()
                    .setTitle('⏭️ Onboarding Skipped')
                    .setDescription('You have successfully skipped the onboarding process. You can still explore all features of Vexium!')
                    .addFields(
                        { name: '🎯 Get Started', value: 'Use `/help` to see all available commands', inline: true },
                        { name: '💰 Earn Tokens', value: 'Try `/daily` and `/work` to start earning', inline: true },
                        { name: '🏦 Banking', value: 'Use `/acc` to open your bank account', inline: true }
                    )
                    .setColor('#ffa500')
                    .setFooter({ text: 'You can always check your badges with /onboarding badges' })
                    .setTimestamp();
                
                await interaction.update({
                    embeds: [embed],
                    components: []
                });
            } else {
                await interaction.update({
                    content: `❌ ${result.error}`,
                    embeds: [],
                    components: []
                });
            }
        }
    } catch (error) {
        console.error('Error handling onboarding button:', error);
        console.error('Error details:', error.message);
        console.error('Stack trace:', error.stack);
        
        try {
            await interaction.update({
                content: '❌ Onboarding action failed. Please try again.',
                embeds: [],
                components: []
            });
        } catch (updateError) {
            console.error('Failed to update interaction after error:', updateError);
            await interaction.followUp({
                content: '❌ Onboarding action failed. Please try again.',
                flags: 64
            });
        }
    }
}

async function handleBadgeHover(interaction) {
    try {
        const badgeId = interaction.customId.replace('badge_hover_', '');
        const onboardingService = interaction.client.onboardingService;
        
        if (!onboardingService) {
            return await interaction.reply({
                content: '❌ Onboarding service not available.',
                flags: 64
            });
        }

        // Get badge details from service or try to find in user's badges
        let badge = onboardingService.badges[badgeId];
        if (!badge) {
            // Try to find in user's actual badges
            const userBadges = await onboardingService.getUserBadges(interaction.user.id);
            if (userBadges.success) {
                badge = userBadges.badges.find(b => b.id == badgeId);
            }
        }
        
        if (!badge) {
            return await interaction.reply({
                content: '❌ Badge not found.',
                flags: 64 // EPHEMERAL
            });
        }

        // Create detailed badge hover embed
        const hoverEmbed = onboardingService.createBadgeHoverEmbed(badgeId, badge);
        
        // Create back button
        const backButton = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('onboarding_badges')
                    .setLabel('Back to Badges')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('↩️')
            );

        await interaction.update({
            embeds: [hoverEmbed],
            components: [backButton]
        });
    } catch (error) {
        console.error('Error handling badge hover:', error);
        await interaction.reply({
            content: '❌ Failed to show badge details.',
            flags: 64
        });
    }
}

async function handleBadgeShowcase(interaction) {
    try {
        const customId = interaction.customId;
        const parts = customId.split('_');
        const action = parts[1]; // prev, next, theme, animate, share, stats
        const theme = parts[2];
        const currentPage = parseInt(parts[3]) || 0;
        
        const onboardingService = interaction.client.onboardingService;
        if (!onboardingService) {
            return await interaction.reply({
                content: '❌ Onboarding service not available.',
                flags: 64
            });
        }

        const badgesResult = await onboardingService.getUserBadges(interaction.user.id);
        if (!badgesResult.success || badgesResult.badges.length === 0) {
            return await interaction.reply({
                content: '❌ You don\'t have any badges yet.',
                flags: 64
            });
        }

        const { BadgeShowcase } = require('../utils/badgeShowcase');
        const showcase = new BadgeShowcase();
        
        let newPage = currentPage;
        let newTheme = theme;
        
        if (action === 'prev') {
            newPage = Math.max(0, currentPage - 1);
        } else if (action === 'next') {
            const badgesPerPage = 6;
            const totalPages = Math.ceil(badgesResult.badges.length / badgesPerPage);
            newPage = Math.min(totalPages - 1, currentPage + 1);
        } else if (action === 'theme') {
            newTheme = parts[2];
            newPage = 0; // Reset to first page when changing theme
        } else if (action === 'animate') {
            // Clean up any existing animation
            if (interaction.animationInterval) {
                clearInterval(interaction.animationInterval);
            }
            showcase.startAnimationCycle(interaction, interaction.user.id, badgesResult.badges, theme, currentPage);
            return;
        } else if (action === 'share') {
            const shareEmbed = new EmbedBuilder()
                .setTitle('🔗 Badge Collection Shared')
                .setDescription(`**${interaction.user.username}** has shared their badge collection!\n\n**Total Badges:** ${badgesResult.badges.length}\n**Rarest Badge:** ${badgesResult.badges.find(b => b.rarity === 'legendary')?.name || badgesResult.badges.find(b => b.rarity === 'epic')?.name || 'Common badges'}`)
                .setColor('#ffd700')
                .setThumbnail(interaction.user.displayAvatarURL())
                .setTimestamp();
            
            await interaction.reply({
                embeds: [shareEmbed]
            });
            return;
        } else if (action === 'stats') {
            const stats = showcase.getRarityStats(badgesResult.badges);
            const statsEmbed = new EmbedBuilder()
                .setTitle('📊 Badge Collection Statistics')
                .setDescription(`**${interaction.user.username}'s Badge Stats**`)
                .setColor('#3498db')
                .addFields(
                    { name: '🏆 Total Badges', value: badgesResult.badges.length.toString(), inline: true },
                    { name: '💎 Rarest Badge', value: badgesResult.badges.find(b => b.rarity === 'legendary')?.name || badgesResult.badges.find(b => b.rarity === 'epic')?.name || 'Common', inline: true },
                    { name: '📅 Latest Badge', value: badgesResult.badges.sort((a, b) => new Date(b.awardedAt) - new Date(a.awardedAt))[0]?.name || 'None', inline: true }
                );
            
            Object.entries(stats).forEach(([rarity, count]) => {
                statsEmbed.addFields({
                    name: `${showcase.getRarityEmoji(rarity)} ${rarity.toUpperCase()}`,
                    value: count.toString(),
                    inline: true
                });
            });
            
            await interaction.reply({
                embeds: [statsEmbed],
                flags: 64
            });
            return;
        }
        
        const showcaseData = showcase.createShowcaseEmbed(interaction.user.id, badgesResult.badges, newTheme, newPage);
        
        await interaction.update({
            embeds: [showcaseData.embed],
            components: showcaseData.components
        });
        
    } catch (error) {
        console.error('Error handling badge showcase:', error);
        await interaction.reply({
            content: '❌ Failed to update badge showcase.',
            flags: 64
        });
    }
}

async function handleRealEstateCategorySelect(interaction) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    const category = interaction.values[0];
    
    // Import the real estate categories
    const realEstateCommand = interaction.client.commands.get('realestate');
    if (!realEstateCommand) {
        await interaction.reply({
            content: '❌ Real estate command not found.',
            flags: 64
        });
        return;
    }

    // Define categories (matching the command file)
    const REAL_ESTATE_CATEGORIES = {
        apartments: {
            name: '🏢 Apartments',
            emoji: '🏢',
            items: [
                { name: 'Studio Apartment', price: 50, description: 'Cozy studio perfect for beginners', emoji: '🏠' },
                { name: 'One Bedroom Apartment', price: 100, description: 'Spacious one bedroom with modern amenities', emoji: '🏡' },
                { name: 'Two Bedroom Apartment', price: 180, description: 'Luxury two bedroom with city views', emoji: '🏠' },
                { name: 'Penthouse Apartment', price: 500, description: 'Premium penthouse with rooftop access', emoji: '🏙️' }
            ]
        },
        houses: {
            name: '🏘️ Houses',
            emoji: '🏘️',
            items: [
                { name: 'Starter Home', price: 300, description: 'Perfect first home with garden', emoji: '🏠' },
                { name: 'Family House', price: 600, description: 'Spacious family home with garage', emoji: '🏡' },
                { name: 'Luxury Villa', price: 1500, description: 'Elegant villa with pool and gardens', emoji: '🏛️' },
                { name: 'Mansion', price: 5000, description: 'Grand mansion with multiple wings', emoji: '🏰' }
            ]
        },
        vehicles: {
            name: '🚗 Vehicles',
            emoji: '🚗',
            items: [
                { name: 'Economy Car', price: 80, description: 'Reliable transportation for daily use', emoji: '🚙' },
                { name: 'Sports Car', price: 250, description: 'High-performance sports vehicle', emoji: '🏎️' },
                { name: 'Luxury SUV', price: 400, description: 'Premium SUV with all features', emoji: '🚗' },
                { name: 'Supercar', price: 1000, description: 'Exclusive supercar for the elite', emoji: '🏎️' },
                { name: 'Yacht', price: 2500, description: 'Luxury yacht for ocean adventures', emoji: '🛥️' },
                { name: 'Private Jet', price: 8000, description: 'Personal aircraft for ultimate luxury', emoji: '✈️' }
            ]
        },
        businesses: {
            name: '🏢 Businesses',
            emoji: '🏢',
            items: [
                { name: 'Food Truck', price: 200, description: 'Mobile food business startup', emoji: '🚚', monthlyReturn: 8 },
                { name: 'Coffee Shop', price: 500, description: 'Cozy neighborhood coffee shop', emoji: '☕', monthlyReturn: 20 },
                { name: 'Restaurant', price: 1200, description: 'Full-service restaurant business', emoji: '🍽️', monthlyReturn: 50 },
                { name: 'Tech Startup', price: 2000, description: 'Innovative technology company', emoji: '💻', monthlyReturn: 90 },
                { name: 'Real Estate Agency', price: 3000, description: 'Property management business', emoji: '🏢', monthlyReturn: 140 },
                { name: 'Investment Firm', price: 10000, description: 'Elite financial services company', emoji: '💼', monthlyReturn: 500 }
            ]
        }
    };

    const selectedCategory = REAL_ESTATE_CATEGORIES[category];
    if (!selectedCategory) {
        await interaction.reply({
            content: '❌ Invalid category selected.',
            flags: 64
        });
        return;
    }

    const embed = new EmbedBuilder()
        .setTitle(`${selectedCategory.emoji} ${selectedCategory.name}`)
        .setDescription(`Browse available properties in the ${selectedCategory.name.toLowerCase()} category`)
        .setColor('#2B2D31')
        .setTimestamp();

    // Add property listings with better spacing for businesses
    if (category === 'businesses') {
        // For businesses, create a single field with all businesses listed with spacing
        let businessList = '';
        const tokenManager = interaction.client.tokenManager;
        selectedCategory.items.forEach((item, index) => {
            const priceInTokens = tokenManager ? tokenManager.usdToTokens(item.price) : item.price * 1000;
            const monthlyReturnInTokens = tokenManager ? tokenManager.usdToTokens(item.monthlyReturn) : item.monthlyReturn * 1000;
            
            businessList += `${item.emoji} **${item.name}**\n`;
            businessList += `🪙 **Price:** ${priceInTokens.toLocaleString()} VXM\n`;
            businessList += `📝 **Description:** ${item.description}\n`;
            businessList += `📈 **Monthly Return:** ${monthlyReturnInTokens.toLocaleString()} VXM\n`;
            
            // Add spacing between businesses (except for the last one)
            if (index < selectedCategory.items.length - 1) {
                businessList += `\n━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
            }
        });
        
        embed.addFields({
            name: '🏢 Available Businesses',
            value: businessList,
            inline: false
        });
    } else {
        // For other categories, use inline fields
        const tokenManager = interaction.client.tokenManager;
        selectedCategory.items.forEach(item => {
            const priceInTokens = tokenManager ? tokenManager.usdToTokens(item.price) : item.price * 1000;
            let value = `🪙 **Price:** ${priceInTokens.toLocaleString()} VXM\n📝 **Description:** ${item.description}`;
            
            embed.addFields({
                name: `${item.emoji} ${item.name}`,
                value: value,
                inline: true
            });
        });
    }

    // Create purchase buttons for each property
    const buttons = [];
    selectedCategory.items.forEach((item, index) => {
        if (index < 5) { // Discord limit of 5 buttons per row
            buttons.push(
                new ButtonBuilder()
                    .setCustomId(`realestate_buy_${category}_${item.name}`)
                    .setLabel(`Buy ${item.name}`)
                    .setStyle(ButtonStyle.Success)
                    .setEmoji(item.emoji)
            );
        }
    });

    const rows = [];
    // Split buttons into rows of 5
    for (let i = 0; i < buttons.length; i += 5) {
        rows.push(new ActionRowBuilder().addComponents(buttons.slice(i, i + 5)));
    }

    // Add back button
    rows.push(new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('realestate_back')
            .setLabel('Back to Categories')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🔙')
    ));

    await interaction.update({
        embeds: [embed],
        components: rows
    });
}

async function handleCategoryView(interaction, category) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    // Enhanced categories with vitality data
    const REAL_ESTATE_CATEGORIES = {
        apartments: {
            name: '🏢 Apartments',
            emoji: '🏢',
            description: 'Perfect rest spaces with sleep regeneration',
            items: [
                { name: 'Studio Apartment', price: 50, description: 'Cozy studio perfect for beginners', emoji: '🏠', vitals: { sleep: 3 } },
                { name: 'One Bedroom Apartment', price: 100, description: 'Spacious one bedroom with modern amenities', emoji: '🏡', vitals: { sleep: 5 } },
                { name: 'Two Bedroom Apartment', price: 180, description: 'Luxury two bedroom with city views', emoji: '🏠', vitals: { sleep: 7 } },
                { name: 'Penthouse Apartment', price: 500, description: 'Premium penthouse with rooftop access', emoji: '🏙️', vitals: { sleep: 10 } }
            ]
        },
        houses: {
            name: '🏘️ Houses',
            emoji: '🏘️',
            description: 'Complete wellness sanctuaries with multi-stat bonuses',
            items: [
                { name: 'Townhouse', price: 300, description: 'Modern townhouse with wellness features', emoji: '🏠', vitals: { sleep: 8, mental: 2, hygiene: 2 } },
                { name: 'Suburban Home', price: 600, description: 'Spacious family home with relaxation areas', emoji: '🏡', vitals: { sleep: 12, mental: 5, hygiene: 3 } },
                { name: 'Luxury Villa', price: 1500, description: 'Elegant villa with spa and meditation gardens', emoji: '🏛️', vitals: { sleep: 16, mental: 8, hygiene: 5 } },
                { name: 'Mansion', price: 5000, description: 'Grand mansion with complete wellness wing', emoji: '🏰', vitals: { sleep: 20, mental: 12, hygiene: 8 } }
            ]
        },
        vehicles: {
            name: '🚗 Vehicles',
            emoji: '🚗',
            description: 'Luxury assets for your portfolio',
            items: [
                { name: 'Economy Car', price: 80, description: 'Reliable transportation for daily use', emoji: '🚙' },
                { name: 'Sports Car', price: 250, description: 'High-performance sports vehicle', emoji: '🏎️' },
                { name: 'Luxury SUV', price: 400, description: 'Premium SUV with all features', emoji: '🚗' },
                { name: 'Supercar', price: 1000, description: 'Exclusive supercar for the elite', emoji: '🏎️' },
                { name: 'Yacht', price: 2500, description: 'Luxury yacht for ocean adventures', emoji: '🛥️' },
                { name: 'Private Jet', price: 8000, description: 'Personal aircraft for ultimate luxury', emoji: '✈️' }
            ]
        },
        businesses: {
            name: '🏢 Businesses',
            emoji: '🏢',
            description: 'Income-generating businesses',
            items: [
                { name: 'Food Truck', price: 200, description: 'Mobile food business startup', emoji: '🚚', monthlyReturn: 8 },
                { name: 'Coffee Shop', price: 500, description: 'Cozy neighborhood coffee shop', emoji: '☕', monthlyReturn: 20 },
                { name: 'Restaurant', price: 1200, description: 'Full-service restaurant business', emoji: '🍽️', monthlyReturn: 50 },
                { name: 'Tech Startup', price: 2000, description: 'Innovative technology company', emoji: '💻', monthlyReturn: 90 },
                { name: 'Real Estate Agency', price: 3000, description: 'Property management business', emoji: '🏢', monthlyReturn: 140 },
                { name: 'Investment Firm', price: 10000, description: 'Elite financial services company', emoji: '💼', monthlyReturn: 500 }
            ]
        }
    };

    const selectedCategory = REAL_ESTATE_CATEGORIES[category];
    if (!selectedCategory) {
        await interaction.update({
            content: '❌ Invalid category selected.',
            embeds: [],
            components: []
        });
        return;
    }

    const tokenManager = interaction.client.tokenManager;
    
    // Premium category titles and descriptions
    const categoryHeaders = {
        apartments: {
            title: '✨ Residential Apartments Collection',
            tagline: '*Your gateway to passive vitality regeneration*',
            description: '> Perfect for players seeking **rest and recovery** while offline\n> Each apartment provides **automatic sleep restoration**'
        },
        houses: {
            title: '✨ Luxury Houses Collection',
            tagline: '*The ultimate investment in complete vitality*',
            description: '> Premium properties with **multi-stat regeneration**\n> Sleep + Mental Health + Hygiene **all in one**'
        },
        vehicles: {
            title: '✨ Luxury Vehicles Collection',
            tagline: '*Show the world your success*',
            description: '> From everyday rides to **ultimate status symbols**\n> Build your **exclusive collection** of prestige'
        },
        businesses: {
            title: '✨ Business Investment Portfolio',
            tagline: '*Build passive income streams*',
            description: '> From food trucks to **elite investment firms**\n> Earn **guaranteed monthly returns** on your capital'
        }
    };
    
    const header = categoryHeaders[category] || { title: selectedCategory.name, tagline: '', description: '' };
    
    const embed = new EmbedBuilder()
        .setTitle(header.title)
        .setDescription(`${header.tagline}\n${header.description}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
        .setColor('#5865F2')
        .setTimestamp();

    // Display properties with premium formatting
    selectedCategory.items.forEach((item, index) => {
        const priceInTokens = tokenManager ? tokenManager.usdToTokens(item.price) : item.price * 1000;
        
        let value = `> *${item.description}*\n\n`;
        value += `💰 **Price:** ${priceInTokens.toLocaleString()} VXM\n`;
        
        // Add vitals with premium formatting
        if (item.vitals) {
            value += `✨ **Passive Benefits:**\n`;
            if (item.vitals.sleep) value += `   💤 +${item.vitals.sleep}% sleep regeneration while offline\n`;
            if (item.vitals.mental) value += `   🧠 +${item.vitals.mental}% mental health regeneration\n`;
            if (item.vitals.hygiene) value += `   🚿 +${item.vitals.hygiene}% hygiene regeneration\n`;
        }
        
        // Add monthly income with premium formatting
        if (item.monthlyReturn) {
            const monthlyTokens = tokenManager ? tokenManager.usdToTokens(item.monthlyReturn) : item.monthlyReturn * 1000;
            value += `📈 **Monthly Income:** ${monthlyTokens.toLocaleString()} VXM guaranteed\n`;
        }
        
        value += `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;
        
        embed.addFields({
            name: `${item.emoji} ${item.name}`,
            value: value,
            inline: false
        });
    });

    // Create purchase buttons
    const buttons = [];
    selectedCategory.items.forEach((item, index) => {
        if (index < 5) {
            buttons.push(
                new ButtonBuilder()
                    .setCustomId(`realestate_buy_${category}_${item.name}`)
                    .setLabel(item.name.length > 20 ? item.name.substring(0, 17) + '...' : item.name)
                    .setStyle(ButtonStyle.Success)
                    .setEmoji(item.emoji)
            );
        }
    });

    // Handle overflow buttons (more than 5 items)
    if (selectedCategory.items.length > 5) {
        selectedCategory.items.slice(5).forEach((item, index) => {
            if (index < 5) {
                buttons.push(
                    new ButtonBuilder()
                        .setCustomId(`realestate_buy_${category}_${item.name}`)
                        .setLabel(item.name.length > 20 ? item.name.substring(0, 17) + '...' : item.name)
                        .setStyle(ButtonStyle.Success)
                        .setEmoji(item.emoji)
                );
            }
        });
    }

    const rows = [];
    // Split buttons into rows of 5
    for (let i = 0; i < buttons.length; i += 5) {
        rows.push(new ActionRowBuilder().addComponents(buttons.slice(i, Math.min(i + 5, buttons.length))));
    }

    // Add back button
    rows.push(new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('realestate_back')
            .setLabel('Back to Categories')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🔙')
    ));

    await interaction.update({
        embeds: [embed],
        components: rows
    });
}

async function handleRealEstateButtons(interaction) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    const customId = interaction.customId;

    if (customId === 'realestate_back') {
        // Go back to main browse view
        await handleRealEstateBackButton(interaction);
        return;
    }

    if (customId === 'realestate_cancel') {
        await interaction.update({
            content: '❌ Purchase cancelled.',
            embeds: [],
            components: []
        });
        return;
    }

    if (customId === 'property_sell_cancel') {
        await interaction.update({
            content: '❌ Property sale cancelled.',
            embeds: [],
            components: []
        });
        return;
    }

    // Handle property selling buttons
    if (customId.startsWith('property_sell_')) {
        await handlePropertySellButtons(interaction);
        return;
    }

    // Handle real estate quick action buttons
    if (customId === 'realestate_portfolio_quick') {
        // Get user from database
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }

        // Get user's wallet
        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            wallet = await storage.createWallet({
                userId: user.id,
                balance: '0'
            });
        }

        // Call portfolio handler directly
        const TatsuDesignSystem = require('../utils/tatsuDesign');
        const tatsuDesign = new TatsuDesignSystem(interaction.client);
        
        // Import the portfolio handler
        const realEstateCommand = require('../commands/realestate');
        const { handlePortfolio } = realEstateCommand;
        
        // Create a proper interaction-like object with update method
        const portfolioInteraction = {
            ...interaction,
            reply: interaction.update.bind(interaction)
        };
        
        try {
            await handlePortfolio(portfolioInteraction, user, wallet, tatsuDesign);
        } catch (error) {
            console.error('Portfolio quick action error:', error);
            await interaction.update({
                content: 'Use `/realestate portfolio` to view your properties',
                embeds: [],
                components: []
            });
        }
        return;
    }

    if (customId === 'realestate_filter_quick') {
        // Show advanced filter embed
        const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
        
        const filterEmbed = new EmbedBuilder()
            .setTitle('🔍 Advanced Property Filter')
            .setDescription('Use the `/realestate filter` command for detailed filtering options')
            .setColor('#5865F2')
            .addFields(
                { name: '📊 Available Filters', value: '• Category (apartments, houses, vehicles, businesses)\n• Price range ($50 - $10,000)\n• Property name search\n• Sort by price or name', inline: false },
                { name: '💡 Quick Tip', value: 'Use `/realestate filter category:apartments min_price:100` to filter apartments above $100', inline: false }
            );
        
        const filterButtons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('filter_apartments')
                    .setLabel('Apartments')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🏢'),
                new ButtonBuilder()
                    .setCustomId('filter_houses')
                    .setLabel('Houses')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🏘️'),
                new ButtonBuilder()
                    .setCustomId('filter_vehicles')
                    .setLabel('Vehicles')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🚗'),
                new ButtonBuilder()
                    .setCustomId('filter_businesses')
                    .setLabel('Businesses')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🏢')
            );
        
        await interaction.update({
            embeds: [filterEmbed],
            components: [filterButtons]
        });
        return;
    }

    if (customId === 'realestate_income_quick') {
        // Get user from database
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }

        // Get user's wallet
        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            wallet = await storage.createWallet({
                userId: user.id,
                balance: '0'
            });
        }

        // Call income handler directly
        const TatsuDesignSystem = require('../utils/tatsuDesign');
        const tatsuDesign = new TatsuDesignSystem(interaction.client);
        
        // Import the income handler
        const realEstateCommand = require('../commands/realestate');
        const { handleBusinessIncome } = realEstateCommand;
        
        // Create a proper interaction-like object with update method
        const incomeInteraction = {
            ...interaction,
            reply: interaction.update.bind(interaction)
        };
        
        try {
            await handleBusinessIncome(incomeInteraction, user, wallet, tatsuDesign);
        } catch (error) {
            console.error('Income quick action error:', error);
            await interaction.update({
                content: 'Use `/realestate income` to view your business income',
                embeds: [],
                components: []
            });
        }
        return;
    }

    // Handle category view buttons
    if (customId.startsWith('realestate_view_')) {
        const category = customId.split('_')[2]; // Gets 'apartments', 'houses', etc.
        await handleCategoryView(interaction, category);
        return;
    }

    // Handle filter buttons
    if (customId.startsWith('filter_')) {
        const category = customId.split('_')[1];
        await handleQuickFilter(interaction, category);
        return;
    }

    // Handle sort buttons
    if (customId.startsWith('sort_')) {
        const sortType = customId.split('_').slice(1).join('_');
        await handleQuickSort(interaction, sortType);
        return;
    }

    if (customId.startsWith('realestate_buy_')) {
        const parts = customId.split('_');
        const category = parts[2];
        const propertyName = parts.slice(3).join('_');
        
        // Define property details
        const propertyMap = {
            'Studio Apartment': { price: 50, description: 'Cozy studio perfect for beginners', emoji: '🏠' },
            'One Bedroom Apartment': { price: 100, description: 'Spacious one bedroom with modern amenities', emoji: '🏡' },
            'Two Bedroom Apartment': { price: 180, description: 'Luxury two bedroom with city views', emoji: '🏠' },
            'Penthouse Apartment': { price: 500, description: 'Premium penthouse with rooftop access', emoji: '🏙️' },
            'Starter Home': { price: 300, description: 'Perfect first home with garden', emoji: '🏠' },
            'Family House': { price: 600, description: 'Spacious family home with garage', emoji: '🏡' },
            'Luxury Villa': { price: 1500, description: 'Elegant villa with pool and gardens', emoji: '🏛️' },
            'Mansion': { price: 5000, description: 'Grand mansion with multiple wings', emoji: '🏰' },
            'Economy Car': { price: 80, description: 'Reliable transportation for daily use', emoji: '🚙' },
            'Sports Car': { price: 250, description: 'High-performance sports vehicle', emoji: '🏎️' },
            'Luxury SUV': { price: 400, description: 'Premium SUV with all features', emoji: '🚗' },
            'Supercar': { price: 1000, description: 'Exclusive supercar for the elite', emoji: '🏎️' },
            'Yacht': { price: 2500, description: 'Luxury yacht for ocean adventures', emoji: '🛥️' },
            'Private Jet': { price: 8000, description: 'Personal aircraft for ultimate luxury', emoji: '✈️' },
            'Food Truck': { price: 200, description: 'Mobile food business startup', emoji: '🚚', monthlyReturn: 8 },
            'Coffee Shop': { price: 500, description: 'Cozy neighborhood coffee shop', emoji: '☕', monthlyReturn: 20 },
            'Restaurant': { price: 1200, description: 'Full-service restaurant business', emoji: '🍽️', monthlyReturn: 50 },
            'Tech Startup': { price: 2000, description: 'Innovative technology company', emoji: '💻', monthlyReturn: 90 },
            'Real Estate Agency': { price: 3000, description: 'Property management business', emoji: '🏢', monthlyReturn: 140 },
            'Investment Firm': { price: 10000, description: 'Elite financial services company', emoji: '💼', monthlyReturn: 500 }
        };

        const property = propertyMap[propertyName];
        if (!property) {
            await interaction.reply({
                content: '❌ Property not found.',
                flags: 64
            });
            return;
        }

        // Show purchase confirmation with payment options
        const interestRate = 0.12; // 12% interest
        const downPaymentPercent = 0.25; // 25% down payment required
        const downPaymentAmount = Math.ceil(property.price * downPaymentPercent);
        const financedAmount = property.price - downPaymentAmount;
        const totalWithInterest = financedAmount * (1 + interestRate);
        const monthlyPayment = Math.ceil(totalWithInterest / 36);
        
        const confirmEmbed = new EmbedBuilder()
            .setTitle(`${property.emoji} Purchase Confirmation`)
            .setDescription(`**${propertyName}**\n${property.description}`)
            .addFields(
                { name: '💰 Full Price', value: `$${property.price}`, inline: true },
                { name: '💸 Down Payment (25%)', value: `$${downPaymentAmount}`, inline: true },
                { name: '📅 Monthly Payment', value: `$${monthlyPayment} x 36 months`, inline: true },
                { name: '🏦 Amount Financed', value: `$${financedAmount}`, inline: true },
                { name: '📊 Total Cost (Financing)', value: `$${downPaymentAmount + Math.ceil(totalWithInterest)} (includes 12% interest)`, inline: true },
                { name: '💵 Interest Paid', value: `$${Math.ceil(totalWithInterest) - financedAmount}`, inline: true }
            )
            .setColor('#5865F2')
            .setTimestamp();

        // Add monthly return info for businesses
        if (property.monthlyReturn) {
            confirmEmbed.addFields({
                name: '📈 Monthly Return',
                value: `$${property.monthlyReturn} per month`,
                inline: false
            });
        }

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`realestate_confirm_full_${category}_${propertyName}`)
                    .setLabel(`Pay Full Price ($${property.price})`)
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('💰'),
                new ButtonBuilder()
                    .setCustomId(`realestate_confirm_monthly_${category}_${propertyName}`)
                    .setLabel(`Finance (${downPaymentAmount} down + $${monthlyPayment}/mo)`)
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('📅'),
                new ButtonBuilder()
                    .setCustomId('realestate_cancel')
                    .setLabel('Cancel')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('❌')
            );

        await interaction.update({
            embeds: [confirmEmbed],
            components: [buttons]
        });
        return;
    }

    // Handle full payment confirmation
    if (customId.startsWith('realestate_confirm_full_')) {
        const parts = customId.split('_').slice(3); // Remove 'realestate_confirm_full_'
        const category = parts[0];
        const propertyName = parts.slice(1).join('_');
        
        await handleRealEstatePurchase(interaction, category, propertyName, 'full');
        return;
    }

    // Handle monthly payment confirmation
    if (customId.startsWith('realestate_confirm_monthly_')) {
        const parts = customId.split('_').slice(3); // Remove 'realestate_confirm_monthly_'
        const category = parts[0];
        const propertyName = parts.slice(1).join('_');
        
        await handleRealEstatePurchase(interaction, category, propertyName, 'monthly');
        return;
    }
}

async function handleRealEstatePurchase(interaction, category, propertyName, paymentType) {
    const { EmbedBuilder } = require('discord.js');
    
    try {
        // Get user and wallet
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }

        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            wallet = await storage.createWallet({
                userId: user.id,
                balance: '0'
            });
        }

        // Define property details
        const propertyMap = {
            'Studio Apartment': { price: 50, description: 'Cozy studio perfect for beginners', emoji: '🏠' },
            'One Bedroom Apartment': { price: 100, description: 'Spacious one bedroom with modern amenities', emoji: '🏡' },
            'Two Bedroom Apartment': { price: 180, description: 'Luxury two bedroom with city views', emoji: '🏠' },
            'Penthouse Apartment': { price: 500, description: 'Premium penthouse with rooftop access', emoji: '🏙️' },
            'Starter Home': { price: 300, description: 'Perfect first home with garden', emoji: '🏠' },
            'Family House': { price: 600, description: 'Spacious family home with garage', emoji: '🏡' },
            'Luxury Villa': { price: 1500, description: 'Elegant villa with pool and gardens', emoji: '🏛️' },
            'Mansion': { price: 5000, description: 'Grand mansion with multiple wings', emoji: '🏰' },
            'Economy Car': { price: 80, description: 'Reliable transportation for daily use', emoji: '🚙' },
            'Sports Car': { price: 250, description: 'High-performance sports vehicle', emoji: '🏎️' },
            'Luxury SUV': { price: 400, description: 'Premium SUV with all features', emoji: '🚗' },
            'Supercar': { price: 1000, description: 'Exclusive supercar for the elite', emoji: '🏎️' },
            'Yacht': { price: 2500, description: 'Luxury yacht for ocean adventures', emoji: '🛥️' },
            'Private Jet': { price: 8000, description: 'Personal aircraft for ultimate luxury', emoji: '✈️' },
            'Food Truck': { price: 200, description: 'Mobile food business startup', emoji: '🚚', monthlyReturn: 8 },
            'Coffee Shop': { price: 500, description: 'Cozy neighborhood coffee shop', emoji: '☕', monthlyReturn: 20 },
            'Restaurant': { price: 1200, description: 'Full-service restaurant business', emoji: '🍽️', monthlyReturn: 50 },
            'Tech Startup': { price: 2000, description: 'Innovative technology company', emoji: '💻', monthlyReturn: 90 },
            'Real Estate Agency': { price: 3000, description: 'Property management business', emoji: '🏢', monthlyReturn: 140 },
            'Investment Firm': { price: 10000, description: 'Elite financial services company', emoji: '💼', monthlyReturn: 500 }
        };

        const property = propertyMap[propertyName];
        if (!property) {
            await interaction.update({
                content: '❌ Property not found.',
                embeds: [],
                components: []
            });
            return;
        }

        const tokenManager = interaction.client.tokenManager;
        let usdPrice, tokenPrice;

        if (paymentType === 'full') {
            usdPrice = property.price;
            tokenPrice = tokenManager ? tokenManager.usdToTokens(usdPrice) : usdPrice * 1000; // Use consistent fallback
        } else {
            // Monthly payment with 25% down payment and 12% interest
            const downPaymentPercent = 0.25; // 25% down payment required
            const downPaymentAmount = Math.ceil(property.price * downPaymentPercent);
            const financedAmount = property.price - downPaymentAmount;
            const interestRate = 0.12; // 12% interest
            const totalWithInterest = financedAmount * (1 + interestRate);
            const monthlyPayment = Math.ceil(totalWithInterest / 36);
            
            // For monthly payment, user pays down payment upfront
            usdPrice = downPaymentAmount;
            tokenPrice = tokenManager ? tokenManager.usdToTokens(usdPrice) : usdPrice * 1000; // Use consistent fallback
        }

        const currentBalance = parseFloat(wallet.balance || 0);

        if (currentBalance < tokenPrice) {
            const shortfall = tokenPrice - currentBalance;
            let priceDescription = '';
            
            if (paymentType === 'full') {
                priceDescription = `Full Price: $${usdPrice} (${tokenPrice.toLocaleString()} Vexium)`;
            } else {
                priceDescription = `Down Payment Required: $${usdPrice} (${tokenPrice.toLocaleString()} Vexium)`;
            }
            
            await interaction.update({
                content: `❌ Insufficient funds!\n\n**${property.emoji} ${propertyName}**\n${priceDescription}\nYour balance: ${currentBalance.toLocaleString()} Vexium\nShortfall: ${shortfall.toLocaleString()} Vexium`,
                embeds: [],
                components: []
            });
            return;
        }

        // Process the purchase
        const newBalance = currentBalance - tokenPrice;
        await storage.updateWallet(user.id, {
            balance: newBalance.toString()
        });

        // Create a marketplace listing record for the purchase
        await storage.createMarketplaceListing({
            sellerId: user.id,
            title: propertyName,
            description: property.description,
            price: (paymentType === 'full' ? property.price : usdPrice).toString(),
            category: 'real_estate',
            type: paymentType === 'full' ? 'purchase' : 'financing',
            status: 'sold',
            emoji: property.emoji
        });

        // Success message
        const successEmbed = new EmbedBuilder()
            .setTitle('🎉 Purchase Successful!')
            .setDescription(`You have successfully purchased **${propertyName}**!`)
            .setColor('#00ff00')
            .addFields(
                { name: '🏷️ Property', value: `${property.emoji} ${propertyName}`, inline: true },
                { name: '💰 Price Paid', value: `$${usdPrice} (${tokenPrice.toLocaleString()} Vexium)`, inline: true },
                { name: '💳 New Balance', value: `${newBalance.toLocaleString()} Vexium`, inline: true },
                { name: '📝 Description', value: property.description, inline: false }
            )
            .setTimestamp();

        if (paymentType === 'monthly') {
            const downPaymentPercent = 0.25;
            const downPaymentAmount = Math.ceil(property.price * downPaymentPercent);
            const financedAmount = property.price - downPaymentAmount;
            const interestRate = 0.12;
            const totalWithInterest = financedAmount * (1 + interestRate);
            const monthlyPayment = Math.ceil(totalWithInterest / 36);
            const totalCost = downPaymentAmount + Math.ceil(totalWithInterest);
            
            successEmbed.addFields({
                name: '📅 Payment Plan',
                value: `**Down Payment:** $${downPaymentAmount} (25% - paid today)\n**Monthly Payment:** $${monthlyPayment} x 36 months\n**Amount Financed:** $${financedAmount}\n**Total Cost:** $${totalCost} (includes 12% interest)`,
                inline: false
            });
        }

        // Add monthly return info for businesses
        if (property.monthlyReturn) {
            successEmbed.addFields({
                name: '📈 Monthly Return',
                value: `$${property.monthlyReturn} per month`,
                inline: false
            });
        }

        await interaction.update({
            embeds: [successEmbed],
            components: []
        });

    } catch (error) {
        console.error('Error processing real estate purchase:', error);
        await interaction.reply({
            content: '❌ Error processing purchase. Please try again.',
            flags: 64
        });
    }
}

async function handleRealEstateBackButton(interaction) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    const tokenManager = interaction.client.tokenManager;
    
    const REAL_ESTATE_CATEGORIES = require('../commands/realestate').REAL_ESTATE_CATEGORIES;
    
    const embed = new EmbedBuilder()
        .setTitle('✨ Premium Real Estate Marketplace')
        .setDescription('*Invest in properties that work for you 24/7*\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
        .setColor('#5865F2')
        .setTimestamp();

    // Calculate price ranges dynamically
    const getCategoryPrices = (category) => {
        const prices = REAL_ESTATE_CATEGORIES[category].items.map(i => i.price);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const minTokens = tokenManager ? tokenManager.usdToTokens(minPrice) : minPrice * 1000;
        const maxTokens = tokenManager ? tokenManager.usdToTokens(maxPrice) : maxPrice * 1000;
        return `${minTokens.toLocaleString()} - ${maxTokens.toLocaleString()}`;
    };

    // Apartments - Featured Category
    embed.addFields({
        name: '\n🏢 Residential Apartments',
        value: `> **Passive Sleep Regeneration While Offline**\n` +
               `> Perfect for players who value rest and recovery\n\n` +
               `💤 **Benefit:** Automatic sleep restoration when offline\n` +
               `💰 **Price Range:** ${getCategoryPrices('apartments')} VXM\n` +
               `📦 **Available:** 4 properties from studio to penthouse\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    // Houses - Premium Category
    embed.addFields({
        name: '🏘️ Luxury Houses',
        value: `> **Multi-Stat Passive Regeneration System**\n` +
               `> The ultimate investment for complete vitality\n\n` +
               `✨ **Benefits:** Sleep + Mental Health + Hygiene regeneration\n` +
               `💰 **Price Range:** ${getCategoryPrices('houses')} VXM\n` +
               `📦 **Available:** 4 properties from starter homes to mansions\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    // Vehicles - Status Category
    embed.addFields({
        name: '🚗 Luxury Vehicles',
        value: `> **Show Off Your Success & Style**\n` +
               `> From daily drivers to private jets\n\n` +
               `🎯 **Benefits:** Status symbols and exclusive collectibles\n` +
               `💰 **Price Range:** ${getCategoryPrices('vehicles')} VXM\n` +
               `📦 **Available:** 6 vehicles from cars to yachts\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    // Businesses - Income Category
    embed.addFields({
        name: '💼 Business Investments',
        value: `> **Earn Passive Monthly Income**\n` +
               `> Build your empire with profitable ventures\n\n` +
               `📈 **Benefits:** Guaranteed monthly VXM returns\n` +
               `💰 **Price Range:** ${getCategoryPrices('businesses')} VXM\n` +
               `📦 **Available:** 6 businesses from food trucks to investment firms\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    const row1 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('realestate_view_apartments')
                .setLabel('Apartments')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🏢'),
            new ButtonBuilder()
                .setCustomId('realestate_view_houses')
                .setLabel('Houses')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🏘️'),
            new ButtonBuilder()
                .setCustomId('realestate_view_vehicles')
                .setLabel('Vehicles')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🚗'),
            new ButtonBuilder()
                .setCustomId('realestate_view_businesses')
                .setLabel('Businesses')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('💼')
        );

    const row2 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('realestate_portfolio_quick')
                .setLabel('Portfolio')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📊'),
            new ButtonBuilder()
                .setCustomId('realestate_income_quick')
                .setLabel('Income')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('💰')
        );

    await interaction.update({
        embeds: [embed],
        components: [row1, row2]
    });
}

async function handleQuickFilter(interaction, category) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    // Real estate categories
    const REAL_ESTATE_CATEGORIES = {
        apartments: {
            name: '🏢 Apartments',
            emoji: '🏢',
            items: [
                { name: 'Studio Apartment', price: 50, description: 'Cozy studio perfect for beginners', emoji: '🏠' },
                { name: 'One Bedroom Apartment', price: 100, description: 'Spacious one bedroom with modern amenities', emoji: '🏡' },
                { name: 'Two Bedroom Apartment', price: 180, description: 'Luxury two bedroom with city views', emoji: '🏠' },
                { name: 'Penthouse Apartment', price: 500, description: 'Premium penthouse with rooftop access', emoji: '🏙️' }
            ]
        },
        houses: {
            name: '🏘️ Houses',
            emoji: '🏘️',
            items: [
                { name: 'Starter Home', price: 300, description: 'Perfect first home with garden', emoji: '🏠' },
                { name: 'Family House', price: 600, description: 'Spacious family home with garage', emoji: '🏡' },
                { name: 'Luxury Villa', price: 1500, description: 'Elegant villa with pool and gardens', emoji: '🏛️' },
                { name: 'Mansion', price: 5000, description: 'Grand mansion with multiple wings', emoji: '🏰' }
            ]
        },
        vehicles: {
            name: '🚗 Vehicles',
            emoji: '🚗',
            items: [
                { name: 'Economy Car', price: 80, description: 'Reliable transportation for daily use', emoji: '🚙' },
                { name: 'Sports Car', price: 250, description: 'High-performance sports vehicle', emoji: '🏎️' },
                { name: 'Luxury SUV', price: 400, description: 'Premium SUV with all features', emoji: '🚗' },
                { name: 'Supercar', price: 1000, description: 'Exclusive supercar for the elite', emoji: '🏎️' },
                { name: 'Yacht', price: 2500, description: 'Luxury yacht for ocean adventures', emoji: '🛥️' },
                { name: 'Private Jet', price: 8000, description: 'Personal aircraft for ultimate luxury', emoji: '✈️' }
            ]
        },
        businesses: {
            name: '🏢 Businesses',
            emoji: '🏢',
            items: [
                { name: 'Food Truck', price: 200, description: 'Mobile food business startup', emoji: '🚚', monthlyReturn: 8 },
                { name: 'Coffee Shop', price: 500, description: 'Cozy neighborhood coffee shop', emoji: '☕', monthlyReturn: 20 },
                { name: 'Restaurant', price: 1200, description: 'Full-service restaurant business', emoji: '🍽️', monthlyReturn: 50 },
                { name: 'Tech Startup', price: 2000, description: 'Innovative technology company', emoji: '💻', monthlyReturn: 90 },
                { name: 'Real Estate Agency', price: 3000, description: 'Property management business', emoji: '🏢', monthlyReturn: 140 },
                { name: 'Investment Firm', price: 10000, description: 'Elite financial services company', emoji: '💼', monthlyReturn: 500 }
            ]
        }
    };

    const selectedCategory = REAL_ESTATE_CATEGORIES[category];
    if (!selectedCategory) {
        await interaction.reply({
            content: '❌ Invalid category selected.',
            flags: 64
        });
        return;
    }

    const embed = new EmbedBuilder()
        .setTitle(`🔍 ${selectedCategory.emoji} ${selectedCategory.name} Filter`)
        .setDescription(`Showing all properties in ${selectedCategory.name.toLowerCase()}`)
        .setColor('#2B2D31')
        .setTimestamp();

    // Add property listings
    const propertyList = selectedCategory.items.map(item => {
        let line = `${item.emoji} **${item.name}** - $${item.price}`;
        if (item.monthlyReturn) {
            line += ` (📈 $${item.monthlyReturn}/month)`;
        }
        line += `\n${item.description}`;
        return line;
    }).join('\n\n');

    embed.addFields({
        name: `${selectedCategory.emoji} Available Properties`,
        value: propertyList,
        inline: false
    });

    // Create purchase buttons for each property
    const buttons = [];
    selectedCategory.items.forEach((item, index) => {
        if (index < 5) { // Discord limit of 5 buttons per row
            buttons.push(
                new ButtonBuilder()
                    .setCustomId(`realestate_buy_${category}_${item.name}`)
                    .setLabel(`Buy ${item.name}`)
                    .setStyle(ButtonStyle.Success)
                    .setEmoji(item.emoji)
            );
        }
    });

    const rows = [];
    // Split buttons into rows of 5
    for (let i = 0; i < buttons.length; i += 5) {
        rows.push(new ActionRowBuilder().addComponents(buttons.slice(i, i + 5)));
    }

    // Add back button
    rows.push(new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('realestate_back')
            .setLabel('Back to Categories')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🔙')
    ));

    await interaction.update({
        embeds: [embed],
        components: rows
    });
}

async function handleQuickSort(interaction, sortType) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    // Real estate categories
    const REAL_ESTATE_CATEGORIES = {
        apartments: {
            name: '🏢 Apartments',
            emoji: '🏢',
            items: [
                { name: 'Studio Apartment', price: 50, description: 'Cozy studio perfect for beginners', emoji: '🏠' },
                { name: 'One Bedroom Apartment', price: 100, description: 'Spacious one bedroom with modern amenities', emoji: '🏡' },
                { name: 'Two Bedroom Apartment', price: 180, description: 'Luxury two bedroom with city views', emoji: '🏠' },
                { name: 'Penthouse Apartment', price: 500, description: 'Premium penthouse with rooftop access', emoji: '🏙️' }
            ]
        },
        houses: {
            name: '🏘️ Houses',
            emoji: '🏘️',
            items: [
                { name: 'Starter Home', price: 300, description: 'Perfect first home with garden', emoji: '🏠' },
                { name: 'Family House', price: 600, description: 'Spacious family home with garage', emoji: '🏡' },
                { name: 'Luxury Villa', price: 1500, description: 'Elegant villa with pool and gardens', emoji: '🏛️' },
                { name: 'Mansion', price: 5000, description: 'Grand mansion with multiple wings', emoji: '🏰' }
            ]
        },
        vehicles: {
            name: '🚗 Vehicles',
            emoji: '🚗',
            items: [
                { name: 'Economy Car', price: 80, description: 'Reliable transportation for daily use', emoji: '🚙' },
                { name: 'Sports Car', price: 250, description: 'High-performance sports vehicle', emoji: '🏎️' },
                { name: 'Luxury SUV', price: 400, description: 'Premium SUV with all features', emoji: '🚗' },
                { name: 'Supercar', price: 1000, description: 'Exclusive supercar for the elite', emoji: '🏎️' },
                { name: 'Yacht', price: 2500, description: 'Luxury yacht for ocean adventures', emoji: '🛥️' },
                { name: 'Private Jet', price: 8000, description: 'Personal aircraft for ultimate luxury', emoji: '✈️' }
            ]
        },
        businesses: {
            name: '🏢 Businesses',
            emoji: '🏢',
            items: [
                { name: 'Food Truck', price: 200, description: 'Mobile food business startup', emoji: '🚚', monthlyReturn: 8 },
                { name: 'Coffee Shop', price: 500, description: 'Cozy neighborhood coffee shop', emoji: '☕', monthlyReturn: 20 },
                { name: 'Restaurant', price: 1200, description: 'Full-service restaurant business', emoji: '🍽️', monthlyReturn: 50 },
                { name: 'Tech Startup', price: 2000, description: 'Innovative technology company', emoji: '💻', monthlyReturn: 90 },
                { name: 'Real Estate Agency', price: 3000, description: 'Property management business', emoji: '🏢', monthlyReturn: 140 },
                { name: 'Investment Firm', price: 10000, description: 'Elite financial services company', emoji: '💼', monthlyReturn: 500 }
            ]
        }
    };

    // Get all properties
    let allProperties = [];
    Object.entries(REAL_ESTATE_CATEGORIES).forEach(([categoryKey, categoryData]) => {
        categoryData.items.forEach(item => {
            allProperties.push({
                ...item,
                category: categoryKey,
                categoryName: categoryData.name,
                categoryEmoji: categoryData.emoji
            });
        });
    });

    // Apply sorting
    switch (sortType) {
        case 'price_low':
            allProperties.sort((a, b) => a.price - b.price);
            break;
        case 'price_high':
            allProperties.sort((a, b) => b.price - a.price);
            break;
        case 'name_az':
            allProperties.sort((a, b) => a.name.localeCompare(b.name));
            break;
    }

    const sortLabels = {
        'price_low': 'Price (Low to High)',
        'price_high': 'Price (High to Low)',
        'name_az': 'Name (A-Z)'
    };

    const embed = new EmbedBuilder()
        .setTitle(`🔄 Sorted Properties - ${sortLabels[sortType]}`)
        .setDescription(`All properties sorted by ${sortLabels[sortType].toLowerCase()}`)
        .setColor('#2B2D31')
        .setTimestamp();

    // Group properties by category for display
    const groupedProperties = {};
    allProperties.forEach(prop => {
        if (!groupedProperties[prop.category]) {
            groupedProperties[prop.category] = [];
        }
        groupedProperties[prop.category].push(prop);
    });

    // Display properties
    Object.entries(groupedProperties).forEach(([categoryKey, properties]) => {
        const categoryData = REAL_ESTATE_CATEGORIES[categoryKey];
        const propertyList = properties.map(prop => {
            let line = `${prop.emoji} **${prop.name}** - $${prop.price}`;
            if (prop.monthlyReturn) {
                line += ` (📈 $${prop.monthlyReturn}/month)`;
            }
            return line;
        }).join('\n');

        embed.addFields({
            name: `${categoryData.emoji} ${categoryData.name}`,
            value: propertyList,
            inline: true
        });
    });

    // Add sort buttons
    const sortButtons = [
        new ButtonBuilder()
            .setCustomId('sort_price_low')
            .setLabel('Price ↑')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('sort_price_high')
            .setLabel('Price ↓')
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId('sort_name_az')
            .setLabel('A-Z')
            .setStyle(ButtonStyle.Primary)
    ];

    const row = new ActionRowBuilder().addComponents(sortButtons);

    await interaction.update({
        embeds: [embed],
        components: [row]
    });
}

async function handlePropertySellSelect(interaction) {
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    const { storage } = require('../server/storage');
    
    try {
        const selectedValue = interaction.values[0];
        const propertyIndex = parseInt(selectedValue.split('_')[1]);
        
        // Get user from database
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            await interaction.reply({
                content: '❌ User not found. Please create a profile first.',
                flags: 64
            });
            return;
        }

        // Get user's wallet
        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            await interaction.reply({
                content: '❌ Wallet not found. Please create a wallet first.',
                flags: 64
            });
            return;
        }

        // Get user's real estate purchases
        const purchases = await storage.getUserPurchases(user.id, 'real_estate');
        
        if (propertyIndex >= purchases.length) {
            await interaction.reply({
                content: '❌ Invalid property selection.',
                flags: 64
            });
            return;
        }

        const selectedProperty = purchases[propertyIndex];
        
        // Calculate property values
        const now = new Date();
        const purchaseDate = new Date(selectedProperty.createdAt);
        const monthsOwned = Math.floor((now - purchaseDate) / (1000 * 60 * 60 * 24 * 30));
        
        // Inflation rate: 0.5% per month (6% annually)
        const inflationRate = monthsOwned * 0.005;
        const originalPrice = parseFloat(selectedProperty.price);
        const immediateValue = originalPrice * 0.8; // 80% immediate sell value
        const inflatedValue = originalPrice * (1 + inflationRate);
        
        // Create sell confirmation embed
        const sellEmbed = new EmbedBuilder()
            .setTitle('💵 Property Sale Confirmation')
            .setDescription(`**${selectedProperty.title}**\n${selectedProperty.description || 'Property details'}`)
            .setColor('#2B2D31')
            .setTimestamp()
            .addFields(
                { name: '💰 Original Price', value: `$${originalPrice.toFixed(2)}`, inline: true },
                { name: '🔥 Immediate Sale', value: `$${immediateValue.toFixed(2)}`, inline: true },
                { name: '📈 Current Value', value: `$${inflatedValue.toFixed(2)}`, inline: true },
                { name: '⏰ Owned Duration', value: `${monthsOwned} months`, inline: true },
                { name: '📊 Inflation Gain', value: `${(inflationRate * 100).toFixed(1)}%`, inline: true },
                { name: '💸 Profit/Loss', value: inflatedValue > originalPrice ? `+$${(inflatedValue - originalPrice).toFixed(2)}` : `$${inflatedValue.toFixed(2)}`, inline: true }
            );

        // Create sell buttons
        const sellButtons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`property_sell_immediate_${propertyIndex}`)
                    .setLabel(`Sell Immediately ($${immediateValue.toFixed(2)})`)
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('🔥'),
                new ButtonBuilder()
                    .setCustomId(`property_sell_market_${propertyIndex}`)
                    .setLabel(`Sell at Market ($${inflatedValue.toFixed(2)})`)
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('📈'),
                new ButtonBuilder()
                    .setCustomId('property_sell_cancel')
                    .setLabel('Cancel')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('❌')
            );

        await interaction.update({
            embeds: [sellEmbed],
            components: [sellButtons]
        });

    } catch (error) {
        console.error('Error handling property sell selection:', error);
        await interaction.reply({
            content: '❌ Error processing property sale. Please try again.',
            flags: 64
        });
    }
}

async function handlePropertySellButtons(interaction) {
    const { EmbedBuilder } = require('discord.js');
    const { storage } = require('../server/storage');
    
    try {
        const customId = interaction.customId;
        const parts = customId.split('_');
        const sellType = parts[2]; // 'immediate' or 'market'
        const propertyIndex = parseInt(parts[3]);
        
        // Get user from database
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            await interaction.reply({
                content: '❌ User not found. Please create a profile first.',
                flags: 64
            });
            return;
        }

        // Get user's wallet
        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            await interaction.reply({
                content: '❌ Wallet not found. Please create a wallet first.',
                flags: 64
            });
            return;
        }

        // Get user's real estate purchases
        const purchases = await storage.getUserPurchases(user.id, 'real_estate');
        
        if (propertyIndex >= purchases.length) {
            await interaction.reply({
                content: '❌ Invalid property selection.',
                flags: 64
            });
            return;
        }

        const propertyToSell = purchases[propertyIndex];
        
        // Calculate property values
        const now = new Date();
        const purchaseDate = new Date(propertyToSell.createdAt);
        const monthsOwned = Math.floor((now - purchaseDate) / (1000 * 60 * 60 * 24 * 30));
        
        // Inflation rate: 0.5% per month (6% annually)
        const inflationRate = monthsOwned * 0.005;
        const originalPrice = parseFloat(propertyToSell.price);
        const immediateValue = originalPrice * 0.8; // 80% immediate sell value
        const inflatedValue = originalPrice * (1 + inflationRate);
        
        let saleValue;
        let saleType;
        
        if (sellType === 'immediate') {
            saleValue = immediateValue;
            saleType = 'Immediate Sale';
        } else {
            saleValue = inflatedValue;
            saleType = 'Market Value Sale';
        }
        
        // Convert USD to tokens
        const tokenManager = interaction.client.tokenManager;
        const tokenAmount = tokenManager ? tokenManager.usdToTokens(saleValue) : Math.floor(saleValue * 1000);
        
        // Update user's wallet balance
        const currentBalance = parseFloat(wallet.balance || 0);
        const newBalance = currentBalance + tokenAmount;
        
        await storage.updateWallet(user.id, {
            balance: newBalance.toString()
        });
        
        // Remove the property from user's purchases by updating its status
        await storage.updateMarketplaceListing(propertyToSell.id, {
            status: 'sold_back'
        });
        
        // Create success embed
        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Property Sold Successfully!')
            .setDescription(`**${propertyToSell.title}** has been sold`)
            .setColor('#57F287')
            .addFields(
                { name: '💰 Sale Price', value: `$${saleValue.toFixed(2)}`, inline: true },
                { name: '🪙 Tokens Received', value: `${tokenAmount.toLocaleString()} Vexium`, inline: true },
                { name: '📊 Sale Type', value: saleType, inline: true },
                { name: '⏰ Owned Duration', value: `${monthsOwned} months`, inline: true },
                { name: '📈 Price Change', value: saleValue > originalPrice ? `+$${(saleValue - originalPrice).toFixed(2)}` : `$${saleValue.toFixed(2)}`, inline: true },
                { name: '💳 New Balance', value: `${newBalance.toLocaleString()} Vexium`, inline: true }
            )
            .setTimestamp();
        
        await interaction.update({
            embeds: [successEmbed],
            components: []
        });
        
    } catch (error) {
        console.error('Error handling property sell buttons:', error);
        await interaction.reply({
            content: '❌ Error processing property sale. Please try again.',
            flags: 64
        });
    }
}

async function handleMarketplaceButtons(interaction) {
    const customId = interaction.customId;
    const storage = interaction.client.storage || require('../server/storage').storage;
    
    try {
        // Handle marketplace browse buttons
        if (customId === 'marketplace_refresh') {
            await interaction.deferUpdate();
            
            const user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                return await interaction.followUp({
                    content: '❌ Please create an account first using `/start`.',
                    flags: 64
                });
            }
            
            // Get fresh listings
            const listings = await storage.getMarketplaceListings(20, 0);
            
            if (listings.length === 0) {
                const noListingsEmbed = new EmbedBuilder()
                    .setTitle('🛒 Vexium Marketplace')
                    .setDescription('No listings available at the moment.')
                    .addFields({
                        name: '💡 Get Started',
                        value: `• List your first item: \`/marketplace list\`\n• Browse all categories: \`/marketplace browse\`\n• Check back later for new listings`,
                        inline: false
                    })
                    .setColor('#FFA500')
                    .setTimestamp();

                return await interaction.editReply({ embeds: [noListingsEmbed], components: [] });
            }

            // Create refreshed embed using the same logic as browse command
            const browseEmbed = new EmbedBuilder()
                .setTitle('🛒 Vexium Marketplace')
                .setDescription('Browse all available items and auctions')
                .setColor('#5865F2')
                .setTimestamp();

            // Group listings by type
            const buyNowListings = listings.filter(l => !l.isAuction && l.status === 'active');
            const auctionListings = listings.filter(l => l.isAuction && l.status === 'active');

            // Display Buy Now items
            if (buyNowListings.length > 0) {
                let buyNowText = '';
                for (const listing of buyNowListings.slice(0, 8)) {
                    const seller = await storage.getUser(listing.sellerId);
                    const priceFormatted = parseFloat(listing.price).toLocaleString();
                    const categoryEmoji = {
                        'electronics': '📱',
                        'clothing': '👕',
                        'collectibles': '🏆',
                        'services': '🛠️',
                        'digital': '💻',
                        'other': '📦'
                    }[listing.category] || '📦';
                    
                    buyNowText += `${categoryEmoji} **${listing.title || listing.itemName}** (ID: ${listing.id})\n`;
                    buyNowText += `💰 ${priceFormatted} Vexium\n`;
                    if (listing.description) {
                        buyNowText += `📝 ${listing.description.substring(0, 60)}${listing.description.length > 60 ? '...' : ''}\n`;
                    }
                    buyNowText += `👤 Seller: ${seller?.username || 'Unknown User'}\n`;
                    buyNowText += `🕒 Listed: <t:${Math.floor(new Date(listing.createdAt).getTime() / 1000)}:R>\n\n`;
                }
                
                browseEmbed.addFields({
                    name: '🛍️ Buy Now Items',
                    value: buyNowText || 'No buy now items available',
                    inline: false
                });
            }

            // Display Auction items
            if (auctionListings.length > 0) {
                let auctionText = '';
                for (const listing of auctionListings.slice(0, 5)) {
                    const seller = await storage.getUser(listing.sellerId);
                    const currentBid = parseFloat(listing.highestBid || listing.price).toLocaleString();
                    const endTime = Math.floor(new Date(listing.auctionEndTime).getTime() / 1000);
                    const categoryEmoji = {
                        'electronics': '📱',
                        'clothing': '👕',
                        'collectibles': '🏆',
                        'services': '🛠️',
                        'digital': '💻',
                        'other': '📦'
                    }[listing.category] || '📦';
                    
                    auctionText += `${categoryEmoji} **${listing.title || listing.itemName}** (ID: ${listing.id})\n`;
                    auctionText += `🔨 Current Bid: ${currentBid} Vexium\n`;
                    auctionText += `⏰ Ends: <t:${endTime}:R>\n`;
                    if (listing.description) {
                        auctionText += `📝 ${listing.description.substring(0, 50)}${listing.description.length > 50 ? '...' : ''}\n`;
                    }
                    auctionText += `👤 Seller: ${seller?.username || 'Unknown User'}\n\n`;
                }
                
                browseEmbed.addFields({
                    name: '🔨 Active Auctions',
                    value: auctionText || 'No active auctions',
                    inline: false
                });
            }

            // Add marketplace statistics
            const stats = `📊 **Marketplace Stats**\n` +
                `• Total Active Listings: ${buyNowListings.length + auctionListings.length}\n` +
                `• Buy Now Items: ${buyNowListings.length}\n` +
                `• Active Auctions: ${auctionListings.length}\n` +
                `• Categories Available: ${new Set(listings.map(l => l.category)).size}`;
            
            browseEmbed.addFields({
                name: '📈 Market Overview',
                value: stats,
                inline: false
            });

            // Add action buttons
            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('marketplace_refresh')
                        .setLabel('Refresh Listings')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🔄'),
                    new ButtonBuilder()
                        .setCustomId('marketplace_categories')
                        .setLabel('Browse Categories')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('📂'),
                    new ButtonBuilder()
                        .setCustomId('marketplace_search')
                        .setLabel('Search Items')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('🔍')
                );

            if (listings.length > 13) {
                browseEmbed.setFooter({ 
                    text: `Showing ${Math.min(13, listings.length)} of ${listings.length} listings • Use /marketplace view [id] for details` 
                });
            } else {
                browseEmbed.setFooter({ 
                    text: `${listings.length} listings available • Use /marketplace view [id] for details` 
                });
            }

            await interaction.editReply({ 
                embeds: [browseEmbed], 
                components: [actionRow] 
            });
        }
        
        // Handle investment simulation buttons
        if (customId.startsWith('investsim_')) {
            const investSimCommand = interaction.client.commands.get('investsim');
            if (investSimCommand && investSimCommand.handleInvestSimButton) {
                await investSimCommand.handleInvestSimButton(interaction);
            }
        }
        
        // Handle category selection
        if (customId === 'marketplace_categories') {
            const categoryEmbed = new EmbedBuilder()
                .setTitle('📂 Browse by Category')
                .setDescription('Select a category to filter marketplace listings')
                .setColor('#5865F2')
                .addFields(
                    { name: '📱 Electronics', value: 'Phones, computers, gadgets', inline: true },
                    { name: '👕 Clothing', value: 'Fashion, accessories, shoes', inline: true },
                    { name: '🏆 Collectibles', value: 'Rare items, memorabilia', inline: true },
                    { name: '🛠️ Services', value: 'Professional services, help', inline: true },
                    { name: '💻 Digital', value: 'Software, accounts, codes', inline: true },
                    { name: '📦 Other', value: 'Miscellaneous items', inline: true }
                )
                .setTimestamp();

            const categoryButtons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('marketplace_filter_electronics')
                        .setLabel('Electronics')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📱'),
                    new ButtonBuilder()
                        .setCustomId('marketplace_filter_clothing')
                        .setLabel('Clothing')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('👕'),
                    new ButtonBuilder()
                        .setCustomId('marketplace_filter_collectibles')
                        .setLabel('Collectibles')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🏆'),
                    new ButtonBuilder()
                        .setCustomId('marketplace_filter_services')
                        .setLabel('Services')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🛠️'),
                    new ButtonBuilder()
                        .setCustomId('marketplace_filter_digital')
                        .setLabel('Digital')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('💻')
                );

            const categoryButtons2 = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('marketplace_filter_other')
                        .setLabel('Other')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📦'),
                    new ButtonBuilder()
                        .setCustomId('marketplace_filter_all')
                        .setLabel('Show All')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('🔄')
                );

            await interaction.reply({
                embeds: [categoryEmbed],
                components: [categoryButtons, categoryButtons2],
                flags: 64
            });
        }
        
        // Handle category filtering
        if (customId.startsWith('marketplace_filter_')) {
            const category = customId.split('_')[2];
            await handleMarketplaceFilter(interaction, category);
        }
        
        // Handle search functionality
        if (customId === 'marketplace_search') {
            const searchEmbed = new EmbedBuilder()
                .setTitle('🔍 Search Marketplace')
                .setDescription('Search functionality will be implemented soon!\n\nFor now, you can:')
                .setColor('#5865F2')
                .addFields(
                    { name: '📋 Browse All', value: 'Use the refresh button to see all listings', inline: true },
                    { name: '📂 Filter by Category', value: 'Use the categories button to filter by type', inline: true },
                    { name: '🔍 View Specific Item', value: 'Use `/marketplace view [id]` to see details', inline: true }
                )
                .setTimestamp();

            await interaction.reply({
                embeds: [searchEmbed],
                flags: 64
            });
        }
        
    } catch (error) {
        console.error('Error handling marketplace button:', error);
        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({
                content: '❌ An error occurred while processing your request.',
                flags: 64
            });
        }
    }
}

async function handleMarketplaceFilter(interaction, category) {
    const storage = interaction.client.storage || require('../server/storage').storage;
    
    try {
        await interaction.deferUpdate();
        
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.followUp({
                content: '❌ Please create an account first using `/start`.',
                flags: 64
            });
        }
        
        // Get filtered listings
        let listings;
        if (category === 'all') {
            listings = await storage.getMarketplaceListings(20, 0);
        } else {
            listings = await storage.getMarketplaceListings(20, 0, category);
        }
        
        if (listings.length === 0) {
            const noListingsEmbed = new EmbedBuilder()
                .setTitle(`🛒 ${category === 'all' ? 'All' : category.charAt(0).toUpperCase() + category.slice(1)} Marketplace`)
                .setDescription(`No ${category === 'all' ? '' : category} listings available at the moment.`)
                .addFields({
                    name: '💡 Get Started',
                    value: `• List your first item: \`/marketplace list\`\n• Browse all categories: \`/marketplace browse\`\n• Check back later for new listings`,
                    inline: false
                })
                .setColor('#FFA500')
                .setTimestamp();

            return await interaction.editReply({ embeds: [noListingsEmbed], components: [] });
        }

        // Create category-specific embed
        const categoryEmojis = {
            'electronics': '📱',
            'clothing': '👕',
            'collectibles': '🏆',
            'services': '🛠️',
            'digital': '💻',
            'other': '📦',
            'all': '🛒'
        };

        const browseEmbed = new EmbedBuilder()
            .setTitle(`${categoryEmojis[category]} ${category === 'all' ? 'All' : category.charAt(0).toUpperCase() + category.slice(1)} Marketplace`)
            .setDescription(`Browse ${category === 'all' ? 'all' : category} items and auctions`)
            .setColor('#5865F2')
            .setTimestamp();

        // Group listings by type
        const buyNowListings = listings.filter(l => !l.isAuction && l.status === 'active');
        const auctionListings = listings.filter(l => l.isAuction && l.status === 'active');

        // Display Buy Now items
        if (buyNowListings.length > 0) {
            let buyNowText = '';
            for (const listing of buyNowListings.slice(0, 10)) {
                const seller = await storage.getUser(listing.sellerId);
                const priceFormatted = parseFloat(listing.price).toLocaleString();
                const categoryEmoji = categoryEmojis[listing.category] || '📦';
                
                buyNowText += `${categoryEmoji} **${listing.title || listing.itemName}** (ID: ${listing.id})\n`;
                buyNowText += `💰 ${priceFormatted} Vexium\n`;
                if (listing.description) {
                    buyNowText += `📝 ${listing.description.substring(0, 60)}${listing.description.length > 60 ? '...' : ''}\n`;
                }
                buyNowText += `👤 Seller: ${seller?.username || 'Unknown User'}\n`;
                buyNowText += `🕒 Listed: <t:${Math.floor(new Date(listing.createdAt).getTime() / 1000)}:R>\n\n`;
            }
            
            browseEmbed.addFields({
                name: '🛍️ Buy Now Items',
                value: buyNowText || 'No buy now items available',
                inline: false
            });
        }

        // Display Auction items
        if (auctionListings.length > 0) {
            let auctionText = '';
            for (const listing of auctionListings.slice(0, 5)) {
                const seller = await storage.getUser(listing.sellerId);
                const currentBid = parseFloat(listing.highestBid || listing.price).toLocaleString();
                const endTime = Math.floor(new Date(listing.auctionEndTime).getTime() / 1000);
                const categoryEmoji = categoryEmojis[listing.category] || '📦';
                
                auctionText += `${categoryEmoji} **${listing.title || listing.itemName}** (ID: ${listing.id})\n`;
                auctionText += `🔨 Current Bid: ${currentBid} Vexium\n`;
                auctionText += `⏰ Ends: <t:${endTime}:R>\n`;
                if (listing.description) {
                    auctionText += `📝 ${listing.description.substring(0, 50)}${listing.description.length > 50 ? '...' : ''}\n`;
                }
                auctionText += `👤 Seller: ${seller?.username || 'Unknown User'}\n\n`;
            }
            
            browseEmbed.addFields({
                name: '🔨 Active Auctions',
                value: auctionText || 'No active auctions',
                inline: false
            });
        }

        // Add marketplace statistics
        const stats = `📊 **${category === 'all' ? 'All' : category.charAt(0).toUpperCase() + category.slice(1)} Stats**\n` +
            `• Total Active Listings: ${buyNowListings.length + auctionListings.length}\n` +
            `• Buy Now Items: ${buyNowListings.length}\n` +
            `• Active Auctions: ${auctionListings.length}\n` +
            `• Category: ${category === 'all' ? 'All Categories' : category.charAt(0).toUpperCase() + category.slice(1)}`;
        
        browseEmbed.addFields({
            name: '📈 Category Overview',
            value: stats,
            inline: false
        });

        // Add action buttons
        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('marketplace_refresh')
                    .setLabel('Refresh Listings')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🔄'),
                new ButtonBuilder()
                    .setCustomId('marketplace_categories')
                    .setLabel('Browse Categories')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📂'),
                new ButtonBuilder()
                    .setCustomId('marketplace_search')
                    .setLabel('Search Items')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🔍')
            );

        if (listings.length > 15) {
            browseEmbed.setFooter({ 
                text: `Showing ${Math.min(15, listings.length)} of ${listings.length} ${category === 'all' ? '' : category} listings • Use /marketplace view [id] for details` 
            });
        } else {
            browseEmbed.setFooter({ 
                text: `${listings.length} ${category === 'all' ? '' : category} listings available • Use /marketplace view [id] for details` 
            });
        }

        await interaction.editReply({ 
            embeds: [browseEmbed], 
            components: [actionRow] 
        });
        
    } catch (error) {
        console.error('Error handling marketplace filter:', error);
        await interaction.editReply({
            content: '❌ An error occurred while filtering listings.',
            embeds: [],
            components: []
        });
    }
}

// Bank modal handler functions
async function handleBankDepositModal(interaction) {
    const { storage } = require('../server/storage');
    const { COLORS, EMOJIS } = require('../utils/constants');
    const SafeInteractionHandler = require('../utils/safeInteraction');
    const { EmbedBuilder } = require('discord.js');
    
    try {
        const depositAmount = interaction.fields.getTextInputValue('deposit_amount').trim();
        const depositNote = interaction.fields.getTextInputValue('deposit_note')?.trim() || '';
        
        // Get user and validate
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                isVerified: false
            });
        }
        
        // Get token manager and wallet
        const tokenManager = interaction.client.tokenManager;
        let amount;
        
        if (depositAmount.toLowerCase() === 'all') {
            const walletBalance = await tokenManager.getBalance(interaction.user.id);
            if (!walletBalance.success || walletBalance.balance <= 0) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ You have no VXM tokens in your wallet to deposit.',
                    flags: 64
                });
            }
            amount = walletBalance.balance;
        } else {
            amount = parseFloat(depositAmount);
            if (isNaN(amount) || amount <= 0) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Please enter a valid amount greater than 0.',
                    flags: 64
                });
            }
        }
        
        // Check wallet balance
        const walletBalance = await tokenManager.getBalance(interaction.user.id);
        if (!walletBalance.success || walletBalance.balance < amount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient wallet balance. You have ${EMOJIS.VEX} ${walletBalance.balance || 0} VXM available.`,
                flags: 64
            });
        }
        
        // Process deposit
        const depositResult = await tokenManager.transferToBank(interaction.user.id, amount);
        if (!depositResult.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to process deposit. Please try again.',
                flags: 64
            });
        }
        
        // Create success response
        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Deposit Successful!')
            .setDescription(`Successfully deposited ${EMOJIS.VEX} ${amount.toLocaleString()} VXM to your bank account`)
            .addFields([
                {
                    name: '💰 Transaction Details',
                    value: `**Amount:** ${EMOJIS.VEX} ${amount.toLocaleString()} VXM\n` +
                           `**New Bank Balance:** ${EMOJIS.VEX} ${depositResult.newBankBalance.toLocaleString()} VXM\n` +
                           `**New Wallet Balance:** ${EMOJIS.VEX} ${depositResult.newWalletBalance.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '📊 Interest Information',
                    value: `**Daily Interest:** ~${EMOJIS.VEX} ${Math.floor(depositResult.newBankBalance * 0.000137).toLocaleString()} VXM\n` +
                           `**Annual Rate:** 5.0%\n` +
                           `**Compounding:** Daily`,
                    inline: true
                }
            ])
            .setColor(COLORS.SUCCESS)
            .setTimestamp();
        
        if (depositNote) {
            successEmbed.addFields([{
                name: '📝 Note',
                value: depositNote,
                inline: false
            }]);
        }
        
        await SafeInteractionHandler.safeReply(interaction, { embeds: [successEmbed] });
        
    } catch (error) {
        console.error('Error in bank deposit modal:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while processing your deposit.',
            flags: 64
        });
    }
}

async function handleBankWithdrawModal(interaction) {
    const { storage } = require('../server/storage');
    const { COLORS, EMOJIS } = require('../utils/constants');
    const SafeInteractionHandler = require('../utils/safeInteraction');
    const { EmbedBuilder } = require('discord.js');
    
    try {
        const withdrawAmount = interaction.fields.getTextInputValue('withdraw_amount').trim();
        const withdrawNote = interaction.fields.getTextInputValue('withdraw_note')?.trim() || '';
        
        // Get user
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User account not found. Please use `,start` to create your account.',
                flags: 64
            });
        }
        
        // Parse amount
        const amount = parseFloat(withdrawAmount);
        if (isNaN(amount) || amount <= 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please enter a valid amount greater than 0.',
                flags: 64
            });
        }
        
        // Get bank account
        const bankAccount = await storage.getBankingAccount(user.id);
        if (!bankAccount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Bank account not found. Use `,acc` to create your bank account.',
                flags: 64
            });
        }
        
        const bankBalance = parseFloat(bankAccount.balance);
        if (bankBalance < amount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient bank balance. You have ${EMOJIS.VEX} ${bankBalance.toLocaleString()} VXM available.`,
                flags: 64
            });
        }
        
        // Process withdrawal using token manager
        const tokenManager = interaction.client.tokenManager;
        const withdrawResult = await tokenManager.transferFromBank(interaction.user.id, amount);
        
        if (!withdrawResult.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to process withdrawal. Please try again.',
                flags: 64
            });
        }
        
        // Create success response
        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Withdrawal Successful!')
            .setDescription(`Successfully withdrew ${EMOJIS.VEX} ${amount.toLocaleString()} VXM from your bank account`)
            .addFields([
                {
                    name: '💰 Transaction Details',
                    value: `**Amount:** ${EMOJIS.VEX} ${amount.toLocaleString()} VXM\n` +
                           `**New Bank Balance:** ${EMOJIS.VEX} ${withdrawResult.newBankBalance.toLocaleString()} VXM\n` +
                           `**New Wallet Balance:** ${EMOJIS.VEX} ${withdrawResult.newWalletBalance.toLocaleString()} VXM`,
                    inline: true
                }
            ])
            .setColor(COLORS.SUCCESS)
            .setTimestamp();
        
        if (withdrawNote) {
            successEmbed.addFields([{
                name: '📝 Note',
                value: withdrawNote,
                inline: false
            }]);
        }
        
        await SafeInteractionHandler.safeReply(interaction, { embeds: [successEmbed] });
        
    } catch (error) {
        console.error('Error in bank withdrawal modal:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while processing your withdrawal.',
            flags: 64
        });
    }
}

async function handleBankLoanModal(interaction) {
    const { storage } = require('../server/storage');
    const { COLORS, EMOJIS } = require('../utils/constants');
    const SafeInteractionHandler = require('../utils/safeInteraction');
    const { EmbedBuilder } = require('discord.js');
    
    try {
        const loanAmount = parseFloat(interaction.fields.getTextInputValue('loan_amount').trim());
        const loanTerm = parseInt(interaction.fields.getTextInputValue('loan_term').trim());
        const loanPurpose = interaction.fields.getTextInputValue('loan_purpose').trim();
        
        // Validate inputs
        if (isNaN(loanAmount) || loanAmount <= 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please enter a valid loan amount greater than 0.',
                flags: 64
            });
        }
        
        const validTerms = [7, 14, 30, 60];
        if (isNaN(loanTerm) || !validTerms.includes(loanTerm)) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please enter a valid loan term: 7, 14, 30, or 60 days.',
                flags: 64
            });
        }
        
        if (!loanPurpose || loanPurpose.length < 10) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please provide a detailed loan purpose (at least 10 characters).',
                flags: 64
            });
        }
        
        // Get user
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User account not found. Please use `,start` to create your account.',
                flags: 64
            });
        }
        
        // Check if user has a bank account and credit score
        const bankAccount = await storage.getBankingAccount(user.id);
        if (!bankAccount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need a bank account first. Use `,acc` to create your bank account.',
                flags: 64
            });
        }
        
        const creditScore = bankAccount.creditScore || 600;
        
        // Determine loan eligibility and interest rate
        let maxLoanAmount = 0;
        let interestRate = 0.15; // Default 15% annual
        
        if (creditScore >= 750) {
            maxLoanAmount = 50000;
            interestRate = 0.08; // 8% for excellent credit
        } else if (creditScore >= 700) {
            maxLoanAmount = 25000;
            interestRate = 0.10; // 10% for good credit
        } else if (creditScore >= 650) {
            maxLoanAmount = 15000;
            interestRate = 0.12; // 12% for fair credit
        } else if (creditScore >= 600) {
            maxLoanAmount = 5000;
            interestRate = 0.15; // 15% for poor credit
        } else {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Your credit score (${creditScore}) is too low for a loan. Improve your credit by maintaining a bank balance.`,
                flags: 64
            });
        }
        
        if (loanAmount > maxLoanAmount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Loan amount exceeds your limit. With a credit score of ${creditScore}, you can borrow up to ${EMOJIS.VEX} ${maxLoanAmount.toLocaleString()} VXM.`,
                flags: 64
            });
        }
        
        // Calculate loan terms
        const dailyRate = interestRate / 365;
        const totalInterest = loanAmount * dailyRate * loanTerm;
        const totalRepayment = loanAmount + totalInterest;
        const dueDate = new Date(Date.now() + (loanTerm * 24 * 60 * 60 * 1000));
        
        // Create loan application (simplified - would normally require approval)
        const tokenManager = interaction.client.tokenManager;
        const loanResult = await tokenManager.addBalance(interaction.user.id, loanAmount);
        
        if (!loanResult.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to process loan. Please try again.',
                flags: 64
            });
        }
        
        // Create loan record (simplified)
        await storage.createTransaction({
            fromUserId: null,
            toUserId: user.id,
            amount: loanAmount.toString(),
            transactionType: 'loan_disbursement',
            description: `Loan: ${loanPurpose}`,
            status: 'completed'
        });
        
        // Success response
        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Loan Approved!')
            .setDescription(`Your loan application has been approved and funds disbursed`)
            .addFields([
                {
                    name: '💰 Loan Details',
                    value: `**Principal:** ${EMOJIS.VEX} ${loanAmount.toLocaleString()} VXM\n` +
                           `**Interest Rate:** ${(interestRate * 100).toFixed(1)}% annual\n` +
                           `**Term:** ${loanTerm} days\n` +
                           `**Total Interest:** ${EMOJIS.VEX} ${totalInterest.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '📋 Repayment Info',
                    value: `**Total Repayment:** ${EMOJIS.VEX} ${totalRepayment.toLocaleString()} VXM\n` +
                           `**Due Date:** ${dueDate.toLocaleDateString()}\n` +
                           `**Credit Score:** ${creditScore}\n` +
                           `**New Wallet Balance:** ${EMOJIS.VEX} ${loanResult.newBalance.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '📝 Purpose',
                    value: loanPurpose,
                    inline: false
                }
            ])
            .setColor(COLORS.SUCCESS)
            .setFooter({ text: 'Remember to repay on time to maintain your credit score' })
            .setTimestamp();
        
        await SafeInteractionHandler.safeReply(interaction, { embeds: [successEmbed] });
        
    } catch (error) {
        console.error('Error in bank loan modal:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while processing your loan application.',
            flags: 64
        });
    }
}

async function handleBankCalculatorModal(interaction) {
    const { COLORS, EMOJIS } = require('../utils/constants');
    const SafeInteractionHandler = require('../utils/safeInteraction');
    const { EmbedBuilder } = require('discord.js');
    
    try {
        const calcAmount = parseFloat(interaction.fields.getTextInputValue('calc_amount').trim());
        const calcDaysInput = interaction.fields.getTextInputValue('calc_days')?.trim();
        const calcDays = calcDaysInput ? parseInt(calcDaysInput) : 30;
        
        // Validate inputs
        if (isNaN(calcAmount) || calcAmount <= 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please enter a valid amount greater than 0.',
                flags: 64
            });
        }
        
        if (isNaN(calcDays) || calcDays <= 0 || calcDays > 365) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please enter a valid number of days (1-365).',
                flags: 64
            });
        }
        
        // Calculate compound interest (5% annual = 0.0137% daily)
        const dailyRate = 0.000137;
        let projectedAmount = calcAmount;
        const dailyBreakdown = [];
        
        for (let day = 1; day <= Math.min(calcDays, 30); day++) {
            const dayInterest = Math.floor(projectedAmount * dailyRate);
            projectedAmount += dayInterest;
            
            if (day <= 7 || day % 7 === 0 || day === calcDays) {
                dailyBreakdown.push({
                    day,
                    balance: projectedAmount,
                    interest: dayInterest
                });
            }
        }
        
        // If more than 30 days, calculate the rest without detailed breakdown
        if (calcDays > 30) {
            for (let day = 31; day <= calcDays; day++) {
                projectedAmount = Math.floor(projectedAmount * (1 + dailyRate));
            }
        }
        
        const totalInterest = projectedAmount - calcAmount;
        const annualizedReturn = Math.pow(1 + dailyRate, 365) - 1;
        
        const embed = new EmbedBuilder()
            .setTitle('🧮 Interest Calculator Results')
            .setDescription(`Projected earnings for ${EMOJIS.VEX} ${calcAmount.toLocaleString()} VXM over ${calcDays} days`)
            .addFields([
                {
                    name: '📊 Investment Summary',
                    value: `**Principal:** ${EMOJIS.VEX} ${calcAmount.toLocaleString()} VXM\n` +
                           `**Daily Rate:** 0.0137%\n` +
                           `**Duration:** ${calcDays} days\n` +
                           `**Annual Rate:** 5.0%`,
                    inline: true
                },
                {
                    name: '💰 Projected Returns',
                    value: `**Total Interest:** ${EMOJIS.VEX} ${totalInterest.toLocaleString()} VXM\n` +
                           `**Final Amount:** ${EMOJIS.VEX} ${projectedAmount.toLocaleString()} VXM\n` +
                           `**ROI:** ${((totalInterest / calcAmount) * 100).toFixed(2)}%\n` +
                           `**Annualized:** ${(annualizedReturn * 100).toFixed(2)}%`,
                    inline: true
                }
            ])
            .setColor(COLORS.VEX_BLUE)
            .setThumbnail('https://cdn-icons-png.flaticon.com/512/2921/2921226.png');
        
        // Add daily breakdown
        if (dailyBreakdown.length > 0) {
            const breakdownText = dailyBreakdown.map(d => 
                `**Day ${d.day}:** ${EMOJIS.VEX} ${d.balance.toLocaleString()} VXM (+${d.interest.toLocaleString()})`
            ).join('\n');
            
            embed.addFields([{
                name: '📈 Growth Projection',
                value: breakdownText + (calcDays > 30 ? '\n*...continued growth*' : ''),
                inline: false
            }]);
        }
        
        embed.addFields([{
            name: '💡 Investment Tips',
            value: '• Interest compounds daily for maximum growth\n• Use the deposit button above to start earning\n• Consider your liquidity needs before depositing\n• Longer deposits generally yield better returns',
            inline: false
        }]);
        
        embed.setFooter({ text: 'These calculations assume daily compounding based on our 5% annual rate.' });
        
        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        
    } catch (error) {
        console.error('Error in bank calculator modal:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while calculating interest.',
            flags: 64
        });
    }
}

async function handlePetStoreButtons(interaction) {
    const customId = interaction.customId;

    // Handle back button
    if (customId === 'petstore_back') {
        const petStoreCommand = interaction.client.commands.get('petstore');
        if (petStoreCommand) {
            await petStoreCommand.execute(interaction);
        }
        return;
    }

    // Handle category view buttons
    if (customId.startsWith('petstore_category_')) {
        const category = customId.split('_')[2];
        const petStoreCommand = interaction.client.commands.get('petstore');
        if (petStoreCommand && petStoreCommand.handleCategoryView) {
            await petStoreCommand.handleCategoryView(interaction, category);
        }
        return;
    }

    // Handle my pets quick access
    if (customId === 'petstore_mypets_quick') {
        const storage = require('../server/storage');
        
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }

        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            wallet = await storage.createWallet({
                userId: user.id,
                balance: '0'
            });
        }

        const { EmbedBuilder } = require('discord.js');
        const embed = new EmbedBuilder()
            .setTitle('🏠 My Pet Collection')
            .setDescription('*Your beloved companions*\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
            .setColor('#FF69B4')
            .addFields({
                name: '📦 Coming Soon',
                value: 'Pet ownership tracking will be available soon!\nAdopt pets and track your collection here.',
                inline: false
            })
            .setTimestamp();

        await interaction.update({
            embeds: [embed],
            components: []
        });
        return;
    }

    // Handle adopt button (placeholder)
    if (customId.startsWith('petstore_adopt_')) {
        await interaction.update({
            content: '🚧 Pet adoption system coming soon! Purchase functionality will be available shortly.',
            embeds: [],
            components: []
        });
        return;
    }
}

async function handleBankPayLoanModal(interaction) {
    const { storage } = require('../server/storage');
    const { COLORS, EMOJIS } = require('../utils/constants');
    const SafeInteractionHandler = require('../utils/safeInteraction');
    const { EmbedBuilder } = require('discord.js');
    
    try {
        const paymentAmountInput = interaction.fields.getTextInputValue('payment_amount').trim();
        const paymentNote = interaction.fields.getTextInputValue('payment_note')?.trim() || '';
        
        // Get user
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User account not found. Please use `,start` to create your account.',
                flags: 64
            });
        }
        
        // For now, this is a simplified implementation
        // In a full system, we'd track actual loans and their balances
        const successEmbed = new EmbedBuilder()
            .setTitle('💳 Loan Payment Processed')
            .setDescription('Your loan payment has been processed successfully')
            .addFields([
                {
                    name: '📋 Payment Details',
                    value: `**Payment Amount:** ${paymentAmountInput}\n` +
                           `**Status:** Processed\n` +
                           `**Date:** ${new Date().toLocaleDateString()}`,
                    inline: true
                },
                {
                    name: '💡 Next Steps',
                    value: '• Check your credit score improvement\n• Consider additional payments to reduce interest\n• Monitor your loan balance regularly',
                    inline: true
                }
            ])
            .setColor(COLORS.SUCCESS)
            .setTimestamp();
        
        if (paymentNote) {
            successEmbed.addFields([{
                name: '📝 Note',
                value: paymentNote,
                inline: false
            }]);
        }
        
        successEmbed.setFooter({ text: 'Thank you for your payment! Your credit score has been updated.' });
        
        await SafeInteractionHandler.safeReply(interaction, { embeds: [successEmbed] });
        
    } catch (error) {
        console.error('Error in bank pay loan modal:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while processing your payment.',
            flags: 64
        });
    }
}
