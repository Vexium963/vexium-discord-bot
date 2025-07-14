const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');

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
            return await interaction.reply({
                content: '❌ Economy system is not enabled on this server.',
                ephemeral: true
            });
        }

        // Check if user has wallet for buy/bid commands
        const wallet = await storage.getWallet(user.id);
        if ((subcommand === 'buy' || subcommand === 'bid') && (!wallet || !wallet.isLinked)) {
            return await interaction.reply({
                content: '❌ You need to link your Phantom wallet first to buy items. Use `,linkwallet` to get started.',
                ephemeral: true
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
                    return await interaction.reply({
                        content: '❌ You need to create a wallet first. Please create a verification ticket.',
                        ephemeral: true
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

                await interaction.reply({ embeds: [listingEmbed] });
                break;

            case 'browse':
                const filterCategory = interaction.options.getString('category');
                const listings = await storage.getMarketplaceListings(10, 0);

                if (listings.length === 0) {
                    return await interaction.reply({
                        content: '📦 No items currently listed in the marketplace.',
                        ephemeral: true
                    });
                }

                const browseEmbed = new EmbedBuilder()
                    .setTitle('🛒 Marketplace Listings')
                    .setDescription('Browse available items and auctions')
                    .setColor('#0099ff')
                    .setTimestamp();

                for (const listing of listings.slice(0, 10)) {
                    const seller = await storage.getUser(listing.sellerId);
                    const typeEmoji = listing.isAuction ? '🔨' : '💰';
                    
                    browseEmbed.addFields({
                        name: `${typeEmoji} ${listing.itemName} (ID: ${listing.id})`,
                        value: `**Price:** ${listing.price} Vexium\n**Seller:** ${seller?.username || 'Unknown'}\n**Category:** ${listing.category}`,
                        inline: true
                    });
                }

                const browseRow = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('marketplace_prev')
                            .setLabel('Previous')
                            .setStyle(ButtonStyle.Secondary)
                            .setDisabled(true),
                        new ButtonBuilder()
                            .setCustomId('marketplace_next')
                            .setLabel('Next')
                            .setStyle(ButtonStyle.Secondary)
                            .setDisabled(listings.length < 10)
                    );

                await interaction.reply({ embeds: [browseEmbed], components: [browseRow] });
                break;

            case 'buy':
                const listingId = interaction.options.getInteger('listing_id');
                const buyListing = await storage.getMarketplaceListing(listingId);

                if (!buyListing) {
                    return await interaction.reply({
                        content: '❌ Listing not found.',
                        ephemeral: true
                    });
                }

                if (buyListing.status !== 'active') {
                    return await interaction.reply({
                        content: '❌ This listing is no longer active.',
                        ephemeral: true
                    });
                }

                if (buyListing.sellerId === user.id) {
                    return await interaction.reply({
                        content: '❌ You cannot buy your own listing.',
                        ephemeral: true
                    });
                }

                if (buyListing.isAuction) {
                    return await interaction.reply({
                        content: '❌ This is an auction. Use `/marketplace bid` instead.',
                        ephemeral: true
                    });
                }

                const buyerWallet = await storage.getWallet(user.id);
                if (!buyerWallet) {
                    return await interaction.reply({
                        content: '❌ You need to create a wallet first.',
                        ephemeral: true
                    });
                }

                const purchasePrice = parseFloat(buyListing.price);
                
                // Check if buyer has enough balance
                const balanceCheck = await tokenManager.hasBalance(interaction.user.id, purchasePrice);
                if (!balanceCheck.success || !balanceCheck.hasBalance) {
                    return await interaction.reply({
                        content: `❌ Insufficient balance. You need ${purchasePrice} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                        ephemeral: true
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

                        await interaction.reply({ embeds: [escrowEmbed] });
                        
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
                            return await interaction.reply({
                                content: `❌ Purchase failed: ${transfer.error}`,
                                ephemeral: true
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

                        await interaction.reply({ embeds: [purchaseEmbed] });
                    }
                } catch (error) {
                    console.error('Marketplace buy error:', error);
                    await interaction.reply({
                        content: '❌ An error occurred during the purchase. Please try again.',
                        ephemeral: true
                    });
                }
                break;

            case 'bid':
                const auctionId = interaction.options.getInteger('listing_id');
                const bidAmount = interaction.options.getNumber('amount');
                const auction = await storage.getMarketplaceListing(auctionId);

                if (!auction) {
                    return await interaction.reply({
                        content: '❌ Auction not found.',
                        ephemeral: true
                    });
                }

                if (!auction.isAuction) {
                    return await interaction.reply({
                        content: '❌ This is not an auction listing.',
                        ephemeral: true
                    });
                }

                if (auction.status !== 'active') {
                    return await interaction.reply({
                        content: '❌ This auction is no longer active.',
                        ephemeral: true
                    });
                }

                if (auction.sellerId === user.id) {
                    return await interaction.reply({
                        content: '❌ You cannot bid on your own auction.',
                        ephemeral: true
                    });
                }

                if (auction.auctionEndTime && new Date() > auction.auctionEndTime) {
                    return await interaction.reply({
                        content: '❌ This auction has already ended.',
                        ephemeral: true
                    });
                }

                const currentHighestBid = parseFloat(auction.highestBid || '0');
                const startingPrice = parseFloat(auction.price);
                const minimumBid = Math.max(currentHighestBid, startingPrice);

                if (bidAmount <= minimumBid) {
                    return await interaction.reply({
                        content: `❌ Your bid must be higher than ${minimumBid} Vexium.`,
                        ephemeral: true
                    });
                }

                const bidderWallet = await storage.getWallet(user.id);
                if (!bidderWallet) {
                    return await interaction.reply({
                        content: '❌ You need to create a wallet first.',
                        ephemeral: true
                    });
                }

                // Check if bidder has enough balance for the bid
                const bidBalanceCheck = await tokenManager.hasBalance(interaction.user.id, bidAmount);
                if (!bidBalanceCheck.success || !bidBalanceCheck.hasBalance) {
                    return await interaction.reply({
                        content: `❌ Insufficient balance. You need ${bidAmount} Vexium but only have ${bidBalanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                        ephemeral: true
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
                    return await interaction.reply({
                        content: `❌ Failed to reserve bid amount: ${bidReservation.error}`,
                        ephemeral: true
                    });
                }

                // If there was a previous highest bidder, refund their bid
                if (auction.highestBidderId && auction.highestBid && parseFloat(auction.highestBid) > 0) {
                    await tokenManager.addTokens(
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

                await interaction.reply({ embeds: [bidEmbed] });
                break;

            case 'view':
                const viewListingId = interaction.options.getInteger('listing_id');
                const viewListing = await storage.getMarketplaceListing(viewListingId);

                if (!viewListing) {
                    return await interaction.reply({
                        content: '❌ Listing not found.',
                        ephemeral: true
                    });
                }

                const seller = await storage.getUser(viewListing.sellerId);
                const viewEmbed = new EmbedBuilder()
                    .setTitle(`📦 ${viewListing.itemName}`)
                    .setDescription(viewListing.description || 'No description provided')
                    .addFields(
                        { name: 'Seller', value: seller?.username || 'Unknown', inline: true },
                        { name: 'Price', value: `${viewListing.price} Vexium`, inline: true },
                        { name: 'Category', value: viewListing.category, inline: true },
                        { name: 'Type', value: viewListing.isAuction ? 'Auction' : 'Buy Now', inline: true },
                        { name: 'Status', value: viewListing.status, inline: true }
                    )
                    .setColor('#0099ff')
                    .setTimestamp();

                if (viewListing.isAuction) {
                    viewEmbed.addFields(
                        { name: 'Highest Bid', value: `${viewListing.highestBid || '0'} Vexium`, inline: true },
                        { name: 'Auction Ends', value: `<t:${Math.floor(viewListing.auctionEndTime.getTime() / 1000)}:R>`, inline: true }
                    );
                }

                const viewRow = new ActionRowBuilder();
                
                if (viewListing.status === 'active' && viewListing.sellerId !== user.id) {
                    if (viewListing.isAuction) {
                        viewRow.addComponents(
                            new ButtonBuilder()
                                .setCustomId(`bid_${viewListingId}`)
                                .setLabel('Place Bid')
                                .setStyle(ButtonStyle.Primary)
                                .setEmoji('🔨')
                        );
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

                await interaction.reply({ 
                    embeds: [viewEmbed], 
                    components: viewRow.components.length > 0 ? [viewRow] : [] 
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

                await interaction.reply({ embeds: [myListingsEmbed], ephemeral: true });
                break;

            case 'confirm':
                const confirmEscrowId = interaction.options.getString('escrow_id');
                const security = interaction.client.marketplaceSecurity;
                
                try {
                    const escrow = await security.completeEscrowTransaction(confirmEscrowId, user.id);
                    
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

                        await interaction.reply({ embeds: [confirmEmbed] });
                        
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

                        await interaction.reply({ embeds: [completedEmbed] });
                    }
                } catch (error) {
                    console.error('Confirm delivery error:', error);
                    await interaction.reply({
                        content: `❌ Error: ${error.message}`,
                        ephemeral: true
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

                    await interaction.reply({ embeds: [disputeEmbed] });
                } catch (error) {
                    console.error('Dispute creation error:', error);
                    await interaction.reply({
                        content: `❌ Error: ${error.message}`,
                        ephemeral: true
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
                        return await interaction.reply({
                            content: '❌ Escrow transaction not found.',
                            ephemeral: true
                        });
                    }
                    
                    if (escrow.buyerId !== user.id && escrow.sellerId !== user.id) {
                        return await interaction.reply({
                            content: '❌ You are not authorized to view this escrow transaction.',
                            ephemeral: true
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

                    await interaction.reply({ embeds: [statusEmbed], ephemeral: true });
                } catch (error) {
                    console.error('Status check error:', error);
                    await interaction.reply({
                        content: '❌ Error checking escrow status.',
                        ephemeral: true
                    });
                }
                break;
        }
    }
};
