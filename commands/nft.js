const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require("../utils/safeInteraction");

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nft')
        .setDescription('NFT management commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('create-collection')
                .setDescription('Create a new NFT collection')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Collection name')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('symbol')
                        .setDescription('Collection symbol (e.g., VEXIUM)')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('Collection description')
                        .setRequired(true)
                )
                .addAttachmentOption(option =>
                    option.setName('image')
                        .setDescription('Collection image')
                        .setRequired(true)
                )
                .addIntegerOption(option =>
                    option.setName('max-supply')
                        .setDescription('Maximum supply (optional)')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('mint')
                .setDescription('Mint a new NFT')
                .addIntegerOption(option =>
                    option.setName('collection-id')
                        .setDescription('Collection ID')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('NFT name')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('description')
                        .setDescription('NFT description')
                        .setRequired(true)
                )
                .addAttachmentOption(option =>
                    option.setName('image')
                        .setDescription('NFT image')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('attributes')
                        .setDescription('Attributes (JSON format: [{"trait_type":"Color","value":"Blue"}])')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('collection')
                .setDescription('View NFT collections')
                .addIntegerOption(option =>
                    option.setName('id')
                        .setDescription('Collection ID (optional)')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('inventory')
                .setDescription('View your NFT inventory')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to view inventory of')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('marketplace')
                .setDescription('Browse NFT marketplace')
                .addIntegerOption(option =>
                    option.setName('page')
                        .setDescription('Page number')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('sell')
                .setDescription('List an NFT for sale')
                .addIntegerOption(option =>
                    option.setName('nft-id')
                        .setDescription('NFT ID')
                        .setRequired(true)
                )
                .addNumberOption(option =>
                    option.setName('price')
                        .setDescription('Price in VXM')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option.setName('currency')
                        .setDescription('Currency (VXM or SOL)')
                        .setRequired(false)
                        .addChoices(
                            { name: 'VXM', value: 'VXM' },
                            { name: 'SOL', value: 'SOL' }
                        )
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('buy')
                .setDescription('Buy an NFT from marketplace')
                .addIntegerOption(option =>
                    option.setName('listing-id')
                        .setDescription('Listing ID')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('transfer')
                .setDescription('Transfer an NFT to another user')
                .addIntegerOption(option =>
                    option.setName('nft-id')
                        .setDescription('NFT ID')
                        .setRequired(true)
                )
                .addUserOption(option =>
                    option.setName('recipient')
                        .setDescription('Recipient user')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('info')
                .setDescription('Get detailed information about an NFT')
                .addIntegerOption(option =>
                    option.setName('nft-id')
                        .setDescription('NFT ID')
                        .setRequired(true)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        // Check if user exists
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
            case 'create-collection':
                await handleCreateCollection(interaction, user);
                break;
            case 'mint':
                await handleMintNFT(interaction, user);
                break;
            case 'collection':
                await handleViewCollection(interaction, user);
                break;
            case 'inventory':
                await handleViewInventory(interaction, user);
                break;
            case 'marketplace':
                await handleMarketplace(interaction, user);
                break;
            case 'sell':
                await handleSellNFT(interaction, user);
                break;
            case 'buy':
                await handleBuyNFT(interaction, user);
                break;
            case 'transfer':
                await handleTransferNFT(interaction, user);
                break;
            case 'info':
                await handleNFTInfo(interaction, user);
                break;
            default:
                await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Unknown subcommand.',
                    ephemeral: true
                });
        }
    }
};

async function handleCreateCollection(interaction, user) {
    try {
        const name = interaction.options.getString('name');
        const symbol = interaction.options.getString('symbol');
        const description = interaction.options.getString('description');
        const maxSupply = interaction.options.getInteger('max-supply');
        const imageAttachment = interaction.options.getAttachment('image');

        // Validate image
        if (!imageAttachment.contentType?.startsWith('image/')) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please upload a valid image file.',
                ephemeral: true
            });
        }

        await interaction.deferReply();

        // Check if collection with same symbol exists
        const existingCollection = await storage.getNftCollectionBySymbol(symbol);
        if (existingCollection) {
            return await interaction.followUp({
                content: '❌ A collection with this symbol already exists.',
                ephemeral: true
            });
        }

        // Download and process image
        const axios = require('axios');
        const response = await axios.get(imageAttachment.url, { responseType: 'arraybuffer' });
        const imageBuffer = Buffer.from(response.data);

        // Create collection using NFT handler
        const nftHandler = interaction.client.nftHandler;
        const result = await nftHandler.createCollection(
            interaction.user.id,
            name,
            symbol,
            description,
            imageBuffer,
            maxSupply
        );

        if (result.success) {
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ Collection Created Successfully')
                .setDescription(`**${name}** collection has been created!`)
                .addFields(
                    { name: '🏷️ Name', value: name, inline: true },
                    { name: '🔤 Symbol', value: symbol, inline: true },
                    { name: '📊 Max Supply', value: maxSupply ? maxSupply.toString() : 'Unlimited', inline: true },
                    { name: '🔗 Mint Address', value: `\`${result.mintAddress}\``, inline: false },
                    { name: '📝 Description', value: description, inline: false }
                )
                .setImage(result.collection.imageUrl)
                .setColor('#9945ff')
                .setTimestamp();

            await interaction.followUp({ embeds: [successEmbed] });
        } else {
            await interaction.followUp({
                content: `❌ Error creating collection: ${result.error}`,
                ephemeral: true
            });
        }

    } catch (error) {
        console.error('Error in create-collection command:', error);
        await interaction.followUp({
            content: '❌ An error occurred while creating the collection.',
            ephemeral: true
        });
    }
}

