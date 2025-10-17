const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');
const { storage } = require('../server/storage');

// Helper function to convert USD to VXM
async function convertUSDtoVXM(usdAmount) {
    try {
        const priceService = require('../services/priceService');
        const vxmPriceUSD = await priceService.getVexiumPrice();
        
        if (vxmPriceUSD && vxmPriceUSD > 0) {
            return Math.ceil(usdAmount / vxmPriceUSD);
        }
        
        // Fallback: Use $0.001 per VXM
        return Math.ceil(usdAmount / 0.001);
    } catch (error) {
        console.error('Error converting USD to VXM:', error);
        return Math.ceil(usdAmount / 0.001);
    }
}

// Helper function to calculate total with fees (5% transaction fee)
function calculateWithFees(amount) {
    return Math.ceil(amount * 1.05); // 5% fee
}

// Pet Store Categories with decay modifiers
const PET_CATEGORIES = {
    dogs: {
        name: '🐕 Dogs',
        emoji: '🐕',
        description: 'Loyal companions that boost mental health',
        items: [
            { 
                name: 'Golden Retriever', 
                price: 150, 
                description: 'Friendly and loyal family companion', 
                emoji: '🦮',
                modifiers: { mental: -10, hygiene: 3 } // -10% mental decay, +3% hygiene decay
            },
            { 
                name: 'German Shepherd', 
                price: 200, 
                description: 'Protective and intelligent guardian', 
                emoji: '🐕‍🦺',
                modifiers: { mental: -15, hygiene: 5 }
            },
            { 
                name: 'Corgi', 
                price: 180, 
                description: 'Cute and playful royal companion', 
                emoji: '🐕',
                modifiers: { mental: -12, hygiene: 4 }
            },
            { 
                name: 'Husky', 
                price: 220, 
                description: 'Energetic and adventurous sled dog', 
                emoji: '🐺',
                modifiers: { mental: -18, sleep: 2, hygiene: 6 }
            }
        ]
    },
    cats: {
        name: '🐈 Cats',
        emoji: '🐈',
        description: 'Independent pets that improve relaxation',
        items: [
            { 
                name: 'Persian Cat', 
                price: 120, 
                description: 'Elegant and calm lap cat', 
                emoji: '🐱',
                modifiers: { sleep: -8, hygiene: 2 } // -8% sleep decay, +2% hygiene decay
            },
            { 
                name: 'Maine Coon', 
                price: 160, 
                description: 'Gentle giant with playful nature', 
                emoji: '😺',
                modifiers: { sleep: -10, mental: -5, hygiene: 3 }
            },
            { 
                name: 'Siamese Cat', 
                price: 140, 
                description: 'Vocal and social companion', 
                emoji: '😸',
                modifiers: { mental: -8, sleep: -6, hygiene: 2 }
            },
            { 
                name: 'Scottish Fold', 
                price: 180, 
                description: 'Adorable folded ears and sweet personality', 
                emoji: '😻',
                modifiers: { sleep: -12, hygiene: 4 }
            }
        ]
    },
    reptiles: {
        name: '🦎 Reptiles',
        emoji: '🦎',
        description: 'Low-maintenance exotic pets',
        items: [
            { 
                name: 'Bearded Dragon', 
                price: 100, 
                description: 'Docile and easy-care desert lizard', 
                emoji: '🦎',
                modifiers: { hygiene: -5 } // -5% hygiene decay (no mess)
            },
            { 
                name: 'Ball Python', 
                price: 130, 
                description: 'Calm and beautiful constrictor', 
                emoji: '🐍',
                modifiers: { hygiene: -8, hunger: 1 }
            },
            { 
                name: 'Leopard Gecko', 
                price: 90, 
                description: 'Small and friendly spotted gecko', 
                emoji: '🦎',
                modifiers: { hygiene: -6 }
            },
            { 
                name: 'Chameleon', 
                price: 200, 
                description: 'Color-changing exotic marvel', 
                emoji: '🦎',
                modifiers: { mental: -8, hygiene: -10 }
            }
        ]
    },
    birds: {
        name: '🦜 Birds',
        emoji: '🦜',
        description: 'Cheerful singers that lift spirits',
        items: [
            { 
                name: 'Parakeet', 
                price: 80, 
                description: 'Colorful and chatty budgie', 
                emoji: '🐦',
                modifiers: { mental: -10, hygiene: 4 } // -10% mental decay, +4% hygiene decay
            },
            { 
                name: 'Cockatiel', 
                price: 110, 
                description: 'Friendly whistling companion', 
                emoji: '🦜',
                modifiers: { mental: -12, hygiene: 5 }
            },
            { 
                name: 'African Grey Parrot', 
                price: 250, 
                description: 'Intelligent talking genius', 
                emoji: '🦜',
                modifiers: { mental: -20, hygiene: 6 }
            },
            { 
                name: 'Canary', 
                price: 90, 
                description: 'Beautiful singer with melodious voice', 
                emoji: '🐤',
                modifiers: { mental: -8, hygiene: 3 }
            }
        ]
    },
    fish: {
        name: '🐟 Aquatic Pets',
        emoji: '🐟',
        description: 'Calming aquarium companions',
        items: [
            { 
                name: 'Betta Fish', 
                price: 40, 
                description: 'Stunning colors and flowing fins', 
                emoji: '🐠',
                modifiers: { sleep: -5, mental: -3 } // Calming effect
            },
            { 
                name: 'Goldfish', 
                price: 30, 
                description: 'Classic pet fish for beginners', 
                emoji: '🐟',
                modifiers: { sleep: -4, mental: -2 }
            },
            { 
                name: 'Koi Fish', 
                price: 150, 
                description: 'Elegant Japanese pond fish', 
                emoji: '🐠',
                modifiers: { sleep: -10, mental: -8 }
            },
            { 
                name: 'Axolotl', 
                price: 120, 
                description: 'Adorable smiling salamander', 
                emoji: '🦎',
                modifiers: { mental: -12, sleep: -6 }
            }
        ]
    },
    exotics: {
        name: '🦔 Exotic Pets',
        emoji: '🦔',
        description: 'Unique and rare companions',
        items: [
            { 
                name: 'Hedgehog', 
                price: 140, 
                description: 'Cute spiky night owl', 
                emoji: '🦔',
                modifiers: { mental: -8, sleep: -4, hygiene: 3 }
            },
            { 
                name: 'Sugar Glider', 
                price: 180, 
                description: 'Adorable gliding marsupial', 
                emoji: '🐿️',
                modifiers: { mental: -10, sleep: -5, hygiene: 4 }
            },
            { 
                name: 'Ferret', 
                price: 160, 
                description: 'Playful and mischievous explorer', 
                emoji: '🦡',
                modifiers: { mental: -15, hygiene: 6 }
            },
            { 
                name: 'Chinchilla', 
                price: 200, 
                description: 'Soft and fluffy jumper', 
                emoji: '🐿️',
                modifiers: { mental: -12, sleep: -8, hygiene: 5 }
            }
        ]
    }
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('petstore')
        .setDescription('🐾 Visit the pet store and adopt a companion')
        .addSubcommand(subcommand =>
            subcommand
                .setName('browse')
                .setDescription('Browse available pets')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('mypets')
                .setDescription('View your pet collection')
        ),

    async execute(interaction) {
        // Handle button interactions - these don't have subcommands
        if (interaction.isButton()) {
            return await this.handleButtonInteraction(interaction);
        }

        const subcommand = interaction.options.getSubcommand();

        // Get or create user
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

        switch (subcommand) {
            case 'browse':
                await handleBrowsePets(interaction);
                break;
            case 'mypets':
                await handleMyPets(interaction, user, wallet);
                break;
        }
    },

    async handleButtonInteraction(interaction) {
        const customId = interaction.customId;

        // Handle back to browse
        if (customId === 'petstore_back') {
            return await handleBrowsePets(interaction);
        }

        // Handle category selection
        if (customId.startsWith('petstore_category_')) {
            const category = customId.split('_')[2];
            return await handleCategoryView(interaction, category);
        }

        // Handle quick my pets access
        if (customId === 'petstore_mypets_quick') {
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

            return await handleMyPets(interaction, user, wallet);
        }

        // Handle pet purchase (petstore_adopt_category_petname)
        if (customId.startsWith('petstore_adopt_')) {
            const parts = customId.replace('petstore_adopt_', '').split('_');
            const category = parts[0];
            const petName = parts.slice(1).join('_');
            return await handlePurchasePet(interaction, category, petName);
        }

        // Handle pet sell (petstore_sell_pet_category_petname)
        if (customId.startsWith('petstore_sell_')) {
            const petKey = customId.replace('petstore_sell_', '');
            return await handleSellPet(interaction, petKey);
        }
    },

    // Export for button interactions
    handleCategoryView,
    PET_CATEGORIES
};

