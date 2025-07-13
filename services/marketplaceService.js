const { storage } = require('../server/storage');
const { calculateMarketplaceFees, calculateAuctionBid } = require('../utils/calculations');
const { validateMarketplaceListing } = require('../utils/validation');
const VexiumService = require('./vexiumService');

class MarketplaceService {
    constructor() {
        this.vexiumService = new VexiumService();
        this.activeAuctions = new Map();
        this.auctionTimers = new Map();
    }

    async createListing(sellerId, listingData) {
        try {
            // Validate listing data
            const validation = validateMarketplaceListing(listingData);
            if (!validation.isValid) {
                throw new Error(`Invalid listing data: ${validation.errors.join(', ')}`);
            }

            // Check if user exists and has wallet
            const seller = await storage.getUser(sellerId);
            if (!seller) {
                throw new Error('Seller not found');
            }

            const wallet = await storage.getWallet(sellerId);
            if (!wallet) {
                throw new Error('Seller wallet not found');
            }

            // Calculate fees
            const fees = calculateMarketplaceFees(parseFloat(listingData.price), listingData.isAuction);

            // Create listing
            const listing = await storage.createMarketplaceListing({
                sellerId,
                itemName: listingData.itemName,
                description: listingData.description || '',
                price: listingData.price.toString(),
                category: listingData.category || 'other',
                isAuction: listingData.isAuction || false,
                auctionEndTime: listingData.auctionEndTime || null,
                status: 'active',
                imageUrl: listingData.imageUrl || null
            });

            // If it's an auction, set up the timer
            if (listingData.isAuction && listingData.auctionEndTime) {
                this.scheduleAuctionEnd(listing.id, listingData.auctionEndTime);
            }

            return {
                success: true,
                listing,
                fees: fees
            };

        } catch (error) {
            console.error('Error creating marketplace listing:', error);
            throw error;
        }
    }

    async buyItem(buyerId, listingId) {
        try {
            const listing = await storage.getMarketplaceListing(listingId);
            if (!listing) {
                throw new Error('Listing not found');
            }

            if (listing.status !== 'active') {
                throw new Error('Listing is not active');
            }

            if (listing.isAuction) {
                throw new Error('Cannot buy auction items directly');
            }

            if (listing.sellerId === buyerId) {
                throw new Error('Cannot buy your own listing');
            }

            // Check buyer's wallet
            const buyer = await storage.getUser(buyerId);
            if (!buyer) {
                throw new Error('Buyer not found');
            }

            const buyerWallet = await storage.getWallet(buyerId);
            if (!buyerWallet) {
                throw new Error('Buyer wallet not found');
            }

            const price = parseFloat(listing.price);
            const buyerBalance = parseFloat(buyerWallet.vexiumBalance);

            if (buyerBalance < price) {
                throw new Error('Insufficient funds');
            }

            // Calculate fees
            const fees = calculateMarketplaceFees(price, false);

            // Process the purchase
            const transactionResult = await this.vexiumService.processTransaction(
                buyerId,
                listing.sellerId,
                fees.sellerReceives,
                'marketplace_purchase',
                `Purchase of ${listing.itemName}`
            );

            if (!transactionResult.success) {
                throw new Error('Transaction failed');
            }

            // Process marketplace fee
            await this.vexiumService.processPenalty(
                buyerId,
                fees.feeAmount,
                'marketplace_fee'
            );

            // Update listing status
            await storage.updateMarketplaceListing(listingId, {
                status: 'sold'
            });

            return {
                success: true,
                listing,
                transaction: transactionResult.transaction,
                fees: fees
            };

        } catch (error) {
            console.error('Error buying item:', error);
            throw error;
        }
    }

