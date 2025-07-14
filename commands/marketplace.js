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

                // Process the purchase using real tokens
                const transfer = await tokenManager.transferTokens(
                    interaction.user.id,
                    buyListing.sellerId,
                    purchasePrice,
                    `Purchase of ${buyListing.itemName}`
                );

                if (!transfer.success) {
                    return await interaction.reply({
                        content: `❌ Purchase failed: ${transfer.error}`,
                        ephemeral: true
                    });
                }

                await storage.updateMarketplaceListing(listingId, {
                    status: 'sold'
                });

                const purchaseEmbed = new EmbedBuilder()
                    .setTitle('✅ Purchase Successful')
                    .setDescription(`You have successfully purchased **${buyListing.itemName}**!`)
                    .addFields(
                        { name: 'Price Paid', value: `${purchasePrice} Vexium`, inline: true },
                        { name: 'Your New Balance', value: `${transfer.senderBalance.toFixed(2)} Vexium`, inline: true }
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
        }
    }
};