async function handleBrowsePets(interaction) {
    const tokenManager = interaction.client.tokenManager;
    
    const embed = new EmbedBuilder()
        .setTitle('🐾 Welcome to Vexium Pet Store!')
        .setDescription(
            '*Your perfect companion awaits - pets that enhance your vitality journey*\n\n' +
            '> 🌟 **Why Adopt a Pet?**\n' +
            '> Pets provide **passive vitality decay reduction** bonuses\n' +
            '> Each species offers unique benefits to your lifestyle\n' +
            '> Build your collection and optimize your vitality stats!\n\n' +
            '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
        )
        .setColor('#FF69B4')
        .setTimestamp();

    // Calculate price ranges dynamically
    const getCategoryPrices = (category) => {
        const prices = PET_CATEGORIES[category].items.map(i => i.price);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const minTokens = tokenManager ? tokenManager.usdToTokens(minPrice) : minPrice * 1000;
        const maxTokens = tokenManager ? tokenManager.usdToTokens(maxPrice) : maxPrice * 1000;
        return `${minTokens.toLocaleString()} - ${maxTokens.toLocaleString()}`;
    };

    // Dogs
    embed.addFields({
        name: '\n🐕 Dogs - Loyal Companions',
        value: `> **Reduce Mental Health Decay**\n` +
               `> Perfect for players seeking emotional support\n\n` +
               `🧠 **Primary Benefit:** Significant mental health protection\n` +
               `💰 **Price Range:** ${getCategoryPrices('dogs')} VXM\n` +
               `📦 **Available:** 4 breeds from friendly to protective\n` +
               `⚠️ **Trade-off:** Slight hygiene decay increase\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    // Cats
    embed.addFields({
        name: '🐈 Cats - Relaxation Masters',
        value: `> **Improve Sleep & Mental Health**\n` +
               `> Independent companions for better rest\n\n` +
               `😴 **Primary Benefit:** Better sleep quality and relaxation\n` +
               `💰 **Price Range:** ${getCategoryPrices('cats')} VXM\n` +
               `📦 **Available:** 4 breeds from elegant to playful\n` +
               `⚠️ **Trade-off:** Minimal hygiene maintenance needed\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    // Reptiles
    embed.addFields({
        name: '🦎 Reptiles - Low Maintenance',
        value: `> **Reduce Hygiene Decay**\n` +
               `> Clean pets with minimal upkeep\n\n` +
               `🚿 **Primary Benefit:** Cleanliness and low maintenance\n` +
               `💰 **Price Range:** ${getCategoryPrices('reptiles')} VXM\n` +
               `📦 **Available:** 4 species from geckos to pythons\n` +
               `✅ **Bonus:** No hygiene penalties!\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    // Birds
    embed.addFields({
        name: '🦜 Birds - Cheerful Singers',
        value: `> **Lift Your Spirits Daily**\n` +
               `> Bright and vocal mood boosters\n\n` +
               `🎵 **Primary Benefit:** Mental health through companionship\n` +
               `💰 **Price Range:** ${getCategoryPrices('birds')} VXM\n` +
               `📦 **Available:** 4 species from budgies to parrots\n` +
               `⚠️ **Trade-off:** Some cleaning required\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    // Fish
    embed.addFields({
        name: '🐟 Aquatic Pets - Zen Masters',
        value: `> **Calming Aquarium Effect**\n` +
               `> Peaceful companions for better sleep\n\n` +
               `🧘 **Primary Benefit:** Sleep and mental relaxation\n` +
               `💰 **Price Range:** ${getCategoryPrices('fish')} VXM\n` +
               `📦 **Available:** 4 species from bettas to koi\n` +
               `✅ **Bonus:** Perfect for stress relief\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    // Exotics
    embed.addFields({
        name: '🦔 Exotic Pets - Unique Companions',
        value: `> **Multi-Benefit Rare Pets**\n` +
               `> Stand out with exclusive companions\n\n` +
               `⭐ **Primary Benefit:** Balanced mental & sleep support\n` +
               `💰 **Price Range:** ${getCategoryPrices('exotics')} VXM\n` +
               `📦 **Available:** 4 rare species from hedgehogs to chinchillas\n` +
               `💎 **Special:** Unique status symbols\n` +
               `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        inline: false
    });

    const row1 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('petstore_category_dogs')
                .setLabel('Dogs')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🐕'),
            new ButtonBuilder()
                .setCustomId('petstore_category_cats')
                .setLabel('Cats')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🐈'),
            new ButtonBuilder()
                .setCustomId('petstore_category_reptiles')
                .setLabel('Reptiles')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🦎')
        );

    const row2 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('petstore_category_birds')
                .setLabel('Birds')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🦜'),
            new ButtonBuilder()
                .setCustomId('petstore_category_fish')
                .setLabel('Fish')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🐟'),
            new ButtonBuilder()
                .setCustomId('petstore_category_exotics')
                .setLabel('Exotics')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🦔')
        );

    const row3 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('petstore_mypets_quick')
                .setLabel('My Pets')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🏠')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [row1, row2, row3]
    });
}