async function handleMintNFT(interaction, user) {
    try {
        const collectionId = interaction.options.getInteger('collection-id');
        const name = interaction.options.getString('name');
        const description = interaction.options.getString('description');
        const imageAttachment = interaction.options.getAttachment('image');
        const attributesString = interaction.options.getString('attributes');

        // Validate image
        if (!imageAttachment.contentType?.startsWith('image/')) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please upload a valid image file.',
                ephemeral: true
            });
        }

        await interaction.deferReply();

        // Parse attributes
        let attributes = [];
        if (attributesString) {
            try {
                attributes = JSON.parse(attributesString);
                if (!Array.isArray(attributes)) {
                    throw new Error('Attributes must be an array');
                }
            } catch (error) {
                return await interaction.followUp({
                    content: '❌ Invalid attributes format. Use JSON array format: [{"trait_type":"Color","value":"Blue"}]',
                    ephemeral: true
                });
            }
        }

        // Download and process image
        const axios = require('axios');
        const response = await axios.get(imageAttachment.url, { responseType: 'arraybuffer' });
        const imageBuffer = Buffer.from(response.data);

        // Mint NFT using NFT handler
        const nftHandler = interaction.client.nftHandler;
        const result = await nftHandler.mintNFT(
            interaction.user.id,
            collectionId,
            name,
            description,
            imageBuffer,
            attributes
        );

        if (result.success) {
            const successEmbed = new EmbedBuilder()
                .setTitle('✅ NFT Minted Successfully')
                .setDescription(`**${name}** has been minted!`)
                .addFields(
                    { name: '🏷️ Name', value: name, inline: true },
                    { name: '🎭 Rarity', value: result.nft.rarity, inline: true },
                    { name: '🆔 NFT ID', value: result.nft.id.toString(), inline: true },
                    { name: '🔗 Mint Address', value: `\`${result.mintAddress}\``, inline: false },
                    { name: '📝 Description', value: description, inline: false }
                )
                .setImage(result.nft.imageUrl)
                .setColor('#9945ff')
                .setTimestamp();

            if (attributes.length > 0) {
                const attributeText = attributes.map(attr => `**${attr.trait_type}**: ${attr.value}`).join('\n');
                successEmbed.addFields({ name: '🎨 Attributes', value: attributeText, inline: false });
            }

            await interaction.followUp({ embeds: [successEmbed] });
        } else {
            await interaction.followUp({
                content: `❌ Error minting NFT: ${result.error}`,
                ephemeral: true
            });
        }

    } catch (error) {
        console.error('Error in mint command:', error);
        await interaction.followUp({
            content: '❌ An error occurred while minting the NFT.',
            ephemeral: true
        });
    }
}

