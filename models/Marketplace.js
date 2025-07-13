const { storage } = require('../server/storage');
const { validateMarketplaceListing } = require('../utils/validation');
const { calculateMarketplaceFees } = require('../utils/calculations');

class Marketplace {
    constructor(data) {
        this.id = data.id;
        this.sellerId = data.sellerId;
        this.itemName = data.itemName;
        this.description = data.description;
        this.price = data.price;
        this.category = data.category;
        this.isAuction = data.isAuction;
        this.auctionEndTime = data.auctionEndTime;
        this.highestBid = data.highestBid;
        this.highestBidderId = data.highestBidderId;
        this.status = data.status;
        this.imageUrl = data.imageUrl;
        this.createdAt = data.createdAt;
        this.updatedAt = data.updatedAt;
    }

    static async findById(id) {
        try {
            const listingData = await storage.getMarketplaceListing(id);
            return listingData ? new Marketplace(listingData) : null;
        } catch (error) {
            console.error('Error finding marketplace listing by ID:', error);
            return null;
        }
    }

    static async findAll(limit = 50, offset = 0) {
        try {
            const listingsData = await storage.getMarketplaceListings(limit, offset);
            return listingsData.map(data => new Marketplace(data));
        } catch (error) {
            console.error('Error finding all marketplace listings:', error);
            return [];
        }
    }

    static async findBySellerId(sellerId) {
        try {
            const allListings = await storage.getMarketplaceListings(1000, 0);
            const sellerListings = allListings.filter(listing => listing.sellerId === sellerId);
            return sellerListings.map(data => new Marketplace(data));
        } catch (error) {
            console.error('Error finding listings by seller ID:', error);
            return [];
        }
    }

    static async findByCategory(category, limit = 50) {
        try {
            const allListings = await storage.getMarketplaceListings(limit * 2, 0);
            const categoryListings = allListings.filter(listing => listing.category === category);
            return categoryListings.slice(0, limit).map(data => new Marketplace(data));
        } catch (error) {
            console.error('Error finding listings by category:', error);
            return [];
        }
    }

    static async findActiveAuctions() {
        try {
            const allListings = await storage.getMarketplaceListings(1000, 0);
            const activeAuctions = allListings.filter(listing => 
                listing.isAuction && 
                listing.status === 'active' && 
                new Date(listing.auctionEndTime) > new Date()
            );
            return activeAuctions.map(data => new Marketplace(data));
        } catch (error) {
            console.error('Error finding active auctions:', error);
            return [];
        }
    }

    static async create(listingData) {
        try {
            // Validate listing data
            const validation = validateMarketplaceListing(listingData);
            if (!validation.isValid) {
                throw new Error(`Invalid listing data: ${validation.errors.join(', ')}`);
            }

            const createdListing = await storage.createMarketplaceListing(listingData);
            return new Marketplace(createdListing);
        } catch (error) {
            console.error('Error creating marketplace listing:', error);
            throw error;
        }
    }

    async update(updates) {
        try {
            const updatedListing = await storage.updateMarketplaceListing(this.id, updates);
            if (updatedListing) {
                // Update current instance
                Object.assign(this, updatedListing);
                return this;
            }
            return null;
        } catch (error) {
            console.error('Error updating marketplace listing:', error);
            throw error;
        }
    }

    async getSeller() {
        try {
            return await storage.getUser(this.sellerId);
        } catch (error) {
            console.error('Error getting seller:', error);
            return null;
        }
    }

    async getHighestBidder() {
        try {
            if (!this.highestBidderId) return null;
            return await storage.getUser(this.highestBidderId);
        } catch (error) {
            console.error('Error getting highest bidder:', error);
            return null;
        }
    }

    getPrice() {
        return parseFloat(this.price);
    }

    getCurrentBid() {
        return this.highestBid ? parseFloat(this.highestBid) : 0;
    }

    isActive() {
        return this.status === 'active';
    }

    isSold() {
        return this.status === 'sold';
    }

    isExpired() {
        return this.status === 'expired';
    }

    isAuctionExpired() {
        return this.isAuction && this.auctionEndTime && new Date() > new Date(this.auctionEndTime);
    }

    getTimeRemaining() {
        if (!this.isAuction || !this.auctionEndTime) return null;
        
        const endTime = new Date(this.auctionEndTime);
        const now = new Date();
        const timeRemaining = endTime.getTime() - now.getTime();
        
        if (timeRemaining <= 0) return null;
        
        const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
        const hours = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
        
        return { days, hours, minutes, totalMs: timeRemaining };
    }

