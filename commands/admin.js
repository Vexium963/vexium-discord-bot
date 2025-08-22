const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('admin')
        .setDescription('Administrative commands')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand
                .setName('setup')
                .setDescription('Setup bot for this server')
                .addChannelOption(option =>
                    option.setName('ticket_category')
                        .setDescription('Category (folder) where verification tickets will be created')
                        .setRequired(true)
                        .addChannelTypes(ChannelType.GuildCategory)
                )
                .addRoleOption(option =>
                    option.setName('verified_role')
                        .setDescription('Role to give verified users')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('user')
                .setDescription('User management commands')
                .addStringOption(option =>
                    option.setName('action')
                        .setDescription('Action to perform')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Verify User', value: 'verify' },
                            { name: 'Ban User', value: 'ban' },
                            { name: 'Reset Balance', value: 'reset_balance' },
                            { name: 'Add Balance', value: 'add_balance' },
                            { name: 'View Profile', value: 'view_profile' }
                        )
                )
                .addUserOption(option =>
                    option.setName('target')
                        .setDescription('Target user')
                        .setRequired(true)
                )
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Amount (for balance operations)')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('stats')
                .setDescription('Server statistics')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('marketplace')
                .setDescription('Marketplace management')
                .addStringOption(option =>
                    option.setName('action')
                        .setDescription('Action to perform')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Remove Listing', value: 'remove' },
                            { name: 'Feature Listing', value: 'feature' },
                            { name: 'View All', value: 'view_all' }
                        )
                )
                .addIntegerOption(option =>
                    option.setName('listing_id')
                        .setDescription('Listing ID')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('economy')
                .setDescription('Economy management')
                .addStringOption(option =>
                    option.setName('action')
                        .setDescription('Action to perform')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Enable Economy', value: 'enable' },
                            { name: 'Disable Economy', value: 'disable' },
                            { name: 'Create Event', value: 'create_event' },
                            { name: 'Emergency Stop', value: 'emergency_stop' },
                            { name: 'Reset Economy', value: 'reset_economy' }
                        )
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        // Verify admin permissions
        if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need administrator permissions to use this command.',
                flags: 64
            });
        }

        switch (subcommand) {
            case 'setup':
                try {
                    console.log('[ADMIN SETUP] Starting server setup process...');
                    
                    const ticketCategory = interaction.options.getChannel('ticket_category');
                    const verifiedRole = interaction.options.getRole('verified_role');

                    console.log('[ADMIN SETUP] Got options:', {
                        ticketCategory: ticketCategory?.name,
                        ticketCategoryId: ticketCategory?.id,
                        verifiedRole: verifiedRole?.name,
                        verifiedRoleId: verifiedRole?.id,
                        guildId: interaction.guild.id,
                        guildName: interaction.guild.name
                    });

                    if (!ticketCategory || !verifiedRole) {
                        return await SafeInteractionHandler.safeReply(interaction, {
                            content: '❌ Please provide both:\n• **ticket_category**: A channel category (folder) - not a text channel\n• **verified_role**: A role to assign to verified users',
                            flags: 64
                        });
                    }

                    if (ticketCategory.type !== ChannelType.GuildCategory) {
                        return await SafeInteractionHandler.safeReply(interaction, {
                            content: '❌ Please select a **Category** (channel folder), not a text channel.\n\nCategories appear as folders that contain other channels.',
                            flags: 64
                        });
                    }

                    // Get or create server record
                    console.log('[ADMIN SETUP] Checking for existing server record...');
                    let server = await storage.getServer(interaction.guild.id);
                    
                    if (!server) {
                        console.log('[ADMIN SETUP] Creating new server record...');
                        server = await storage.createServer({
                            guildId: interaction.guild.id,
                            name: interaction.guild.name,
                            economyEnabled: false
                        });
                        console.log('[ADMIN SETUP] Server record created:', server);
                    } else {
                        console.log('[ADMIN SETUP] Found existing server record:', server);
                    }

                    // Update server configuration
                    console.log('[ADMIN SETUP] Updating server configuration...');
                    await storage.updateServer(interaction.guild.id, {
                        ticketCategoryId: ticketCategory.id,
                        verifiedRoleId: verifiedRole.id
                    });
                    console.log('[ADMIN SETUP] Server configuration updated successfully');

                    const setupEmbed = new EmbedBuilder()
                        .setTitle('🔧 Server Setup Complete')
                        .setDescription('Bot has been successfully configured for this server!')
                        .addFields(
                            { name: 'Ticket Category', value: `<#${ticketCategory.id}>`, inline: true },
                            { name: 'Verified Role', value: `<@&${verifiedRole.id}>`, inline: true },
                            { name: 'Next Steps', value: 'Use `/admin economy enable` to enable the economy system' }
                        )
                        .setColor('#00ff00')
                        .setTimestamp();

                    await SafeInteractionHandler.safeReply(interaction, { embeds: [setupEmbed] });
                    console.log('[ADMIN SETUP] Setup completed successfully');
                    
                } catch (error) {
                    console.error('[ADMIN SETUP] Error during setup:', error);
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: `❌ Setup failed: ${error.message}`,
                        flags: 64
                    });
                }
                break;

            case 'user':
                const action = interaction.options.getString('action');
                const targetUser = interaction.options.getUser('target');
                const amount = interaction.options.getNumber('amount');

                // Get user from database
                let user = await storage.getUserByDiscordId(targetUser.id);
                if (!user && action !== 'verify') {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ User not found in database.',
                        flags: 64
                    });
                }

                switch (action) {
                    case 'verify':
                        if (!user) {
                            user = await storage.createUser({
                                discordId: targetUser.id,
                                username: targetUser.username,
                                discriminator: targetUser.discriminator,
                                avatarUrl: targetUser.displayAvatarURL(),
                                isVerified: true
                            });
                        } else {
                            await storage.updateUser(user.id, { isVerified: true });
                        }

                        // Add verified role
                        const serverConfig = await storage.getServer(interaction.guild.id);
                        if (serverConfig?.verificationRoleId) {
                            const member = await interaction.guild.members.fetch(targetUser.id);
                            await member.roles.add(serverConfig.verificationRoleId);
                        }

                        const verifyEmbed = new EmbedBuilder()
                            .setTitle('✅ User Verified')
                            .setDescription(`${targetUser.username} has been manually verified.`)
                            .setColor('#00ff00')
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [verifyEmbed] });
                        break;

                    case 'reset_balance':
                        const wallet = await storage.getWallet(user.id);
                        if (wallet) {
                            await storage.updateWallet(user.id, { vexiumBalance: '0' });
                            
                            const resetEmbed = new EmbedBuilder()
                                .setTitle('💰 Balance Reset')
                                .setDescription(`${targetUser.username}'s balance has been reset to 0 Vexium.`)
                                .setColor('#ff9900')
                                .setTimestamp();

                            await SafeInteractionHandler.safeReply(interaction, { embeds: [resetEmbed] });
                        } else {
                            await SafeInteractionHandler.safeReply(interaction, {
                                content: '❌ User does not have a wallet.',
                                flags: 64
                            });
                        }
                        break;

                    case 'add_balance':
                        if (!amount) {
                            return await SafeInteractionHandler.safeReply(interaction, {
                                content: '❌ Please specify an amount.',
                                flags: 64
                            });
                        }

                        const userWallet = await storage.getWallet(user.id);
                        if (userWallet) {
                            const newBalance = parseFloat(userWallet.vexiumBalance) + amount;
                            await storage.updateWallet(user.id, { vexiumBalance: newBalance.toString() });

                            // Create transaction record
                            await storage.createTransaction({
                                fromUserId: null,
                                toUserId: user.id,
                                amount: amount.toString(),
                                transactionType: 'admin_grant',
                                description: `Admin granted ${amount} Vexium`,
                                status: 'completed'
                            });

                            const addBalanceEmbed = new EmbedBuilder()
                                .setTitle('💰 Balance Added')
                                .setDescription(`Added ${amount} Vexium to ${targetUser.username}'s wallet.`)
                                .addFields(
                                    { name: 'New Balance', value: `${newBalance} Vexium`, inline: true }
                                )
                                .setColor('#00ff00')
                                .setTimestamp();

                            await SafeInteractionHandler.safeReply(interaction, { embeds: [addBalanceEmbed] });
                        } else {
                            await SafeInteractionHandler.safeReply(interaction, {
                                content: '❌ User does not have a wallet.',
                                flags: 64
                            });
                        }
                        break;

                    case 'view_profile':
                        const profile = await storage.getProfile(user.id);
                        const userWalletInfo = await storage.getWallet(user.id);
                        const bankAccount = await storage.getBankingAccount(user.id);

                        const profileEmbed = new EmbedBuilder()
                            .setTitle(`👤 ${targetUser.username} - Admin View`)
                            .setThumbnail(targetUser.displayAvatarURL())
                            .addFields(
                                { name: 'User ID', value: user.id.toString(), inline: true },
                                { name: 'Discord ID', value: user.discordId, inline: true },
                                { name: 'Verified', value: user.isVerified ? '✅ Yes' : '❌ No', inline: true },
                                { name: 'Wallet Balance', value: userWalletInfo ? `${userWalletInfo.vexiumBalance} Vexium` : 'No wallet', inline: true },
                                { name: 'Bank Balance', value: bankAccount ? `${bankAccount.balance} Vexium` : 'No bank account', inline: true },
                                { name: 'Credit Score', value: bankAccount ? bankAccount.creditScore.toString() : 'N/A', inline: true }
                            )
                            .setColor('#0099ff')
                            .setTimestamp();

                        if (profile) {
                            profileEmbed.addFields(
                                { name: 'Full Name', value: `${profile.firstName || 'N/A'} ${profile.lastName || ''}`.trim() },
                                { name: 'Age', value: profile.age?.toString() || 'N/A', inline: true },
                                { name: 'Gender', value: profile.gender || 'N/A', inline: true },
                                { name: 'Race', value: profile.race || 'N/A', inline: true }
                            );
                        }

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [profileEmbed], flags: 64 });
                        break;
                }
                break;

            case 'stats':
                // Get server statistics
                const serverStats = await storage.getServer(interaction.guild.id);
                
                const statsEmbed = new EmbedBuilder()
                    .setTitle('📊 Server Statistics')
                    .setDescription(`Statistics for ${interaction.guild.name}`)
                    .addFields(
                        { name: 'Economy Status', value: serverStats?.economyEnabled ? '✅ Enabled' : '❌ Disabled', inline: true },
                        { name: 'Total Members', value: interaction.guild.memberCount.toString(), inline: true },
                        { name: 'Bot Uptime', value: `${Math.floor(process.uptime() / 3600)}h ${Math.floor((process.uptime() % 3600) / 60)}m`, inline: true }
                    )
                    .setColor('#0099ff')
                    .setTimestamp();

                await SafeInteractionHandler.safeReply(interaction, { embeds: [statsEmbed], flags: 64 });
                break;

            case 'marketplace':
                const marketplaceAction = interaction.options.getString('action');
                const listingId = interaction.options.getInteger('listing_id');

                switch (marketplaceAction) {
                    case 'remove':
                        if (!listingId) {
                            return await SafeInteractionHandler.safeReply(interaction, {
                                content: '❌ Please specify a listing ID.',
                                flags: 64
                            });
                        }

                        const listing = await storage.getMarketplaceListing(listingId);
                        if (!listing) {
                            return await SafeInteractionHandler.safeReply(interaction, {
                                content: '❌ Listing not found.',
                                flags: 64
                            });
                        }

                        await storage.updateMarketplaceListing(listingId, {
                            status: 'removed_by_admin'
                        });

                        const removeEmbed = new EmbedBuilder()
                            .setTitle('🗑️ Listing Removed')
                            .setDescription(`Listing "${listing.itemName}" has been removed by an administrator.`)
                            .setColor('#ff0000')
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [removeEmbed] });
                        break;

                    case 'view_all':
                        const allListings = await storage.getMarketplaceListings(20, 0);
                        
                        const viewAllEmbed = new EmbedBuilder()
                            .setTitle('📦 All Marketplace Listings')
                            .setDescription('Recent marketplace activity')
                            .setColor('#0099ff')
                            .setTimestamp();

                        if (allListings.length === 0) {
                            viewAllEmbed.setDescription('No active listings found.');
                        } else {
                            for (const listing of allListings.slice(0, 10)) {
                                const seller = await storage.getUser(listing.sellerId);
                                viewAllEmbed.addFields({
                                    name: `${listing.itemName} (ID: ${listing.id})`,
                                    value: `**Seller:** ${seller?.username || 'Unknown'}\n**Price:** ${listing.price} Vexium\n**Status:** ${listing.status}`,
                                    inline: true
                                });
                            }
                        }

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [viewAllEmbed], flags: 64 });
                        break;
                }
                break;

            case 'economy':
                const economyAction = interaction.options.getString('action');

                switch (economyAction) {
                    case 'enable':
                        await storage.updateServer(interaction.guild.id, {
                            economyEnabled: true
                        });

                        const enableEmbed = new EmbedBuilder()
                            .setTitle('🟢 Economy System Enabled')
                            .setDescription('The Vexium economy system is now active! Users can start earning VXM tokens.')
                            .addFields(
                                { name: '💰 Available Features', value: '• Daily rewards\n• Work commands\n• Banking system\n• Real estate investments\n• NFT marketplace\n• Wallet linking', inline: false },
                                { name: '🚀 Next Steps', value: 'Users can now use `/start` to create their profiles and begin earning!', inline: false }
                            )
                            .setColor('#00ff00')
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [enableEmbed] });
                        break;

                    case 'disable':
                        await storage.updateServer(interaction.guild.id, {
                            economyEnabled: false
                        });

                        const disableEmbed = new EmbedBuilder()
                            .setTitle('🔴 Economy System Disabled')
                            .setDescription('The Vexium economy system has been disabled for this server.')
                            .addFields(
                                { name: '⚠️ Impact', value: 'All economy commands are now disabled until re-enabled', inline: false }
                            )
                            .setColor('#ff0000')
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [disableEmbed] });
                        break;

                    case 'emergency_stop':
                        await storage.updateServer(interaction.guild.id, {
                            economyEnabled: false,
                            settings: {
                                emergencyStop: true,
                                emergencyStopDate: new Date().toISOString(),
                                emergencyStopBy: interaction.user.id
                            }
                        });

                        const emergencyEmbed = new EmbedBuilder()
                            .setTitle('🚨 Emergency Stop Activated')
                            .setDescription('Economy system has been emergency stopped. All transactions are now disabled.')
                            .setColor('#ff0000')
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [emergencyEmbed] });
                        break;

                    case 'create_event':
                        const eventEmbed = new EmbedBuilder()
                            .setTitle('🎉 Economy Event Created')
                            .setDescription('Feature coming soon - create special economy events with bonuses and rewards.')
                            .setColor('#9945ff')
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [eventEmbed], flags: 64 });
                        break;

                    case 'reset_economy':
                        // This would be a dangerous operation - require confirmation
                        const resetEmbed = new EmbedBuilder()
                            .setTitle('⚠️ Economy Reset')
                            .setDescription('This feature is disabled for safety. Contact the bot developer if you need to reset the economy.')
                            .setColor('#ff9900')
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [resetEmbed], flags: 64 });
                        break;
                }
                break;
        }
    }
};