async function handleViewCollection(interaction, user) {
    try {
        const collectionId = interaction.options.getInteger('id');

        if (collectionId) {
            // Show specific collection
            const collection = await storage.getNftCollection(collectionId);
            if (!collection) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Collection not found.',
                    ephemeral: true
                });
            }

            const creator = await storage.getUser(collection.creatorId);
            const nfts = await storage.getCollectionNfts(collectionId);

            const embed = new EmbedBuilder()
                .setTitle(`📚 ${collection.name}`)
                .setDescription(collection.description || 'No description provided')
                .addFields(
                    { name: '🔤 Symbol', value: collection.symbol, inline: true },
                    { name: '👤 Creator', value: creator ? creator.username : 'Unknown', inline: true },
                    { name: '📊 Supply', value: `${collection.currentSupply}${collection.maxSupply ? `/${collection.maxSupply}` : ''}`, inline: true },
                    { name: '💰 Royalty', value: `${collection.royaltyPercentage}%`, inline: true },
                    { name: '📈 Status', value: collection.status, inline: true },
                    { name: '🎨 NFTs', value: nfts.length.toString(), inline: true }
                )
                .setImage(collection.imageUrl)
                .setColor('#9945ff')
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        } else {
            // Show all collections
            const collections = await storage.getAllNftCollections();
            
            if (collections.length === 0) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '📚 No NFT collections found. Create one with `/nft create-collection`!',
                    ephemeral: true
                });
            }

            const embed = new EmbedBuilder()
                .setTitle('📚 NFT Collections')
                .setDescription('Here are all available NFT collections:')
                .setColor('#9945ff')
                .setTimestamp();

            collections.slice(0, 10).forEach(collection => {
                embed.addFields({
                    name: `${collection.name} (${collection.symbol})`,
                    value: `ID: ${collection.id} • Supply: ${collection.currentSupply}${collection.maxSupply ? `/${collection.maxSupply}` : ''} • Status: ${collection.status}`,
                    inline: false
                });
            });

            if (collections.length > 10) {
                embed.setFooter({ text: `Showing first 10 of ${collections.length} collections` });
            }

            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        }

    } catch (error) {
        console.error('Error in collection command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while fetching collection information.',
            ephemeral: true
        });
    }
}

async function handleViewInventory(interaction, user) {
    try {
        const targetUser = interaction.options.getUser('user') || interaction.user;
        const dbUser = await storage.getUserByDiscordId(targetUser.id);
        
        if (!dbUser) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ User not found in the database.',
                ephemeral: true
            });
        }

        const nfts = await storage.getUserNfts(dbUser.id);

        if (nfts.length === 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `🎨 ${targetUser.id === interaction.user.id ? 'You don\'t' : `${targetUser.username} doesn't`} have any NFTs yet.`,
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle(`🎨 ${targetUser.username}'s NFT Inventory`)
            .setDescription(`Total NFTs: ${nfts.length}`)
            .setThumbnail(targetUser.displayAvatarURL())
            .setColor('#9945ff')
            .setTimestamp();

        nfts.slice(0, 10).forEach(nft => {
            embed.addFields({
                name: `${nft.name} (ID: ${nft.id})`,
                value: `Rarity: ${nft.rarity} • Status: ${nft.status}`,
                inline: true
            });
        });

        if (nfts.length > 10) {
            embed.setFooter({ text: `Showing first 10 of ${nfts.length} NFTs` });
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });

    } catch (error) {
        console.error('Error in inventory command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while fetching inventory.',
            ephemeral: true
        });
    }
}

async function handleMarketplace(interaction, user) {
    try {
        const page = interaction.options.getInteger('page') || 1;
        const limit = 10;
        const offset = (page - 1) * limit;

        const listings = await storage.getNftMarketplaceListings(limit, offset);

        if (listings.length === 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '🛒 No NFTs are currently listed for sale.',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle('🛒 NFT Marketplace')
            .setDescription(`Page ${page} • ${listings.length} listings`)
            .setColor('#9945ff')
            .setTimestamp();

        for (const listing of listings) {
            const nft = await storage.getNft(listing.nftId);
            const seller = await storage.getUser(listing.sellerId);

            if (nft && seller) {
                embed.addFields({
                    name: `${nft.name} (Listing ID: ${listing.id})`,
                    value: `💰 Price: ${listing.price} ${listing.currency}\n👤 Seller: ${seller.username}\n🎭 Rarity: ${nft.rarity}`,
                    inline: true
                });
            }
        }

        // Add navigation buttons
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`nft_marketplace_prev_${page}`)
                    .setLabel('Previous')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⬅️')
                    .setDisabled(page === 1),
                new ButtonBuilder()
                    .setCustomId(`nft_marketplace_next_${page}`)
                    .setLabel('Next')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('➡️')
                    .setDisabled(listings.length < limit)
            );

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], components: [row] });

    } catch (error) {
        console.error('Error in marketplace command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while fetching marketplace listings.',
            ephemeral: true
        });
    }
}