async function handleCategoryView(interaction, category) {
    const selectedCategory = PET_CATEGORIES[category];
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
        dogs: {
            title: '✨ Loyal Dog Companions',
            tagline: '*Man\'s best friend for mental wellness*',
            description: '> Perfect for players seeking **emotional support** and companionship\n> Each breed provides **mental health protection** with unique traits'
        },
        cats: {
            title: '✨ Independent Cat Companions',
            tagline: '*Purrfect for relaxation and better sleep*',
            description: '> Ideal for players who value **rest and peace**\n> Feline friends help you **sleep better** and reduce stress'
        },
        reptiles: {
            title: '✨ Low-Maintenance Reptiles',
            tagline: '*Clean companions with minimal upkeep*',
            description: '> Perfect for **busy players** seeking easy care\n> Exotic pets that actually **reduce hygiene decay**'
        },
        birds: {
            title: '✨ Cheerful Bird Companions',
            tagline: '*Singing friends that lift your spirits*',
            description: '> Vocal companions that **boost mental health** daily\n> From budgies to parrots, they bring **joy and energy**'
        },
        fish: {
            title: '✨ Calming Aquatic Friends',
            tagline: '*Peaceful zen masters for your aquarium*',
            description: '> Watching fish provides **stress relief** and better sleep\n> The ultimate **relaxation companions** for your journey'
        },
        exotics: {
            title: '✨ Rare Exotic Companions',
            tagline: '*Unique pets for distinguished collectors*',
            description: '> Stand out with **exclusive rare pets**\n> Multi-benefit companions that provide **balanced support**'
        }
    };
    
    const header = categoryHeaders[category] || { title: selectedCategory.name, tagline: '', description: '' };
    
    const embed = new EmbedBuilder()
        .setTitle(header.title)
        .setDescription(`${header.tagline}\n${header.description}\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`)
        .setColor('#FF69B4')
        .setTimestamp();

    // Display pets with premium formatting
    selectedCategory.items.forEach((pet) => {
        const priceInTokens = tokenManager ? tokenManager.usdToTokens(pet.price) : pet.price * 1000;
        
        let value = `> *${pet.description}*\n\n`;
        value += `💰 **Adoption Fee:** ${priceInTokens.toLocaleString()} VXM\n`;
        
        // Add modifier benefits with premium formatting
        if (pet.modifiers) {
            value += `✨ **Vitality Effects:**\n`;
            if (pet.modifiers.mental && pet.modifiers.mental < 0) {
                value += `   🧠 -${Math.abs(pet.modifiers.mental)}% mental health decay reduction\n`;
            }
            if (pet.modifiers.sleep && pet.modifiers.sleep < 0) {
                value += `   💤 -${Math.abs(pet.modifiers.sleep)}% sleep decay reduction\n`;
            }
            if (pet.modifiers.hygiene && pet.modifiers.hygiene < 0) {
                value += `   🚿 -${Math.abs(pet.modifiers.hygiene)}% hygiene decay reduction\n`;
            }
            if (pet.modifiers.hunger && pet.modifiers.hunger < 0) {
                value += `   🍔 -${Math.abs(pet.modifiers.hunger)}% hunger decay reduction\n`;
            }
            
            // Show trade-offs (positive modifiers = increased decay)
            const tradeoffs = [];
            if (pet.modifiers.mental && pet.modifiers.mental > 0) {
                tradeoffs.push(`🧠 +${pet.modifiers.mental}% mental decay`);
            }
            if (pet.modifiers.sleep && pet.modifiers.sleep > 0) {
                tradeoffs.push(`💤 +${pet.modifiers.sleep}% sleep decay`);
            }
            if (pet.modifiers.hygiene && pet.modifiers.hygiene > 0) {
                tradeoffs.push(`🚿 +${pet.modifiers.hygiene}% hygiene decay`);
            }
            if (pet.modifiers.hunger && pet.modifiers.hunger > 0) {
                tradeoffs.push(`🍔 +${pet.modifiers.hunger}% hunger decay`);
            }
            
            if (tradeoffs.length > 0) {
                value += `\n⚠️ **Care Requirements:** ${tradeoffs.join(' • ')}\n`;
            }
        }
        
        value += `\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;
        
        embed.addFields({
            name: `${pet.emoji} ${pet.name}`,
            value: value,
            inline: false
        });
    });

    // Create purchase buttons
    const buttons = [];
    selectedCategory.items.forEach((pet, index) => {
        if (index < 5) {
            buttons.push(
                new ButtonBuilder()
                    .setCustomId(`petstore_adopt_${category}_${pet.name}`)
                    .setLabel(pet.name.length > 20 ? pet.name.substring(0, 17) + '...' : pet.name)
                    .setStyle(ButtonStyle.Success)
                    .setEmoji(pet.emoji)
            );
        }
    });

    // Handle overflow buttons (more than 5 items)
    if (selectedCategory.items.length > 5) {
        selectedCategory.items.slice(5).forEach((pet, index) => {
            if (index < 5) {
                buttons.push(
                    new ButtonBuilder()
                        .setCustomId(`petstore_adopt_${category}_${pet.name}`)
                        .setLabel(pet.name.length > 20 ? pet.name.substring(0, 17) + '...' : pet.name)
                        .setStyle(ButtonStyle.Success)
                        .setEmoji(pet.emoji)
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
            .setCustomId('petstore_back')
            .setLabel('Back to Pet Store')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('🔙')
    ));

    await interaction.update({
        embeds: [embed],
        components: rows
    });
}

async function handleMyPets(interaction, user, wallet) {
    try {
        // Fetch all user's inventory items
        const allInventory = await storage.getUserInventory(user.id);
        
        // Filter for pet items (keys starting with 'pet_')
        const petItems = allInventory.filter(item => item.itemKey && item.itemKey.startsWith('pet_'));

        const embed = new EmbedBuilder()
            .setTitle('🏠 My Pet Collection')
            .setDescription('*Your beloved companions and their vitality bonuses*\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
            .setColor('#FF69B4')
            .setTimestamp();

        if (petItems.length === 0) {
            embed.addFields({
                name: '📦 No Pets Yet',
                value: 'You haven\'t adopted any pets yet!\n\nVisit `/petstore browse` to find your perfect companion.',
                inline: false
            });

            const row = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('petstore_back')
                        .setLabel('Browse Pets')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('🐾')
                );

            return await SafeInteractionHandler.safeReply(interaction, {
                embeds: [embed],
                components: [row]
            });
        }

        // Get transaction history to find costs
        const transactions = await storage.getUserTransactions(user.id);
        const petTransactions = transactions.filter(t => t.type === 'pet_purchase');

        console.log(`[DEBUG] Found ${transactions.length} total transactions for user ${user.id}`);
        console.log(`[DEBUG] Found ${petTransactions.length} pet purchase transactions`);
        console.log(`[DEBUG] Pet transactions:`, petTransactions.map(t => ({
            type: t.type,
            amount: t.amount,
            metadata: t.metadata
        })));

        // Display each pet with their benefits
        let totalValue = 0;
        petItems.forEach(petItem => {
            // Parse pet key: 'pet_dogs_golden_retriever' -> category='dogs', name='golden retriever'
            const keyParts = petItem.itemKey.split('_');
            const category = keyParts[1];
            const petNameKey = keyParts.slice(2).join('_');
            
            // Find pet in catalog
            let pet = null;
            let petData = null;
            if (PET_CATEGORIES[category]) {
                petData = PET_CATEGORIES[category];
                pet = petData.items.find(p => p.name.toLowerCase().replace(/\s+/g, '_') === petNameKey);
            }

            if (!pet) {
                return; // Skip if pet not found in catalog
            }

            // Find transaction to get cost
            const petTransaction = petTransactions.find(t => {
                try {
                    const metadata = JSON.parse(t.metadata || '{}');
                    return metadata.petKey === petItem.itemKey;
                } catch {
                    return false;
                }
            });

            console.log(`[DEBUG] Looking for transaction for pet: ${petItem.itemKey}`);
            console.log(`[DEBUG] Found transaction:`, petTransaction ? {
                amount: petTransaction.amount,
                metadata: petTransaction.metadata
            } : 'NOT FOUND');

            let costVXM = 0;
            if (petTransaction) {
                // Try to get from amount first
                costVXM = Math.abs(parseFloat(petTransaction.amount || 0));
                console.log(`[DEBUG] Cost from amount: ${costVXM}`);
                
                // If amount is 0, try to get from metadata
                if (costVXM === 0) {
                    try {
                        const metadata = JSON.parse(petTransaction.metadata || '{}');
                        costVXM = parseFloat(metadata.costVXM || 0);
                        console.log(`[DEBUG] Cost from metadata: ${costVXM}`);
                    } catch {
                        costVXM = 0;
                        console.log(`[DEBUG] Failed to parse metadata`);
                    }
                }
            }
            
            console.log(`[DEBUG] Final cost for ${petItem.itemKey}: ${costVXM} VXM`);
            totalValue += costVXM;

            // Build modifiers text
            let modifiersText = '';
            for (const [stat, value] of Object.entries(pet.modifiers)) {
                const sign = value < 0 ? '' : '+';
                const emoji = value < 0 ? '📉' : '📈';
                modifiersText += `${emoji} **${stat.charAt(0).toUpperCase() + stat.slice(1)}:** ${sign}${value}% decay\n`;
            }

            embed.addFields({
                name: `\n${pet.emoji} ${pet.name}`,
                value: 
                    `**Benefits:**\n${modifiersText || 'No special bonuses'}\n` +
                    `**Paid:** ${costVXM.toLocaleString()} VXM`,
                inline: false
            });
        });

        // Add collection summary
        embed.addFields({
            name: '\n📊 Collection Summary',
            value: 
                `**Total Pets:** ${petItems.length}\n` +
                `**Total Investment:** ${totalValue.toLocaleString()} VXM\n` +
                `**Active Bonuses:** All vitality modifiers are currently active!`,
            inline: false
        });

        // Create sell buttons (up to 5 pets per row, max 2 rows = 10 pets)
        const rows = [];
        const sellButtons = [];
        
        petItems.forEach((petItem, index) => {
            if (index < 10) { // Discord limit: max 25 buttons total (5 rows x 5 buttons)
                const keyParts = petItem.itemKey.split('_');
                const category = keyParts[1];
                const petNameKey = keyParts.slice(2).join('_');
                
                if (PET_CATEGORIES[category]) {
                    const pet = PET_CATEGORIES[category].items.find(p => 
                        p.name.toLowerCase().replace(/\s+/g, '_') === petNameKey
                    );
                    
                    if (pet) {
                        sellButtons.push(
                            new ButtonBuilder()
                                .setCustomId(`petstore_sell_${petItem.itemKey}`)
                                .setLabel(`Sell ${pet.name.length > 15 ? pet.name.substring(0, 12) + '...' : pet.name}`)
                                .setStyle(ButtonStyle.Danger)
                                .setEmoji('💰')
                        );
                    }
                }
            }
        });

        // Split into rows of 5 buttons each
        for (let i = 0; i < sellButtons.length; i += 5) {
            rows.push(new ActionRowBuilder().addComponents(sellButtons.slice(i, Math.min(i + 5, sellButtons.length))));
        }

        // Add navigation row
        rows.push(new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('petstore_back')
                    .setLabel('Browse More Pets')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🐾')
            )
        );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: rows
        });

    } catch (error) {
        console.error('Error displaying pet collection:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Error loading your pet collection. Please try again.',
            ephemeral: true
        });
    }
}

async function handlePurchasePet(interaction, category, petName) {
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

        // Find the pet
        const categoryData = PET_CATEGORIES[category];
        if (!categoryData) {
            return await interaction.update({
                content: '❌ Invalid pet category!',
                embeds: [],
                components: []
            });
        }

        const pet = categoryData.items.find(p => p.name === petName);
        if (!pet) {
            return await interaction.update({
                content: '❌ Pet not found!',
                embeds: [],
                components: []
            });
        }

        // Create unique pet key (e.g., 'pet_dogs_golden_retriever')
        const petKey = `pet_${category}_${petName.toLowerCase().replace(/\s+/g, '_')}`;
        
        // Check if user already owns this pet
        const existingPet = await storage.getInventoryItem(user.id, petKey);
        const alreadyOwns = existingPet && existingPet.quantity > 0;
        
        if (alreadyOwns) {
            const embed = new EmbedBuilder()
                .setTitle('❌ Already Owned')
                .setDescription(`You already own a **${pet.name}**!\n\nYou can only have one of each pet.`)
                .setColor('#ED4245')
                .setTimestamp();

            return await interaction.update({
                embeds: [embed],
                components: []
            });
        }

        // Calculate cost with fees
        const costVXM = await convertUSDtoVXM(pet.price);
        const totalCost = calculateWithFees(costVXM);
        const fee = totalCost - costVXM;

        // Check balance
        const balance = parseFloat(wallet.balance || 0);

        if (balance < totalCost) {
            const embed = new EmbedBuilder()
                .setTitle('❌ Insufficient Funds')
                .setDescription(
                    `You don't have enough Vexium to adopt **${pet.name}**!\n\n` +
                    `**Base Price:** ${costVXM.toLocaleString()} VXM\n` +
                    `**Transaction Fee (5%):** ${fee.toLocaleString()} VXM\n` +
                    `**Total Required:** ${totalCost.toLocaleString()} VXM\n` +
                    `**Your Balance:** ${balance.toLocaleString()} VXM\n` +
                    `**Needed:** ${(totalCost - balance).toLocaleString()} VXM more`
                )
                .setColor('#ED4245')
                .setTimestamp();

            return await interaction.update({
                embeds: [embed],
                components: []
            });
        }

        // Deduct balance
        const newBalance = balance - totalCost;
        await storage.updateWallet(wallet.id, { balance: newBalance.toString() });

        // Add to inventory (simple key-value storage)
        await storage.addInventoryItem(user.id, petKey, 1);

        // Create transaction record for audit trail
        await storage.createTransaction({
            userId: user.id,
            type: 'pet_purchase',
            amount: -totalCost,
            description: `Adopted ${pet.name}`,
            metadata: JSON.stringify({
                petKey,
                petName: pet.name,
                category,
                costVXM: totalCost,
                costUSD: pet.price,
                fee: fee,
                purchaseDate: new Date().toISOString()
            })
        });

        // Success embed
        const embed = new EmbedBuilder()
            .setTitle(`🎉 Congratulations! You Adopted ${pet.emoji} ${pet.name}!`)
            .setDescription(
                `*${pet.description}*\n\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
            )
            .setColor('#57F287')
            .setTimestamp();

        embed.addFields({
            name: '💰 Purchase Summary',
            value: 
                `💳 **Base Price:** ${costVXM.toLocaleString()} VXM\n` +
                `💸 **Transaction Fee:** ${fee.toLocaleString()} VXM (5%)\n` +
                `💵 **Total Paid:** ${totalCost.toLocaleString()} VXM\n` +
                `💰 **New Balance:** ${newBalance.toLocaleString()} VXM`,
            inline: false
        });

        // Add modifiers info
        let modifiersText = '';
        for (const [stat, value] of Object.entries(pet.modifiers)) {
            const sign = value < 0 ? '' : '+';
            const emoji = value < 0 ? '📉' : '📈';
            modifiersText += `${emoji} **${stat.charAt(0).toUpperCase() + stat.slice(1)}:** ${sign}${value}% decay\n`;
        }
        embed.addFields({
            name: '🌟 Active Vitality Bonuses',
            value: modifiersText,
            inline: false
        });

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('petstore_back')
                    .setLabel('Back to Pet Store')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🔙'),
                new ButtonBuilder()
                    .setCustomId('petstore_mypets_quick')
                    .setLabel('My Pets')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🏠')
            );

        await interaction.update({
            embeds: [embed],
            components: [row]
        });

    } catch (error) {
        console.error('Error purchasing pet:', error);
        await interaction.update({
            content: '❌ An error occurred while adopting your pet. Please try again.',
            embeds: [],
            components: []
        });
    }
}

async function handleSellPet(interaction, petKey) {
    try {
        // Get user and wallet
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.update({
                content: '❌ User not found!',
                embeds: [],
                components: []
            });
        }

        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            return await interaction.update({
                content: '❌ Wallet not found!',
                embeds: [],
                components: []
            });
        }

        // Check if user owns this pet
        const petItem = await storage.getInventoryItem(user.id, petKey);
        if (!petItem || petItem.quantity < 1) {
            const embed = new EmbedBuilder()
                .setTitle('❌ Pet Not Found')
                .setDescription('You don\'t own this pet!')
                .setColor('#ED4245')
                .setTimestamp();

            return await interaction.update({
                embeds: [embed],
                components: []
            });
        }

        // Parse pet key to get pet details
        const keyParts = petKey.split('_');
        const category = keyParts[1];
        const petNameKey = keyParts.slice(2).join('_');
        
        // Find pet in catalog
        const categoryData = PET_CATEGORIES[category];
        if (!categoryData) {
            return await interaction.update({
                content: '❌ Invalid pet category!',
                embeds: [],
                components: []
            });
        }

        const pet = categoryData.items.find(p => p.name.toLowerCase().replace(/\s+/g, '_') === petNameKey);
        if (!pet) {
            return await interaction.update({
                content: '❌ Pet not found in catalog!',
                embeds: [],
                components: []
            });
        }

        // Find original purchase transaction
        const transactions = await storage.getUserTransactions(user.id);
        const purchaseTransaction = transactions.find(t => {
            try {
                if (t.type === 'pet_purchase') {
                    const metadata = JSON.parse(t.metadata || '{}');
                    return metadata.petKey === petKey;
                }
            } catch {
                return false;
            }
            return false;
        });

        const originalCost = purchaseTransaction ? Math.abs(parseFloat(purchaseTransaction.amount || 0)) : 0;

        // Calculate sell price (60-80% of original cost)
        const sellPercentage = 0.6 + (Math.random() * 0.2); // Random between 60-80%
        const sellPrice = Math.floor(originalCost * sellPercentage);

        // Remove from inventory
        await storage.removeInventoryItem(user.id, petKey, 1);

        // Add money back to wallet
        const balance = parseFloat(wallet.balance || 0);
        const newBalance = balance + sellPrice;
        await storage.updateWallet(wallet.id, { balance: newBalance.toString() });

        // Create transaction record
        await storage.createTransaction({
            userId: user.id,
            type: 'pet_sale',
            amount: sellPrice,
            description: `Sold ${pet.name}`,
            metadata: JSON.stringify({
                petKey,
                petName: pet.name,
                category,
                originalCost,
                sellPrice,
                sellPercentage: Math.round(sellPercentage * 100),
                saleDate: new Date().toISOString()
            })
        });

        // Success embed
        const embed = new EmbedBuilder()
            .setTitle(`💰 Pet Sold Successfully!`)
            .setDescription(
                `You've sold your **${pet.emoji} ${pet.name}**\n\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
            )
            .setColor('#FEE75C')
            .setTimestamp();

        embed.addFields({
            name: '💸 Sale Details',
            value: 
                `**Original Cost:** ${originalCost.toLocaleString()} VXM\n` +
                `**Sell Price:** ${sellPrice.toLocaleString()} VXM (${Math.round(sellPercentage * 100)}%)\n` +
                `**New Balance:** ${newBalance.toLocaleString()} VXM`,
            inline: false
        });

        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('petstore_mypets_quick')
                    .setLabel('My Pets')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🏠'),
                new ButtonBuilder()
                    .setCustomId('petstore_back')
                    .setLabel('Browse Pets')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🐾')
            );

        await interaction.update({
            embeds: [embed],
            components: [row]
        });

    } catch (error) {
        console.error('Error selling pet:', error);
        await interaction.update({
            content: '❌ An error occurred while selling your pet. Please try again.',
            embeds: [],
            components: []
        });
    }
}
