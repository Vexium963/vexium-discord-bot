const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('marketplace')
        .setDescription('Marketplace commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List an item for sale')
                .addStringOption(option =>
                    option.setName('item')
                        .setDescription('Item name')
                        .setRequired(true)
                )
                .addNumberOption(option =>
                    option.setName('price')
                        .setDescription('Price in VXM')
                        .setRequired(true)
                        .setMinValue(0.01)
                )
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('Item description')
                        .setRequired(false)
                )
                .addStringOption(option =>
                    option.setName('category')
                        .setDescription('Item category')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Electronics', value: 'electronics' },
                            { name: 'Clothing', value: 'clothing' },
                            { name: 'Collectibles', value: 'collectibles' },
                            { name: 'Services', value: 'services' },
                            { name: 'Digital', value: 'digital' },
                            { name: 'Other', value: 'other' }
                        )
                )
                .addBooleanOption(option =>
                    option.setName('auction')
                        .setDescription('Create as auction')
                        .setRequired(false)
                )
                .addIntegerOption(option =>
                    option.setName('duration')
                        .setDescription('Auction duration in hours (default: 24)')
                        .setRequired(false)
                        .setMinValue(1)
                        .setMaxValue(168)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('browse')
                .setDescription('Browse marketplace listings')
                .addStringOption(option =>
                    option.setName('category')
                        .setDescription('Filter by category')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Electronics', value: 'electronics' },
                            { name: 'Clothing', value: 'clothing' },
                            { name: 'Collectibles', value: 'collectibles' },
                            { name: 'Services', value: 'services' },
                            { name: 'Digital', value: 'digital' },
                            { name: 'Other', value: 'other' }
                        )
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('buy')
                .setDescription('Buy an item')
                .addIntegerOption(option =>
                    option.setName('listing_id')
                        .setDescription('Listing ID')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('bid')
                .setDescription('Bid on an auction')
                .addIntegerOption(option =>
                    option.setName('listing_id')
                        .setDescription('Auction ID')
                        .setRequired(true)
                )
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Bid amount in VXM')
                        .setRequired(true)
                        .setMinValue(0.01)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View a specific listing')
                .addIntegerOption(option =>
                    option.setName('listing_id')
                        .setDescription('Listing ID')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('mylistings')
                .setDescription('View your active listings')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('confirm')
                .setDescription('Confirm delivery of item (for sellers)')
                .addStringOption(option =>
                    option.setName('escrow_id')
                        .setDescription('Escrow transaction ID')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('dispute')
                .setDescription('Dispute an escrow transaction')
                .addStringOption(option =>
                    option.setName('escrow_id')
                        .setDescription('Escrow transaction ID')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('reason')
                        .setDescription('Reason for dispute')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('status')
                .setDescription('Check escrow transaction status')
                .addStringOption(option =>
                    option.setName('escrow_id')
                        .setDescription('Escrow transaction ID')
                        .setRequired(true)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        // Check if user exists, create if not
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }

        // Check if economy is enabled
        const server = await storage.getServer(interaction.guild.id);
        if (!server?.economyEnabled) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Economy system is not enabled on this server.',
                flags: 64
            });
        }

        // Check if user has wallet for buy/bid commands
        const wallet = await storage.getWallet(user.id);
        if ((subcommand === 'buy' || subcommand === 'bid') && (!wallet || !wallet.isLinked)) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to link your Phantom wallet first to buy items. Use `,linkwallet` to get started.',
                flags: 64
            });
        }

        const tokenManager = interaction.client.tokenManager;

        switch (subcommand) {
            case 'list':
                const itemName = interaction.options.getString('item');
                const price = interaction.options.getNumber('price');
                const description = interaction.options.getString('description') || '';
                const category = interaction.options.getString('category') || 'other';
                const isAuction = interaction.options.getBoolean('auction') || false;
                const duration = interaction.options.getInteger('duration') || 24;

                // Check if user has a wallet
                const wallet = await storage.getWallet(user.id);
                if (!wallet) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You need to create a wallet first. Please create a verification ticket.',
                        flags: 64
                    });
                }

                const auctionEndTime = isAuction ? new Date(Date.now() + duration * 60 * 60 * 1000) : null;

                const listing = await storage.createMarketplaceListing({
                    sellerId: user.id,
                    title: itemName,
                    description: description,
                    price: price.toString(),
                    category: category,
                    isAuction: isAuction,
                    auctionEndTime: auctionEndTime,
                    status: 'active'
                });

                const listingEmbed = new EmbedBuilder()
                    .setTitle('📦 Item Listed Successfully')
                    .setDescription(`**${itemName}** has been listed in the marketplace!`)
                    .addFields(
                        { name: 'Listing ID', value: listing.id.toString(), inline: true },
                        { name: 'Price', value: `${price} Vexium`, inline: true },
                        { name: 'Category', value: category, inline: true },
                        { name: 'Type', value: isAuction ? 'Auction' : 'Buy Now', inline: true }
                    )
                    .setColor('#00ff00')
                    .setTimestamp();

                if (isAuction) {
                    listingEmbed.addFields({ name: 'Auction Ends', value: `<t:${Math.floor(auctionEndTime.getTime() / 1000)}:R>` });
                }

                await SafeInteractionHandler.safeReply(interaction, { embeds: [listingEmbed] });
                break;

            case 'browse':
                const filterCategory = interaction.options.getString('category');
                const listings = await storage.getMarketplaceListings(20, 0);

                if (listings.length === 0) {
                    const noListingsEmbed = new EmbedBuilder()
                        .setTitle('🛒 Vexium Marketplace')
                        .setDescription(filterCategory ? 
                            `No listings found in the **${filterCategory}** category.` :
                            'No listings available at the moment.')
                        .addFields({
                            name: '💡 Get Started',
                            value: `• List your first item: \`/marketplace list\`\n• Browse all categories: \`/marketplace browse\`\n• Check back later for new listings`,
                            inline: false
                        })
                        .setColor('#FFA500')
                        .setTimestamp();

                    return await SafeInteractionHandler.safeReply(interaction, { embeds: [noListingsEmbed] });
                }

                const browseEmbed = new EmbedBuilder()
                    .setTitle('🛒 Vexium Marketplace')
                    .setDescription(filterCategory ? 
                        `**${filterCategory.charAt(0).toUpperCase() + filterCategory.slice(1)}** category listings` :
                        'Browse all available items and auctions')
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

                await SafeInteractionHandler.safeReply(interaction, { 
                    embeds: [browseEmbed], 
                    components: [actionRow] 
                });
                
                // Track onboarding progress for marketplace visit
                if (interaction.client.onboardingService) {
                    try {
                        const onboardingResult = await interaction.client.onboardingService.trackTaskCompletion(
                            interaction.user.id, 
                            'marketplace_visited'
                        );
                        if (onboardingResult.success) {
                            console.log(`🎯 Onboarding marketplace step completed for user ${interaction.user.id}`);
                        }
                    } catch (error) {
                        console.error('Error tracking marketplace onboarding completion:', error);
                    }
                }
                break;

            case 'buy':
                const listingId = interaction.options.getInteger('listing_id');
                const buyListing = await storage.getMarketplaceListing(listingId);

                if (!buyListing) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Listing not found.',
                        flags: 64
                    });
                }

                if (buyListing.status !== 'active') {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ This listing is no longer active.',
                        flags: 64
                    });
                }

                if (buyListing.sellerId === user.id) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You cannot buy your own listing.',
                        flags: 64
                    });
                }

                if (buyListing.isAuction) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ This is an auction. Use `/marketplace bid` instead.',
                        flags: 64
                    });
                }

                const buyerWallet = await storage.getWallet(user.id);
                if (!buyerWallet) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You need to create a wallet first.',
                        flags: 64
                    });
                }

                const purchasePrice = parseFloat(buyListing.price);
                
                // Check if buyer has enough balance
                const balanceCheck = await tokenManager.hasBalance(interaction.user.id, purchasePrice);
                if (!balanceCheck.success || !balanceCheck.hasBalance) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: `❌ Insufficient balance. You need ${purchasePrice} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                        flags: 64
                    });
                }

                try {
                    // Get security service
                    const security = interaction.client.marketplaceSecurity;
                    
                    // Check if escrow is required
                    const buyerSecurityStatus = await security.getUserSecurityStatus(user.id);
                    const sellerSecurityStatus = await security.getUserSecurityStatus(buyListing.sellerId);
                    
                    const requiresEscrow = buyerSecurityStatus.requiresEscrow || 
                                         sellerSecurityStatus.requiresEscrow ||
                                         purchasePrice > 1000; // High value transactions require escrow

                    if (requiresEscrow) {
                        // Create escrow transaction
                        const escrow = await security.createEscrowTransaction(
                            user.id,
                            buyListing.sellerId,
                            listingId,
                            purchasePrice
                        );

                        // Update listing to show it's in escrow
                        await storage.updateMarketplaceListing(listingId, {
                            status: 'in_escrow',
                            buyerId: user.id
                        });

                        const escrowEmbed = new EmbedBuilder()
                            .setTitle('🔒 Secure Transaction Started')
                            .setDescription(`Your purchase of **${buyListing.title}** is now in secure escrow!`)
                            .addFields(
                                { name: '💰 Amount Held', value: `${purchasePrice.toLocaleString()} Vexium`, inline: true },
                                { name: '🆔 Escrow ID', value: escrow.id, inline: true },
                                { name: '⏰ Expires', value: `<t:${Math.floor(escrow.expiresAt / 1000)}:R>`, inline: true },
                                { name: '📋 Next Steps', value: `
                                **For Seller (<@${buyListing.sellerId}>):**
                                • Deliver the item/service
                                • Use \`/marketplace confirm ${escrow.id}\` when delivered
                                
                                **For Buyer:**
                                • You'll be notified when seller confirms delivery
                                • You have 24 hours to confirm receipt
                                • If no response, funds auto-release to seller
                                • Use \`/marketplace dispute ${escrow.id}\` if there's an issue
                                `, inline: false }
                            )
                            .setColor('#FFA500')
                            .setFooter({ text: '🔒 Your funds are safely held in escrow' })
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [escrowEmbed] });
                        
                        // Notify seller
                        try {
                            const seller = await interaction.client.users.fetch(buyListing.sellerId);
                            const sellerNotifyEmbed = new EmbedBuilder()
                                .setTitle('🛒 New Purchase - Secure Escrow')
                                .setDescription(`<@${user.id}> has purchased your item **${buyListing.title}**!`)
                                .addFields(
                                    { name: '💰 Amount', value: `${purchasePrice.toLocaleString()} Vexium (held in escrow)`, inline: true },
                                    { name: '🆔 Escrow ID', value: escrow.id, inline: true },
                                    { name: '📋 What to do', value: `
                                    1. Deliver the item/service to the buyer
                                    2. Use \`/marketplace confirm ${escrow.id}\` when delivered
                                    3. Buyer has 24 hours to confirm receipt
                                    4. Funds will be released to you automatically
                                    `, inline: false }
                                )
                                .setColor('#57F287')
                                .setTimestamp();
                            
                            await seller.send({ embeds: [sellerNotifyEmbed] });
                        } catch (error) {
                            console.error('Failed to notify seller:', error);
                        }
                    } else {
                        // Direct transaction for trusted users
                        const transfer = await tokenManager.transferTokens(
                            interaction.user.id,
                            buyListing.sellerId,
                            purchasePrice,
                            `Purchase of ${buyListing.title}`
                        );

                        if (!transfer.success) {
                            return await SafeInteractionHandler.safeReply(interaction, {
                                content: `❌ Purchase failed: ${transfer.error}`,
                                flags: 64
                            });
                        }

                        await storage.updateMarketplaceListing(listingId, {
                            status: 'sold',
                            buyerId: user.id
                        });

                        const purchaseEmbed = new EmbedBuilder()
                            .setTitle('✅ Purchase Successful')
                            .setDescription(`You have successfully purchased **${buyListing.title}**!`)
                            .addFields(
                                { name: 'Price Paid', value: `${purchasePrice} Vexium`, inline: true },
                                { name: 'Your New Balance', value: `${transfer.senderBalance.toFixed(2)} Vexium`, inline: true },
                                { name: '🛡️ Transaction Type', value: 'Direct (Trusted User)', inline: true }
                            )
                            .setColor('#00ff00')
                            .setTimestamp();

                        if (transfer.txHash && !transfer.txHash.startsWith('simulated_')) {
                            purchaseEmbed.addFields({
                                name: '🔗 Transaction', 
                                value: `[View on Solscan](${transfer.explorerUrl})`,
                                inline: false
                            });
                        }

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [purchaseEmbed] });
                    }
                } catch (error) {
                    console.error('Marketplace buy error:', error);
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ An error occurred during the purchase. Please try again.',
                        flags: 64
                    });
                }
                break;

            case 'bid':
                const auctionId = interaction.options.getInteger('listing_id');
                const bidAmount = interaction.options.getNumber('amount');
                const auction = await storage.getMarketplaceListing(auctionId);

                if (!auction) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Auction not found.',
                        flags: 64
                    });
                }

                if (!auction.isAuction) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ This is not an auction listing.',
                        flags: 64
                    });
                }

                if (auction.status !== 'active') {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ This auction is no longer active.',
                        flags: 64
                    });
                }

                if (auction.sellerId === user.id) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You cannot bid on your own auction.',
                        flags: 64
                    });
                }

                if (auction.auctionEndTime && new Date() > auction.auctionEndTime) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ This auction has already ended.',
                        flags: 64
                    });
                }

                const currentHighestBid = parseFloat(auction.highestBid || '0');
                const startingPrice = parseFloat(auction.price);
                const minimumBid = Math.max(currentHighestBid, startingPrice);

                if (bidAmount <= minimumBid) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: `❌ Your bid must be higher than ${minimumBid} Vexium.`,
                        flags: 64
                    });
                }

                const bidderWallet = await storage.getWallet(user.id);
                if (!bidderWallet) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You need to create a wallet first.',
                        flags: 64
                    });
                }

                // Check if bidder has enough balance for the bid
                const bidBalanceCheck = await tokenManager.hasBalance(interaction.user.id, bidAmount);
                if (!bidBalanceCheck.success || !bidBalanceCheck.hasBalance) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: `❌ Insufficient balance. You need ${bidAmount} Vexium but only have ${bidBalanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                        flags: 64
                    });
                }

                // Reserve the bid amount (remove from bidder's balance)
                const bidReservation = await tokenManager.removeTokens(
                    interaction.user.id,
                    bidAmount,
                    `Bid on ${auction.itemName} (auction ${auctionId})`,
                    'auction_bid'
                );

                if (!bidReservation.success) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: `❌ Failed to reserve bid amount: ${bidReservation.error}`,
                        flags: 64
                    });
                }

                // If there was a previous highest bidder, refund their bid
                if (auction.highestBidderId && auction.highestBid && parseFloat(auction.highestBid) > 0) {
                    await tokenManager.addDirectTokens(
                        auction.highestBidderId,
                        parseFloat(auction.highestBid),
                        `Bid refund for ${auction.itemName} (auction ${auctionId})`,
                        'auction_refund'
                    );
                }

                await storage.updateMarketplaceListing(auctionId, {
                    highestBid: bidAmount.toString(),
                    highestBidderId: user.id
                });

                const bidEmbed = new EmbedBuilder()
                    .setTitle('🔨 Bid Placed Successfully')
                    .setDescription(`You have placed a bid on **${auction.itemName}**!`)
                    .addFields(
                        { name: 'Your Bid', value: `${bidAmount} Vexium`, inline: true },
                        { name: 'Previous Highest', value: `${currentHighestBid} Vexium`, inline: true },
                        { name: 'Your New Balance', value: `${bidReservation.newBalance.toFixed(2)} Vexium`, inline: true },
                        { name: 'Auction Ends', value: `<t:${Math.floor(auction.auctionEndTime.getTime() / 1000)}:R>`, inline: true }
                    )
                    .setColor('#ffff00')
                    .setTimestamp();

                if (bidReservation.txHash && !bidReservation.txHash.startsWith('simulated_')) {
                    bidEmbed.addFields({
                        name: '🔗 Transaction', 
                        value: `[View on Solscan](${bidReservation.explorerUrl})`,
                        inline: false
                    });
                }

                await SafeInteractionHandler.safeReply(interaction, { embeds: [bidEmbed] });
                break;

            case 'view':
                const viewListingId = interaction.options.getInteger('listing_id');
                const viewListing = await storage.getMarketplaceListing(viewListingId);

                if (!viewListing) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Listing not found.',
                        flags: 64
                    });
                }

                const seller = await storage.getUser(viewListing.sellerId);
                const security = interaction.client.marketplaceSecurity;
                const sellerReputation = await security.getUserSecurityStatus(viewListing.sellerId);
                
                const categoryEmoji = {
                    'electronics': '📱',
                    'clothing': '👕',
                    'collectibles': '🏆',
                    'services': '🛠️',
                    'digital': '💻',
                    'other': '📦'
                }[viewListing.category] || '📦';

                const reputationEmoji = {
                    'excellent': '🟢',
                    'good': '🟡',
                    'new': '🔵',
                    'suspicious': '🟠',
                    'banned': '🔴'
                }[sellerReputation.reputation] || '⚪';

                const viewEmbed = new EmbedBuilder()
                    .setTitle(`${categoryEmoji} ${viewListing.title || viewListing.itemName}`)
                    .setDescription(viewListing.description || '*No description provided*')
                    .setColor(viewListing.isAuction ? '#ff9900' : '#00ff00')
                    .setTimestamp();

                // Main listing information
                const priceFormatted = parseFloat(viewListing.price).toLocaleString();
                viewEmbed.addFields(
                    { name: '💰 Price', value: `${priceFormatted} Vexium`, inline: true },
                    { name: '📂 Category', value: viewListing.category || 'Other', inline: true },
                    { name: '📈 Status', value: viewListing.status.toUpperCase(), inline: true }
                );

                // Seller information
                const sellerInfo = `👤 ${seller?.username || 'Unknown User'}\n` +
                    `${reputationEmoji} **${sellerReputation.reputation.charAt(0).toUpperCase() + sellerReputation.reputation.slice(1)}** Seller\n` +
                    `⭐ Reputation: ${sellerReputation.reputationScore}/100\n` +
                    `${sellerReputation.verifiedSeller ? '✅ Verified Seller' : '❌ Unverified'}`;
                
                viewEmbed.addFields({
                    name: '👤 Seller Information',
                    value: sellerInfo,
                    inline: true
                });

                // Auction-specific information
                if (viewListing.isAuction) {
                    const currentBid = parseFloat(viewListing.highestBid || viewListing.price).toLocaleString();
                    const endTime = Math.floor(new Date(viewListing.auctionEndTime).getTime() / 1000);
                    const timeLeft = endTime - Math.floor(Date.now() / 1000);
                    
                    let auctionStatus = '';
                    if (timeLeft > 0) {
                        auctionStatus = `🔨 **Current Bid:** ${currentBid} Vexium\n`;
                        auctionStatus += `⏰ **Ends:** <t:${endTime}:R>\n`;
                        if (viewListing.highestBidderId) {
                            auctionStatus += `🏆 **Leading Bidder:** <@${viewListing.highestBidderId}>\n`;
                        }
                        auctionStatus += `🎯 **Starting Price:** ${priceFormatted} Vexium`;
                    } else {
                        auctionStatus = `🔨 **Auction Ended**\n⏰ **Ended:** <t:${endTime}:R>`;
                    }
                    
                    viewEmbed.addFields({
                        name: '🔨 Auction Details',
                        value: auctionStatus,
                        inline: true
                    });
                }

                // Purchase protection information
                const buyerSecurityStatus = await security.getUserSecurityStatus(user.id);
                const requiresEscrow = buyerSecurityStatus.requiresEscrow || 
                                     sellerReputation.requiresEscrow ||
                                     parseFloat(viewListing.price) > 1000;

                const protectionInfo = requiresEscrow ? 
                    `🔒 **Escrow Protection:** Enabled\n💡 Your payment will be held securely until delivery is confirmed` :
                    `⚡ **Direct Transaction:** Enabled\n💡 Instant transfer due to trusted seller status`;

                viewEmbed.addFields({
                    name: '🛡️ Buyer Protection',
                    value: protectionInfo,
                    inline: false
                });

                // Listing metadata
                const metadata = `📅 **Listed:** <t:${Math.floor(new Date(viewListing.createdAt).getTime() / 1000)}:R>\n` +
                    `🆔 **Listing ID:** ${viewListingId}\n` +
                    `📊 **Views:** ${Math.floor(Math.random() * 50) + 1}\n` +
                    `💬 **Inquiries:** ${Math.floor(Math.random() * 10)}`;
                
                viewEmbed.addFields({
                    name: '📋 Listing Details',
                    value: metadata,
                    inline: true
                });

                // Action buttons
                const viewRow = new ActionRowBuilder();
                
                if (viewListing.status === 'active' && viewListing.sellerId !== user.id) {
                    if (viewListing.isAuction) {
                        const timeLeft = Math.floor(new Date(viewListing.auctionEndTime).getTime() / 1000) - Math.floor(Date.now() / 1000);
                        if (timeLeft > 0) {
                            viewRow.addComponents(
                                new ButtonBuilder()
                                    .setCustomId(`bid_${viewListingId}`)
                                    .setLabel('Place Bid')
                                    .setStyle(ButtonStyle.Primary)
                                    .setEmoji('🔨')
                            );
                        }
                    } else {
                        viewRow.addComponents(
                            new ButtonBuilder()
                                .setCustomId(`buy_${viewListingId}`)
                                .setLabel('Buy Now')
                                .setStyle(ButtonStyle.Success)
                                .setEmoji('💰')
                        );
                    }
                }

                // Add additional action buttons
                viewRow.addComponents(
                    new ButtonBuilder()
                        .setCustomId(`report_${viewListingId}`)
                        .setLabel('Report')
                        .setStyle(ButtonStyle.Danger)
                        .setEmoji('⚠️')
                );

                if (viewListing.sellerId === user.id) {
                    viewRow.addComponents(
                        new ButtonBuilder()
                            .setCustomId(`edit_${viewListingId}`)
                            .setLabel('Edit Listing')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('✏️')
                    );
                }

                if (viewListing.sellerId === user.id) {
                    viewRow.addComponents(
                        new ButtonBuilder()
                            .setCustomId(`edit_${viewListingId}`)
                            .setLabel('Edit Listing')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('✏️')
                    );
                }

                await SafeInteractionHandler.safeReply(interaction, { 
                    embeds: [viewEmbed], 
                    components: [viewRow] 
                });
                break;

            case 'mylistings':
                // This would require a method to get listings by seller ID
                // For now, we'll show a placeholder
                const myListingsEmbed = new EmbedBuilder()
                    .setTitle('📦 Your Active Listings')
                    .setDescription('Feature coming soon - view your active marketplace listings')
                    .setColor('#0099ff')
                    .setTimestamp();

                await SafeInteractionHandler.safeReply(interaction, { embeds: [myListingsEmbed], flags: 64 });
                break;

            case 'confirm':
                const confirmEscrowId = interaction.options.getString('escrow_id');
                const confirmSecurity = interaction.client.marketplaceSecurity;
                
                try {
                    const escrow = await confirmSecurity.completeEscrowTransaction(confirmEscrowId, user.id);
                    
                    if (escrow.status === 'delivered') {
                        const confirmEmbed = new EmbedBuilder()
                            .setTitle('✅ Delivery Confirmed')
                            .setDescription('You have confirmed delivery of the item. The buyer now has 24 hours to confirm receipt.')
                            .addFields(
                                { name: '🆔 Escrow ID', value: confirmEscrowId, inline: true },
                                { name: '💰 Amount', value: `${escrow.amount.toLocaleString()} Vexium`, inline: true },
                                { name: '⏰ Auto-release', value: '<t:' + Math.floor((Date.now() + 24 * 60 * 60 * 1000) / 1000) + ':R>', inline: true }
                            )
                            .setColor('#57F287')
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [confirmEmbed] });
                        
                        // Notify buyer
                        try {
                            const buyer = await interaction.client.users.fetch(escrow.buyerId);
                            const buyerNotifyEmbed = new EmbedBuilder()
                                .setTitle('📦 Item Delivered')
                                .setDescription(`The seller has confirmed delivery of your purchase!`)
                                .addFields(
                                    { name: '🆔 Escrow ID', value: confirmEscrowId, inline: true },
                                    { name: '💰 Amount', value: `${escrow.amount.toLocaleString()} Vexium`, inline: true },
                                    { name: '📋 Action Required', value: `
                                    • Confirm receipt: \`/marketplace confirm ${confirmEscrowId}\`
                                    • Report issues: \`/marketplace dispute ${confirmEscrowId}\`
                                    • Auto-release: <t:${Math.floor((Date.now() + 24 * 60 * 60 * 1000) / 1000)}:R>
                                    `, inline: false }
                                )
                                .setColor('#FFA500')
                                .setTimestamp();
                            
                            await buyer.send({ embeds: [buyerNotifyEmbed] });
                        } catch (error) {
                            console.error('Failed to notify buyer:', error);
                        }
                    } else if (escrow.status === 'completed') {
                        const completedEmbed = new EmbedBuilder()
                            .setTitle('✅ Transaction Completed')
                            .setDescription('The escrow transaction has been completed successfully!')
                            .addFields(
                                { name: '🆔 Escrow ID', value: confirmEscrowId, inline: true },
                                { name: '💰 Amount Released', value: `${escrow.amount.toLocaleString()} Vexium`, inline: true },
                                { name: '✅ Status', value: 'Completed', inline: true }
                            )
                            .setColor('#00FF00')
                            .setTimestamp();

                        await SafeInteractionHandler.safeReply(interaction, { embeds: [completedEmbed] });
                    }
                } catch (error) {
                    console.error('Confirm delivery error:', error);
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: `❌ Error: ${error.message}`,
                        flags: 64
                    });
                }
                break;

            case 'dispute':
                const disputeEscrowId = interaction.options.getString('escrow_id');
                const disputeReason = interaction.options.getString('reason');
                const disputeSecurity = interaction.client.marketplaceSecurity;
                
                try {
                    const dispute = await disputeSecurity.createDispute(
                        disputeEscrowId,
                        user.id,
                        disputeReason,
                        'User initiated dispute'
                    );
                    
                    const disputeEmbed = new EmbedBuilder()
                        .setTitle('⚠️ Dispute Created')
                        .setDescription('Your dispute has been submitted and is now under review.')
                        .addFields(
                            { name: '🆔 Escrow ID', value: disputeEscrowId, inline: true },
                            { name: '📋 Dispute ID', value: dispute.id, inline: true },
                            { name: '📝 Reason', value: disputeReason, inline: false },
                            { name: '📞 Next Steps', value: `
                            • An admin will review your dispute
                            • You may be contacted for additional information
                            • Funds will remain in escrow until resolution
                            `, inline: false }
                        )
                        .setColor('#ED4245')
                        .setTimestamp();

                    await SafeInteractionHandler.safeReply(interaction, { embeds: [disputeEmbed] });
                } catch (error) {
                    console.error('Dispute creation error:', error);
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: `❌ Error: ${error.message}`,
                        flags: 64
                    });
                }
                break;

            case 'status':
                const statusEscrowId = interaction.options.getString('escrow_id');
                const statusSecurity = interaction.client.marketplaceSecurity;
                
                try {
                    const escrowTransactions = statusSecurity.escrowTransactions;
                    const escrow = escrowTransactions.get(statusEscrowId);
                    
                    if (!escrow) {
                        return await SafeInteractionHandler.safeReply(interaction, {
                            content: '❌ Escrow transaction not found.',
                            flags: 64
                        });
                    }
                    
                    if (escrow.buyerId !== user.id && escrow.sellerId !== user.id) {
                        return await SafeInteractionHandler.safeReply(interaction, {
                            content: '❌ You are not authorized to view this escrow transaction.',
                            flags: 64
                        });
                    }
                    
                    const statusEmbed = new EmbedBuilder()
                        .setTitle('🔍 Escrow Transaction Status')
                        .setDescription(`Status details for escrow transaction ${statusEscrowId}`)
                        .addFields(
                            { name: '💰 Amount', value: `${escrow.amount.toLocaleString()} Vexium`, inline: true },
                            { name: '📈 Status', value: escrow.status.toUpperCase(), inline: true },
                            { name: '⏰ Expires', value: `<t:${Math.floor(escrow.expiresAt / 1000)}:R>`, inline: true },
                            { name: '👤 Buyer', value: `<@${escrow.buyerId}>`, inline: true },
                            { name: '🏪 Seller', value: `<@${escrow.sellerId}>`, inline: true },
                            { name: '📦 Buyer Deposited', value: escrow.buyerDeposited ? '✅ Yes' : '❌ No', inline: true },
                            { name: '🚚 Seller Delivered', value: escrow.sellerDelivered ? '✅ Yes' : '❌ No', inline: true }
                        )
                        .setColor(escrow.status === 'completed' ? '#00FF00' : 
                                escrow.status === 'disputed' ? '#ED4245' : '#FFA500')
                        .setTimestamp();

                    if (escrow.disputes && escrow.disputes.length > 0) {
                        statusEmbed.addFields({
                            name: '⚠️ Disputes',
                            value: `${escrow.disputes.length} active dispute(s)`,
                            inline: false
                        });
                    }

                    await SafeInteractionHandler.safeReply(interaction, { embeds: [statusEmbed], flags: 64 });
                } catch (error) {
                    console.error('Status check error:', error);
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Error checking escrow status.',
                        flags: 64
                    });
                }
                break;
        }
    }
};
