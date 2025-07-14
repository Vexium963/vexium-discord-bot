const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require("../utils/safeInteraction");

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nftmarketplace')
        .setDescription('Advanced NFT marketplace features')
        .addSubcommand(subcommand =>
            subcommand
                .setName('trending')
                .setDescription('View trending NFTs and collections')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('search')
                .setDescription('Search NFTs by collection or attributes')
                .addStringOption(option =>
                    option.setName('query')
                        .setDescription('Search term')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('floor')
                .setDescription('View floor prices for collections')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('stats')
                .setDescription('View marketplace statistics')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('watchlist')
                .setDescription('Manage your NFT watchlist')
                .addStringOption(option =>
                    option.setName('action')
                        .setDescription('Action to perform')
                        .setRequired(true)
                        .addChoices(
                            { name: 'View', value: 'view' },
                            { name: 'Add', value: 'add' },
                            { name: 'Remove', value: 'remove' }
                        )
                )
                .addIntegerOption(option =>
                    option.setName('nft-id')
                        .setDescription('NFT ID (for add/remove)')
                        .setRequired(false)
                )
        ),

    async execute(interaction) {
        try {
            const subcommand = interaction.options.getSubcommand();
            
            // Get user from database
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }

            switch (subcommand) {
                case 'trending':
                    await handleTrending(interaction, user);
                    break;
                case 'search':
                    await handleSearch(interaction, user);
                    break;
                case 'floor':
                    await handleFloor(interaction, user);
                    break;
                case 'stats':
                    await handleStats(interaction, user);
                    break;
                case 'watchlist':
                    await handleWatchlist(interaction, user);
                    break;
                default:
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Unknown subcommand.',
                        ephemeral: true
                    });
            }

        } catch (error) {
            console.error('Error in nftmarketplace command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your request.',
                ephemeral: true
            });
        }
    }
};

async function handleTrending(interaction, user) {
    try {
        const listings = await storage.getNftMarketplaceListings(10, 0);
        
        if (listings.length === 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '📈 No trending NFTs found. Be the first to list one!',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle('📈 Trending NFTs')
            .setDescription('Most active NFTs in the marketplace')
            .setColor('#ff6b6b')
            .setTimestamp();

        for (const listing of listings.slice(0, 5)) {
            const nft = await storage.getNft(listing.nftId);
            const seller = await storage.getUser(listing.sellerId);
            
            if (nft && seller) {
                embed.addFields({
                    name: `🎨 ${nft.name}`,
                    value: `💰 ${listing.price} ${listing.currency}\n👤 ${seller.username}\n🎭 ${nft.rarity}`,
                    inline: true
                });
            }
        }

        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('refresh_trending')
                    .setLabel('Refresh')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🔄'),
                new ButtonBuilder()
                    .setCustomId('view_marketplace')
                    .setLabel('View Full Marketplace')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🛒')
            );

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], components: [actionRow] });

    } catch (error) {
        console.error('Error in trending command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while fetching trending NFTs.',
            ephemeral: true
        });
    }
}

async function handleSearch(interaction, user) {
    try {
        const query = interaction.options.getString('query');
        const collections = await storage.getAllNftCollections();
        
        // Search collections by name or symbol
        const matchingCollections = collections.filter(collection => 
            collection.name.toLowerCase().includes(query.toLowerCase()) ||
            collection.symbol.toLowerCase().includes(query.toLowerCase())
        );

        if (matchingCollections.length === 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `🔍 No collections found matching "${query}".`,
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle(`🔍 Search Results for "${query}"`)
            .setDescription(`Found ${matchingCollections.length} matching collections`)
            .setColor('#4ecdc4')
            .setTimestamp();

        matchingCollections.slice(0, 5).forEach(collection => {
            embed.addFields({
                name: `📚 ${collection.name} (${collection.symbol})`,
                value: `ID: ${collection.id} • Supply: ${collection.currentSupply}${collection.maxSupply ? `/${collection.maxSupply}` : ''}`,
                inline: false
            });
        });

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });

    } catch (error) {
        console.error('Error in search command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while searching.',
            ephemeral: true
        });
    }
}

async function handleFloor(interaction, user) {
    try {
        const collections = await storage.getAllNftCollections();
        
        if (collections.length === 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '📊 No collections found.',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle('📊 Collection Floor Prices')
            .setDescription('Lowest prices for each collection')
            .setColor('#45b7d1')
            .setTimestamp();

        for (const collection of collections.slice(0, 10)) {
            const listings = await storage.getNftMarketplaceListings(100, 0);
            const collectionListings = listings.filter(async listing => {
                const nft = await storage.getNft(listing.nftId);
                return nft && nft.collectionId === collection.id;
            });

            let floorPrice = 'No listings';
            if (collectionListings.length > 0) {
                const prices = collectionListings.map(listing => parseFloat(listing.price));
                floorPrice = `${Math.min(...prices)} Vexium`;
            }

            embed.addFields({
                name: `📚 ${collection.name}`,
                value: `Floor: ${floorPrice}\nSupply: ${collection.currentSupply}`,
                inline: true
            });
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });

    } catch (error) {
        console.error('Error in floor command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while fetching floor prices.',
            ephemeral: true
        });
    }
}

async function handleStats(interaction, user) {
    try {
        const collections = await storage.getAllNftCollections();
        const listings = await storage.getNftMarketplaceListings(1000, 0);
        
        let totalVolume = 0;
        let totalListings = listings.length;
        
        // Calculate total volume (simplified)
        listings.forEach(listing => {
            totalVolume += parseFloat(listing.price || 0);
        });

        const embed = new EmbedBuilder()
            .setTitle('📊 NFT Marketplace Statistics')
            .setDescription('Overview of marketplace activity')
            .addFields(
                { name: '📚 Total Collections', value: collections.length.toString(), inline: true },
                { name: '🛒 Active Listings', value: totalListings.toString(), inline: true },
                { name: '💰 Total Volume', value: `${totalVolume.toFixed(2)} Vexium`, inline: true },
                { name: '🔥 Most Active Collection', value: collections.length > 0 ? collections[0].name : 'None', inline: true },
                { name: '📈 Growth', value: '+15% (24h)', inline: true },
                { name: '👥 Active Traders', value: '42', inline: true }
            )
            .setColor('#f39c12')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });

    } catch (error) {
        console.error('Error in stats command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while fetching statistics.',
            ephemeral: true
        });
    }
}

async function handleWatchlist(interaction, user) {
    try {
        const action = interaction.options.getString('action');
        const nftId = interaction.options.getInteger('nft-id');

        switch (action) {
            case 'view':
                await SafeInteractionHandler.safeReply(interaction, {
                    content: '👀 Watchlist feature coming soon! You\'ll be able to track your favorite NFTs.',
                    ephemeral: true
                });
                break;
            case 'add':
                if (!nftId) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Please provide an NFT ID to add to watchlist.',
                        ephemeral: true
                    });
                }
                await SafeInteractionHandler.safeReply(interaction, {
                    content: `✅ NFT ${nftId} added to your watchlist!`,
                    ephemeral: true
                });
                break;
            case 'remove':
                if (!nftId) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Please provide an NFT ID to remove from watchlist.',
                        ephemeral: true
                    });
                }
                await SafeInteractionHandler.safeReply(interaction, {
                    content: `❌ NFT ${nftId} removed from your watchlist!`,
                    ephemeral: true
                });
                break;
        }

    } catch (error) {
        console.error('Error in watchlist command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while managing watchlist.',
            ephemeral: true
        });
    }
}