    async placeBid(bidderId, listingId, bidAmount) {
        try {
            const listing = await storage.getMarketplaceListing(listingId);
            if (!listing) {
                throw new Error('Listing not found');
            }

            if (listing.status !== 'active') {
                throw new Error('Auction is not active');
            }

            if (!listing.isAuction) {
                throw new Error('This is not an auction');
            }

            if (listing.sellerId === bidderId) {
                throw new Error('Cannot bid on your own auction');
            }

            if (new Date() > listing.auctionEndTime) {
                throw new Error('Auction has ended');
            }

            // Check bidder's wallet
            const bidder = await storage.getUser(bidderId);
            if (!bidder) {
                throw new Error('Bidder not found');
            }

            const bidderWallet = await storage.getWallet(bidderId);
            if (!bidderWallet) {
                throw new Error('Bidder wallet not found');
            }

            const bidderBalance = parseFloat(bidderWallet.vexiumBalance);
            if (bidderBalance < bidAmount) {
                throw new Error('Insufficient funds');
            }

            // Validate bid amount
            const currentHighestBid = parseFloat(listing.highestBid || '0');
            const startingPrice = parseFloat(listing.price);
            const minimumBid = Math.max(currentHighestBid, startingPrice);

            if (bidAmount <= minimumBid) {
                throw new Error(`Bid must be higher than ${minimumBid} Vexium`);
            }

            // Return funds to previous highest bidder
            if (listing.highestBidderId && listing.highestBidderId !== bidderId) {
                await this.vexiumService.processRewards(
                    listing.highestBidderId,
                    currentHighestBid,
                    'bid_refund'
                );
            }

            // Hold the bid amount
            await this.vexiumService.processPenalty(
                bidderId,
                bidAmount,
                'bid_hold'
            );

            // Update listing
            await storage.updateMarketplaceListing(listingId, {
                highestBid: bidAmount.toString(),
                highestBidderId: bidderId
            });

            return {
                success: true,
                listing: await storage.getMarketplaceListing(listingId),
                previousBid: currentHighestBid,
                newBid: bidAmount
            };

        } catch (error) {
            console.error('Error placing bid:', error);
            throw error;
        }
    }

    async endAuction(listingId) {
        try {
            const listing = await storage.getMarketplaceListing(listingId);
            if (!listing) {
                throw new Error('Listing not found');
            }

            if (!listing.isAuction) {
                throw new Error('This is not an auction');
            }

            if (listing.status !== 'active') {
                throw new Error('Auction is not active');
            }

            // Calculate fees
            const winningBid = parseFloat(listing.highestBid || '0');
            const fees = calculateMarketplaceFees(winningBid, true);

            if (listing.highestBidderId && winningBid > 0) {
                // Process sale to seller
                await this.vexiumService.processTransaction(
                    null,
                    listing.sellerId,
                    fees.sellerReceives,
                    'auction_sale',
                    `Auction sale of ${listing.itemName}`
                );

                // Process marketplace fee (already deducted from bidder)
                await this.vexiumService.processPenalty(
                    listing.highestBidderId,
                    fees.feeAmount,
                    'auction_fee'
                );

                // Update listing
                await storage.updateMarketplaceListing(listingId, {
                    status: 'sold'
                });
            } else {
                // No bids, auction failed
                await storage.updateMarketplaceListing(listingId, {
                    status: 'expired'
                });
            }

            // Clean up auction timers
            this.clearAuctionTimer(listingId);

            return {
                success: true,
                listing: await storage.getMarketplaceListing(listingId),
                winningBid: winningBid,
                winnerId: listing.highestBidderId
            };

        } catch (error) {
            console.error('Error ending auction:', error);
            throw error;
        }
    }

    async getListings(filters = {}, limit = 50, offset = 0) {
        try {
            let listings = await storage.getMarketplaceListings(limit, offset);

            // Apply filters
            if (filters.category) {
                listings = listings.filter(listing => listing.category === filters.category);
            }

            if (filters.isAuction !== undefined) {
                listings = listings.filter(listing => listing.isAuction === filters.isAuction);
            }

            if (filters.priceMin !== undefined) {
                listings = listings.filter(listing => parseFloat(listing.price) >= filters.priceMin);
            }

            if (filters.priceMax !== undefined) {
                listings = listings.filter(listing => parseFloat(listing.price) <= filters.priceMax);
            }

            if (filters.search) {
                const searchTerm = filters.search.toLowerCase();
                listings = listings.filter(listing => 
                    listing.itemName.toLowerCase().includes(searchTerm) ||
                    listing.description.toLowerCase().includes(searchTerm)
                );
            }

            // Enrich listings with seller information
            const enrichedListings = await Promise.all(
                listings.map(async (listing) => {
                    const seller = await storage.getUser(listing.sellerId);
                    return {
                        ...listing,
                        seller: seller ? {
                            id: seller.id,
                            username: seller.username,
                            avatarUrl: seller.avatarUrl
                        } : null
                    };
                })
            );

            return {
                success: true,
                listings: enrichedListings,
                total: listings.length,
                hasMore: listings.length === limit
            };

        } catch (error) {
            console.error('Error getting listings:', error);
            throw error;
        }
    }

    async getUserListings(userId, includeInactive = false) {
        try {
            // This would need a method in storage to get listings by seller
            // For now, get all listings and filter
            const allListings = await storage.getMarketplaceListings(1000, 0);
            let userListings = allListings.filter(listing => listing.sellerId === userId);

            if (!includeInactive) {
                userListings = userListings.filter(listing => listing.status === 'active');
            }

            return {
                success: true,
                listings: userListings
            };

        } catch (error) {
            console.error('Error getting user listings:', error);
            throw error;
        }
    }

