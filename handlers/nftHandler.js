const { storage } = require('../server/storage');
const { Connection, PublicKey, Keypair } = require('@solana/web3.js');
const axios = require('axios');
const crypto = require('crypto');

class NFTHandler {
    constructor(client) {
        this.client = client;
        this.connection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com');
        console.log('✅ NFT Handler initialized successfully');
    }

    // Generate a mock mint address for development
    generateMintAddress() {
        const keypair = Keypair.generate();
        return keypair.publicKey.toString();
    }

    // Simulate uploading to IPFS/Arweave
    async uploadToIPFS(buffer, filename) {
        // In a real implementation, this would upload to IPFS/Arweave
        // For now, we'll generate a mock URI
        const hash = crypto.createHash('sha256').update(buffer).digest('hex');
        return `https://ipfs.io/ipfs/${hash}`;
    }

    async uploadMetadata(metadata) {
        // In a real implementation, this would upload JSON metadata to IPFS
        const hash = crypto.createHash('sha256').update(JSON.stringify(metadata)).digest('hex');
        return `https://ipfs.io/ipfs/${hash}`;
    }

    // Collection Management
    async createCollection(userId, name, symbol, description, imageBuffer, maxSupply = null) {
        try {
            const user = await storage.getUserByDiscordId(userId);
            if (!user) {
                throw new Error('User not found');
            }

            // Upload image to IPFS (simulated)
            const imageUri = await this.uploadToIPFS(imageBuffer, 'collection.png');

            // Create metadata
            const metadata = {
                name,
                symbol,
                description,
                image: imageUri,
                external_url: `https://vexium.xyz/collections/${symbol}`,
                seller_fee_basis_points: 500, // 5% royalty
                attributes: [
                    {
                        trait_type: 'Collection Type',
                        value: 'Vexium NFT'
                    }
                ]
            };

            const metadataUri = await this.uploadMetadata(metadata);

            // Generate a mock mint address for the collection
            const mintAddress = this.generateMintAddress();

            // Save collection to database
            const collectionData = await storage.createNftCollection({
                creatorId: user.id,
                name,
                symbol,
                description,
                imageUrl: imageUri,
                mintAddress: collectionSigner.publicKey.toString(),
                maxSupply,
                royaltyPercentage: '5.00'
            });

            return {
                success: true,
                collection: collectionData,
                mintAddress: mintAddress,
                metadataUri
            };

        } catch (error) {
            console.error('Error creating collection:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // NFT Minting
    async mintNFT(userId, collectionId, name, description, imageBuffer, attributes = []) {
        try {
            const user = await storage.getUserByDiscordId(userId);
            if (!user) {
                throw new Error('User not found');
            }

            const collection = await storage.getNftCollection(collectionId);
            if (!collection) {
                throw new Error('Collection not found');
            }

            // Check if user owns the collection
            if (collection.creatorId !== user.id) {
                throw new Error('You do not own this collection');
            }

            // Check max supply
            if (collection.maxSupply && collection.currentSupply >= collection.maxSupply) {
                throw new Error('Collection has reached maximum supply');
            }

            // Upload image to IPFS (simulated)
            const imageUri = await this.uploadToIPFS(imageBuffer, 'nft.png');

            // Create metadata
            const metadata = {
                name,
                description,
                image: imageUri,
                external_url: `https://vexium.xyz/nft/${name}`,
                attributes: attributes.map(attr => ({
                    trait_type: attr.trait_type,
                    value: attr.value
                })),
                collection: {
                    name: collection.name,
                    family: collection.symbol
                }
            };

            const metadataUri = await this.uploadMetadata(metadata);

            // Generate a mock mint address for the NFT
            const mintAddress = this.generateMintAddress();

            // Calculate rarity based on attributes
            const rarity = this.calculateRarity(attributes);

            // Save NFT to database
            const nftData = await storage.createNft({
                collectionId,
                ownerId: user.id,
                mintAddress: mintAddress,
                name,
                description,
                imageUrl: imageUri,
                metadataUri,
                attributes: JSON.stringify(attributes),
                rarity
            });

            // Update collection supply
            await storage.updateNftCollection(collectionId, {
                currentSupply: collection.currentSupply + 1
            });

            // Record transfer (mint)
            await storage.createNftTransfer({
                nftId: nftData.id,
                fromUserId: null,
                toUserId: user.id,
                transactionHash: null,
                transferType: 'mint'
            });

            return {
                success: true,
                nft: nftData,
                mintAddress: mintAddress,
                metadataUri
            };

        } catch (error) {
            console.error('Error minting NFT:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // NFT Transfer
    async transferNFT(fromUserId, toUserId, nftId) {
        try {
            const fromUser = await storage.getUserByDiscordId(fromUserId);
            const toUser = await storage.getUserByDiscordId(toUserId);
            const nft = await storage.getNft(nftId);

            if (!fromUser || !toUser || !nft) {
                throw new Error('User or NFT not found');
            }

            if (nft.ownerId !== fromUser.id) {
                throw new Error('You do not own this NFT');
            }

            // Update NFT ownership
            await storage.updateNft(nftId, {
                ownerId: toUser.id,
                status: 'transferred'
            });

            // Record transfer
            await storage.createNftTransfer({
                nftId,
                fromUserId: fromUser.id,
                toUserId: toUser.id,
                transferType: 'transfer'
            });

            return {
                success: true,
                message: `NFT ${nft.name} transferred successfully`
            };

        } catch (error) {
            console.error('Error transferring NFT:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // NFT Marketplace
    async listNFTForSale(userId, nftId, price, currency = 'VXM', isAuction = false, auctionDuration = null) {
        try {
            const user = await storage.getUserByDiscordId(userId);
            const nft = await storage.getNft(nftId);

            if (!user || !nft) {
                throw new Error('User or NFT not found');
            }

            if (nft.ownerId !== user.id) {
                throw new Error('You do not own this NFT');
            }

            // Check if NFT is already listed
            const existingListing = await storage.getActiveNftListingByNftId(nftId);
            if (existingListing) {
                throw new Error('NFT is already listed for sale');
            }

            const listingData = {
                nftId,
                sellerId: user.id,
                price,
                currency,
                isAuction,
                auctionEndTime: isAuction && auctionDuration ? 
                    new Date(Date.now() + auctionDuration * 60 * 60 * 1000) : null
            };

            const listing = await storage.createNftMarketplaceListing(listingData);

            return {
                success: true,
                listing,
                message: `NFT ${nft.name} listed for ${price} ${currency}`
            };

        } catch (error) {
            console.error('Error listing NFT:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async buyNFT(buyerId, listingId) {
        try {
            const buyer = await storage.getUserByDiscordId(buyerId);
            const listing = await storage.getNftMarketplaceListing(listingId);

            if (!buyer || !listing) {
                throw new Error('Buyer or listing not found');
            }

            if (listing.sellerId === buyer.id) {
                throw new Error('You cannot buy your own NFT');
            }

            const nft = await storage.getNft(listing.nftId);
            if (!nft) {
                throw new Error('NFT not found');
            }

            // Check buyer's balance
            const buyerWallet = await storage.getWallet(buyer.id);
            if (!buyerWallet || parseFloat(buyerWallet.balance) < parseFloat(listing.price)) {
                throw new Error('Insufficient funds');
            }

            // Process payment
            const seller = await storage.getUser(listing.sellerId);
            const sellerWallet = await storage.getWallet(seller.id);

            // Transfer funds
            await storage.updateWallet(buyer.id, {
                balance: (parseFloat(buyerWallet.balance) - parseFloat(listing.price)).toString()
            });

            await storage.updateWallet(seller.id, {
                balance: (parseFloat(sellerWallet.balance) + parseFloat(listing.price)).toString()
            });

            // Transfer NFT ownership
            await storage.updateNft(listing.nftId, {
                ownerId: buyer.id,
                status: 'sold'
            });

            // Update listing
            await storage.updateNftMarketplaceListing(listingId, {
                status: 'sold'
            });

            // Record transfer
            await storage.createNftTransfer({
                nftId: listing.nftId,
                fromUserId: seller.id,
                toUserId: buyer.id,
                price: listing.price,
                transferType: 'sale'
            });

            // Record transaction
            await storage.createTransaction({
                fromUserId: buyer.id,
                toUserId: seller.id,
                amount: listing.price,
                type: 'purchase',
                description: `Purchase of NFT: ${nft.name}`,
                status: 'completed'
            });

            return {
                success: true,
                message: `Successfully purchased ${nft.name} for ${listing.price} ${listing.currency}`
            };

        } catch (error) {
            console.error('Error buying NFT:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Utility functions
    calculateRarity(attributes) {
        if (!attributes || attributes.length === 0) return 'Common';
        
        const rarityScore = attributes.reduce((score, attr) => {
            // Simple rarity calculation based on attribute count
            switch (attr.trait_type.toLowerCase()) {
                case 'legendary':
                case 'mythic':
                    return score + 100;
                case 'epic':
                case 'rare':
                    return score + 50;
                case 'uncommon':
                    return score + 25;
                default:
                    return score + 10;
            }
        }, 0);

        if (rarityScore >= 100) return 'Legendary';
        if (rarityScore >= 75) return 'Epic';
        if (rarityScore >= 50) return 'Rare';
        if (rarityScore >= 25) return 'Uncommon';
        return 'Common';
    }

    async getUserNFTs(userId) {
        try {
            const user = await storage.getUserByDiscordId(userId);
            if (!user) {
                throw new Error('User not found');
            }

            const nfts = await storage.getUserNfts(user.id);
            return {
                success: true,
                nfts
            };

        } catch (error) {
            console.error('Error getting user NFTs:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getNFTMarketplace(page = 1, limit = 20) {
        try {
            const offset = (page - 1) * limit;
            const listings = await storage.getNftMarketplaceListings(limit, offset);
            
            return {
                success: true,
                listings,
                page,
                limit
            };

        } catch (error) {
            console.error('Error getting NFT marketplace:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    cleanup() {
        // Cleanup any pending operations
        console.log('NFT Handler cleanup completed');
    }
}

module.exports = NFTHandler;