async function handleSellNFT(interaction, user) {
    try {
        const nftId = interaction.options.getInteger('nft-id');
        const price = interaction.options.getNumber('price');
        const currency = interaction.options.getString('currency') || 'VXM';

        const nftHandler = interaction.client.nftHandler;
        const result = await nftHandler.listNFTForSale(interaction.user.id, nftId, price, currency);

        if (result.success) {
            const embed = new EmbedBuilder()
                .setTitle('✅ NFT Listed Successfully')
                .setDescription(result.message)
                .addFields(
                    { name: '🆔 Listing ID', value: result.listing.id.toString(), inline: true },
                    { name: '💰 Price', value: `${price} ${currency}`, inline: true },
                    { name: '📅 Listed', value: new Date().toLocaleString(), inline: true }
                )
                .setColor('#00ff00')
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        } else {
            await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Error listing NFT: ${result.error}`,
                ephemeral: true
            });
        }

    } catch (error) {
        console.error('Error in sell command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while listing the NFT.',
            ephemeral: true
        });
    }
}

async function handleBuyNFT(interaction, user) {
    try {
        const listingId = interaction.options.getInteger('listing-id');

        const nftHandler = interaction.client.nftHandler;
        const result = await nftHandler.buyNFT(interaction.user.id, listingId);

        if (result.success) {
            const embed = new EmbedBuilder()
                .setTitle('✅ NFT Purchased Successfully')
                .setDescription(result.message)
                .setColor('#00ff00')
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        } else {
            await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Error purchasing NFT: ${result.error}`,
                ephemeral: true
            });
        }

    } catch (error) {
        console.error('Error in buy command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while purchasing the NFT.',
            ephemeral: true
        });
    }
}

async function handleTransferNFT(interaction, user) {
    try {
        const nftId = interaction.options.getInteger('nft-id');
        const recipient = interaction.options.getUser('recipient');

        const nftHandler = interaction.client.nftHandler;
        const result = await nftHandler.transferNFT(interaction.user.id, recipient.id, nftId);

        if (result.success) {
            const embed = new EmbedBuilder()
                .setTitle('✅ NFT Transferred Successfully')
                .setDescription(result.message)
                .addFields(
                    { name: '📤 From', value: interaction.user.username, inline: true },
                    { name: '📥 To', value: recipient.username, inline: true },
                    { name: '🆔 NFT ID', value: nftId.toString(), inline: true }
                )
                .setColor('#00ff00')
                .setTimestamp();

            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        } else {
            await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Error transferring NFT: ${result.error}`,
                ephemeral: true
            });
        }

    } catch (error) {
        console.error('Error in transfer command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while transferring the NFT.',
            ephemeral: true
        });
    }
}

async function handleNFTInfo(interaction, user) {
    try {
        const nftId = interaction.options.getInteger('nft-id');
        const nft = await storage.getNft(nftId);

        if (!nft) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ NFT not found.',
                ephemeral: true
            });
        }

        const collection = await storage.getNftCollection(nft.collectionId);
        const owner = await storage.getUser(nft.ownerId);
        const transfers = await storage.getNftTransfers(nftId);

        const embed = new EmbedBuilder()
            .setTitle(`🎨 ${nft.name}`)
            .setDescription(nft.description || 'No description provided')
            .addFields(
                { name: '🆔 ID', value: nft.id.toString(), inline: true },
                { name: '👤 Owner', value: owner ? owner.username : 'Unknown', inline: true },
                { name: '🎭 Rarity', value: nft.rarity, inline: true },
                { name: '📚 Collection', value: collection ? collection.name : 'Unknown', inline: true },
                { name: '📈 Status', value: nft.status, inline: true },
                { name: '🔄 Transfers', value: transfers.length.toString(), inline: true },
                { name: '🔗 Mint Address', value: `\`${nft.mintAddress}\``, inline: false }
            )
            .setImage(nft.imageUrl)
            .setColor('#9945ff')
            .setTimestamp();

        if (nft.attributes) {
            try {
                const attributes = JSON.parse(nft.attributes);
                if (attributes.length > 0) {
                    const attributeText = attributes.map(attr => `**${attr.trait_type}**: ${attr.value}`).join('\n');
                    embed.addFields({ name: '🎨 Attributes', value: attributeText, inline: false });
                }
            } catch (error) {
                console.error('Error parsing attributes:', error);
            }
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });

    } catch (error) {
        console.error('Error in info command:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while fetching NFT information.',
            ephemeral: true
        });
    }
}