    async removeListing(listingId, userId, isAdmin = false) {
        try {
            const listing = await storage.getMarketplaceListing(listingId);
            if (!listing) {
                throw new Error('Listing not found');
            }

            if (!isAdmin && listing.sellerId !== userId) {
                throw new Error('Not authorized to remove this listing');
            }

            // If it's an auction with bids, refund the highest bidder
            if (listing.isAuction && listing.highestBidderId && listing.highestBid) {
                await this.vexiumService.processRewards(
                    listing.highestBidderId,
                    parseFloat(listing.highestBid),
                    'bid_refund'
                );
            }

            // Update listing status
            await storage.updateMarketplaceListing(listingId, {
                status: isAdmin ? 'removed_by_admin' : 'removed_by_seller'
            });

            // Clean up auction timer if needed
            if (listing.isAuction) {
                this.clearAuctionTimer(listingId);
            }

            return {
                success: true,
                listing
            };

        } catch (error) {
            console.error('Error removing listing:', error);
            throw error;
        }
    }

    async getMarketplaceStats() {
        try {
            const allListings = await storage.getMarketplaceListings(10000, 0);
            
            const stats = {
                totalListings: allListings.length,
                activeListings: allListings.filter(l => l.status === 'active').length,
                soldListings: allListings.filter(l => l.status === 'sold').length,
                activeAuctions: allListings.filter(l => l.isAuction && l.status === 'active').length,
                totalVolume: allListings
                    .filter(l => l.status === 'sold')
                    .reduce((sum, l) => sum + parseFloat(l.price), 0),
                avgPrice: 0,
                categoryCounts: {},
                recentActivity: []
            };

            // Calculate average price
            const soldListings = allListings.filter(l => l.status === 'sold');
            if (soldListings.length > 0) {
                stats.avgPrice = stats.totalVolume / soldListings.length;
            }

            // Count by category
            allListings.forEach(listing => {
                stats.categoryCounts[listing.category] = (stats.categoryCounts[listing.category] || 0) + 1;
            });

            // Get recent activity (last 10 sold items)
            stats.recentActivity = allListings
                .filter(l => l.status === 'sold')
                .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
                .slice(0, 10);

            return {
                success: true,
                stats
            };

        } catch (error) {
            console.error('Error getting marketplace stats:', error);
            throw error;
        }
    }

    // Auction management
    scheduleAuctionEnd(listingId, endTime) {
        const timeUntilEnd = new Date(endTime).getTime() - Date.now();
        
        if (timeUntilEnd > 0) {
            const timer = setTimeout(() => {
                this.endAuction(listingId);
            }, timeUntilEnd);
            
            this.auctionTimers.set(listingId, timer);
        }
    }

    clearAuctionTimer(listingId) {
        const timer = this.auctionTimers.get(listingId);
        if (timer) {
            clearTimeout(timer);
            this.auctionTimers.delete(listingId);
        }
    }

    // Start auction monitoring
    startAuctionMonitoring() {
        setInterval(async () => {
            try {
                const activeAuctions = await storage.getMarketplaceListings(1000, 0);
                const expiredAuctions = activeAuctions.filter(listing => 
                    listing.isAuction && 
                    listing.status === 'active' && 
                    new Date() > listing.auctionEndTime
                );

                for (const auction of expiredAuctions) {
                    await this.endAuction(auction.id);
                }
            } catch (error) {
                console.error('Error monitoring auctions:', error);
            }
        }, 60000); // Check every minute
    }

    // Search functionality
    async searchListings(query, filters = {}) {
        try {
            const searchFilters = {
                ...filters,
                search: query
            };

            return await this.getListings(searchFilters);

        } catch (error) {
            console.error('Error searching listings:', error);
            throw error;
        }
    }

    // Featured listings
    async getFeaturedListings(limit = 10) {
        try {
            const allListings = await storage.getMarketplaceListings(100, 0);
            
            // Simple featured algorithm - highest priced active listings
            const featuredListings = allListings
                .filter(l => l.status === 'active')
                .sort((a, b) => parseFloat(b.price) - parseFloat(a.price))
                .slice(0, limit);

            return {
                success: true,
                listings: featuredListings
            };

        } catch (error) {
            console.error('Error getting featured listings:', error);
            throw error;
        }
    }
}

module.exports = MarketplaceService;