    getFormattedTimeRemaining() {
        const timeRemaining = this.getTimeRemaining();
        if (!timeRemaining) return 'Auction ended';
        
        const { days, hours, minutes } = timeRemaining;
        
        if (days > 0) {
            return `${days}d ${hours}h ${minutes}m`;
        } else if (hours > 0) {
            return `${hours}h ${minutes}m`;
        } else {
            return `${minutes}m`;
        }
    }

    calculateFees() {
        const price = this.getPrice();
        return calculateMarketplaceFees(price, this.isAuction);
    }

    getMinimumBid() {
        if (!this.isAuction) return null;
        
        const currentBid = this.getCurrentBid();
        const startingPrice = this.getPrice();
        const minimumBid = Math.max(currentBid, startingPrice);
        
        return minimumBid + (minimumBid * 0.05); // 5% minimum increase
    }

    async placeBid(bidderId, amount) {
        try {
            if (!this.isAuction) {
                throw new Error('This is not an auction');
            }

            if (!this.isActive()) {
                throw new Error('Auction is not active');
            }

            if (this.isAuctionExpired()) {
                throw new Error('Auction has expired');
            }

            if (this.sellerId === bidderId) {
                throw new Error('Cannot bid on your own auction');
            }

            const minimumBid = this.getMinimumBid();
            if (amount < minimumBid) {
                throw new Error(`Bid must be at least ${minimumBid} VXM`);
            }

            // Update the listing with new bid
            await this.update({
                highestBid: amount.toString(),
                highestBidderId: bidderId
            });

            return {
                success: true,
                previousBid: this.getCurrentBid(),
                newBid: amount,
                timeRemaining: this.getTimeRemaining()
            };

        } catch (error) {
            console.error('Error placing bid:', error);
            throw error;
        }
    }

    async markAsSold() {
        try {
            return await this.update({ status: 'sold' });
        } catch (error) {
            console.error('Error marking as sold:', error);
            throw error;
        }
    }

    async markAsExpired() {
        try {
            return await this.update({ status: 'expired' });
        } catch (error) {
            console.error('Error marking as expired:', error);
            throw error;
        }
    }

    async markAsRemoved() {
        try {
            return await this.update({ status: 'removed' });
        } catch (error) {
            console.error('Error marking as removed:', error);
            throw error;
        }
    }

    getCategoryDisplay() {
        const categoryLabels = {
            'electronics': 'Electronics',
            'clothing': 'Clothing',
            'collectibles': 'Collectibles',
            'services': 'Services',
            'digital': 'Digital',
            'other': 'Other'
        };
        
        return categoryLabels[this.category] || 'Unknown';
    }

    getStatusDisplay() {
        const statusLabels = {
            'active': '🟢 Active',
            'sold': '✅ Sold',
            'expired': '⏰ Expired',
            'removed': '🗑️ Removed',
            'removed_by_admin': '🔨 Removed by Admin'
        };
        
        return statusLabels[this.status] || 'Unknown';
    }

    getTypeDisplay() {
        return this.isAuction ? '🔨 Auction' : '💰 Buy Now';
    }

    generateListingEmbed() {
        const embed = {
            title: this.itemName,
            description: this.description || 'No description provided',
            fields: [
                { name: 'Price', value: `${this.getPrice()} VXM`, inline: true },
                { name: 'Category', value: this.getCategoryDisplay(), inline: true },
                { name: 'Type', value: this.getTypeDisplay(), inline: true },
                { name: 'Status', value: this.getStatusDisplay(), inline: true }
            ],
            color: this.isActive() ? 0x00ff00 : 0xff0000,
            timestamp: new Date().toISOString()
        };

        if (this.isAuction) {
            embed.fields.push(
                { name: 'Current Bid', value: `${this.getCurrentBid()} VXM`, inline: true },
                { name: 'Time Remaining', value: this.getFormattedTimeRemaining(), inline: true }
            );
        }

        if (this.imageUrl) {
            embed.image = { url: this.imageUrl };
        }

        embed.footer = {
            text: `Listing ID: ${this.id}`
        };

        return embed;
    }

    toJSON() {
        return {
            id: this.id,
            sellerId: this.sellerId,
            itemName: this.itemName,
            description: this.description,
            price: this.price,
            category: this.category,
            isAuction: this.isAuction,
            auctionEndTime: this.auctionEndTime,
            highestBid: this.highestBid,
            highestBidderId: this.highestBidderId,
            status: this.status,
            imageUrl: this.imageUrl,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt
        };
    }

    toString() {
        return `Marketplace(${this.id}, ${this.itemName}, ${this.getPrice()} VXM, ${this.status})`;
    }
}

module.exports = Marketplace;
