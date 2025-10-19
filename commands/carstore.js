const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');
const { storage } = require('../server/storage');

async function convertUSDtoVXM(usdAmount, interaction = null) {
    try {
        let vxmPriceUSD = null;
        
        if (interaction && interaction.client && interaction.client.priceService) {
            vxmPriceUSD = interaction.client.priceService.getCurrentPrice();
        }
        
        if (vxmPriceUSD && vxmPriceUSD > 0) {
            return Math.ceil(usdAmount / vxmPriceUSD);
        }
        
        return Math.ceil(usdAmount / 0.001);
    } catch (error) {
        console.error('Error converting USD to VXM:', error);
        return Math.ceil(usdAmount / 0.001);
    }
}

function calculateWithFees(amount) {
    return Math.ceil(amount * 1.05);
}

const CAR_CATEGORIES = {
    sedans: {
        name: '🚗 Sedans',
        emoji: '<a:Coin:1429253214917624020>',
        description: 'Reliable and efficient daily drivers',
        items: [
            { 
                name: 'Honda Civic', 
                brand: 'Honda',
                price: 28000, 
                description: 'Dependable compact sedan with excellent fuel economy', 
                emoji: '🚗',
                bonuses: { mental: 2, hygiene: 1, xp: 3, work: 2 },
                rarity: 'common'
            },
            { 
                name: 'Toyota Camry', 
                brand: 'Toyota',
                price: 32000, 
                description: 'Spacious mid-size sedan known for reliability', 
                emoji: '🚙',
                bonuses: { mental: 3, hygiene: 2, xp: 5, work: 3 },
                rarity: 'common'
            },
            { 
                name: 'BMW 3 Series', 
                brand: 'BMW',
                price: 45000, 
                description: 'Premium performance sedan with luxury features', 
                emoji: '🏎️',
                bonuses: { mental: 5, hygiene: 4, xp: 8, work: 6 },
                rarity: 'uncommon'
            },
            { 
                name: 'Mercedes-Benz E-Class', 
                brand: 'Mercedes-Benz',
                price: 65000, 
                description: 'Executive luxury sedan with cutting-edge technology', 
                emoji: '<a:diamond:1394056358420283392>',
                bonuses: { mental: 8, hygiene: 6, xp: 12, work: 10 },
                rarity: 'rare'
            }
        ]
    },
    suvs: {
        name: '🚙 SUVs',
        emoji: '<a:TrapNation_FireWork:1429253224753401917>',
        description: 'Spacious and versatile sport utility vehicles',
        items: [
            { 
                name: 'Toyota RAV4', 
                brand: 'Toyota',
                price: 35000, 
                description: 'Compact SUV perfect for families and adventures', 
                emoji: '🚙',
                bonuses: { mental: 3, hygiene: 3, xp: 6, work: 4 },
                rarity: 'common'
            },
            { 
                name: 'Jeep Grand Cherokee', 
                brand: 'Jeep',
                price: 48000, 
                description: 'Rugged off-road capable SUV with premium comfort', 
                emoji: '🏔️',
                bonuses: { mental: 6, hygiene: 5, xp: 10, work: 7 },
                rarity: 'uncommon'
            },
            { 
                name: 'Range Rover Sport', 
                brand: 'Land Rover',
                price: 85000, 
                description: 'Luxury performance SUV with unmatched prestige', 
                emoji: '<a:blinkingeyes:1429253219648929896>',
                bonuses: { mental: 10, hygiene: 8, xp: 15, work: 12 },
                rarity: 'rare'
            },
            { 
                name: 'Cadillac Escalade', 
                brand: 'Cadillac',
                price: 95000, 
                description: 'Full-size luxury SUV that commands respect', 
                emoji: '<a:StarsPink5:1394051731746193420>',
                bonuses: { mental: 12, hygiene: 10, xp: 18, work: 15 },
                rarity: 'epic'
            }
        ]
    },
    sports: {
        name: '🏎️ Sports Cars',
        emoji: '<a:red_fire:1394057602681536714>',
        description: 'High-performance machines built for speed',
        items: [
            { 
                name: 'Mazda MX-5 Miata', 
                brand: 'Mazda',
                price: 32000, 
                description: 'Lightweight roadster with pure driving joy', 
                emoji: '🏎️',
                bonuses: { mental: 8, hygiene: 3, xp: 12, work: 5 },
                rarity: 'uncommon'
            },
            { 
                name: 'Chevrolet Corvette', 
                brand: 'Chevrolet',
                price: 70000, 
                description: 'American supercar with incredible performance', 
                emoji: '<a:red_fire:1394057602681536714>',
                bonuses: { mental: 15, hygiene: 6, xp: 20, work: 10 },
                rarity: 'rare'
            },
            { 
                name: 'Porsche 911', 
                brand: 'Porsche',
                price: 125000, 
                description: 'Legendary sports car with timeless design', 
                emoji: '<a:FireworkStars:1394054510216872088>',
                bonuses: { mental: 20, hygiene: 10, xp: 28, work: 18 },
                rarity: 'epic'
            },
            { 
                name: 'Ferrari F8 Tributo', 
                brand: 'Ferrari',
                price: 280000, 
                description: 'Italian supercar that turns heads everywhere', 
                emoji: '<a:moneybag:1394060071041765456>',
                bonuses: { mental: 30, hygiene: 15, xp: 40, work: 25 },
                rarity: 'legendary'
            }
        ]
    },
    luxury: {
        name: '💎 Luxury',
        emoji: '<a:diamond:1394056358420283392>',
        description: 'Ultra-premium vehicles for the elite',
        items: [
            { 
                name: 'Lexus ES', 
                brand: 'Lexus',
                price: 42000, 
                description: 'Refined luxury sedan with exceptional comfort', 
                emoji: '💎',
                bonuses: { mental: 7, hygiene: 8, xp: 10, work: 8 },
                rarity: 'uncommon'
            },
            { 
                name: 'Audi A8', 
                brand: 'Audi',
                price: 92000, 
                description: 'Tech-forward luxury flagship with quattro prowess', 
                emoji: '<a:diamond:1394056358420283392>',
                bonuses: { mental: 12, hygiene: 12, xp: 18, work: 14 },
                rarity: 'rare'
            },
            { 
                name: 'Rolls-Royce Ghost', 
                brand: 'Rolls-Royce',
                price: 350000, 
                description: 'Pinnacle of automotive luxury and craftsmanship', 
                emoji: '<:Crown:1394059808969199616>',
                bonuses: { mental: 35, hygiene: 20, xp: 45, work: 30 },
                rarity: 'legendary'
            },
            { 
                name: 'Bentley Flying Spur', 
                brand: 'Bentley',
                price: 220000, 
                description: 'British luxury with handcrafted perfection', 
                emoji: '<a:StarsPurple5:1394051848956284999>',
                bonuses: { mental: 28, hygiene: 18, xp: 35, work: 22 },
                rarity: 'epic'
            }
        ]
    },
    electric: {
        name: '⚡ Electric',
        emoji: '<a:COGGERS:1429253213659463761>',
        description: 'Zero-emission vehicles for the future',
        items: [
            { 
                name: 'Tesla Model 3', 
                brand: 'Tesla',
                price: 42000, 
                description: 'Smart electric sedan with autopilot capability', 
                emoji: '⚡',
                bonuses: { mental: 10, hygiene: 5, xp: 15, work: 8 },
                rarity: 'uncommon'
            },
            { 
                name: 'Tesla Model S Plaid', 
                brand: 'Tesla',
                price: 110000, 
                description: 'Fastest production car with insane acceleration', 
                emoji: '<a:COGGERS:1429253213659463761>',
                bonuses: { mental: 18, hygiene: 10, xp: 25, work: 16 },
                rarity: 'epic'
            },
            { 
                name: 'Porsche Taycan', 
                brand: 'Porsche',
                price: 95000, 
                description: 'Electric sports sedan with Porsche DNA', 
                emoji: '<a:StarsGreen5:1394052098269909052>',
                bonuses: { mental: 16, hygiene: 8, xp: 22, work: 14 },
                rarity: 'rare'
            },
            { 
                name: 'Lucid Air Dream', 
                brand: 'Lucid',
                price: 175000, 
                description: 'Ultimate luxury EV with 500+ mile range', 
                emoji: '<a:wavegif:1429255679855689890>',
                bonuses: { mental: 25, hygiene: 15, xp: 32, work: 20 },
                rarity: 'legendary'
            }
        ]
    },
    trucks: {
        name: '🚚 Trucks',
        emoji: '<a:alta_electric_drone:1394053484214751293>',
        description: 'Powerful pickup trucks for work and play',
        items: [
            { 
                name: 'Ford F-150', 
                brand: 'Ford',
                price: 38000, 
                description: 'America\'s best-selling truck for 45 years', 
                emoji: '🚚',
                bonuses: { mental: 4, hygiene: 2, xp: 8, work: 12 },
                rarity: 'common'
            },
            { 
                name: 'Ram 1500', 
                brand: 'Ram',
                price: 45000, 
                description: 'Smooth-riding truck with luxury features', 
                emoji: '🛻',
                bonuses: { mental: 6, hygiene: 4, xp: 12, work: 15 },
                rarity: 'uncommon'
            },
            { 
                name: 'Ford F-150 Raptor', 
                brand: 'Ford',
                price: 75000, 
                description: 'Off-road performance truck ready for anything', 
                emoji: '<a:alta_electric_drone:1394053484214751293>',
                bonuses: { mental: 12, hygiene: 6, xp: 18, work: 20 },
                rarity: 'rare'
            },
            { 
                name: 'GMC Hummer EV', 
                brand: 'GMC',
                price: 115000, 
                description: 'Electric supertruck with crab walk mode', 
                emoji: '<a:StarsBlue5:1394051946427580477>',
                bonuses: { mental: 20, hygiene: 10, xp: 25, work: 28 },
                rarity: 'epic'
            }
        ]
    }
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('carstore')
        .setDescription('🚗 Browse and purchase luxury vehicles with financing options'),
    
    async execute(interaction) {
        try {
            const mainEmbed = createMainCatalogEmbed();
            const rows = createCategoryButtons();
            
            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [mainEmbed],
                components: rows,
                ephemeral: false
            });
        } catch (error) {
            console.error('Error in carstore command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Failed to load the car dealership. Please try again.',
                ephemeral: true
            });
        }
    },

    async handleSelectMenuInteraction(interaction) {
        const [action, ...params] = interaction.customId.split('_');
        
        if (action === 'carcat') {
            const category = params[0];
            await showCategoryItems(interaction, category);
        } else if (action === 'caritem') {
            const [categoryKey, itemIndex] = params;
            await showItemDetails(interaction, categoryKey, parseInt(itemIndex));
        } else if (action === 'carfinance') {
            const [categoryKey, itemIndex, paymentType] = params;
            await processPurchase(interaction, categoryKey, parseInt(itemIndex), paymentType);
        }
    },

    async handleButtonInteraction(interaction) {
        try {
            await interaction.deferUpdate();
            
            const [action, ...params] = interaction.customId.split('_');
            
            if (action === 'carcat') {
                const category = params[0];
                await showCategoryItems(interaction, category);
            } else if (action === 'carback') {
                const mainEmbed = createMainCatalogEmbed();
                const rows = createCategoryButtons();
                
                await interaction.editReply({
                    embeds: [mainEmbed],
                    components: rows
                });
            } else if (action === 'caritem') {
                const [categoryKey, itemIndex] = params;
                await showItemDetails(interaction, categoryKey, parseInt(itemIndex));
            } else if (action === 'carfinance') {
                const [categoryKey, itemIndex, paymentType] = params;
                await processPurchase(interaction, categoryKey, parseInt(itemIndex), paymentType);
            }
        } catch (error) {
            console.error('Error in carstore button interaction:', error);
            try {
                if (!interaction.replied && !interaction.deferred) {
                    await interaction.reply({
                        content: '❌ An error occurred while processing your request.',
                        ephemeral: true
                    });
                }
            } catch (replyError) {
                console.error('Failed to send error message:', replyError);
            }
        }
    }
};

function createMainCatalogEmbed() {
    const categories = Object.entries(CAR_CATEGORIES).map(([key, cat]) => {
        return `${cat.emoji} **${cat.name}**\n${cat.description}\n`;
    }).join('\n');

    return new EmbedBuilder()
        .setColor('#FF6B35')
        .setTitle('<a:moneybag:1394060071041765456> VEXIUM LUXURY AUTO DEALERSHIP <a:moneybag:1394060071041765456>')
        .setDescription(
            `<a:FireworkStars:1394054510216872088> **Welcome to Vexium's Premium Car Dealership!** <a:FireworkStars:1394054510216872088>\n\n` +
            `Drive your dream car with our flexible financing options!\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `${categories}\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `💳 **Financing Available:**\n` +
            `• 25% down payment required\n` +
            `• Biweekly or Monthly payments\n` +
            `• 5-12% interest rates based on term\n` +
            `• Drive it home today!\n\n` +
            `<a:Coin:1429253214917624020> **Car Benefits:**\n` +
            `• Mental & Hygiene decay reduction\n` +
            `• XP & Work payout bonuses\n` +
            `• Status symbol and flex\n`
        )
        .setFooter({ text: '💎 Choose a category to browse our premium selection!' })
        .setTimestamp();
}

function createCategoryButtons() {
    const buttons = Object.entries(CAR_CATEGORIES).slice(0, 5).map(([key, cat]) => {
        return new ButtonBuilder()
            .setCustomId(`carcat_${key}`)
            .setLabel(cat.name)
            .setStyle(ButtonStyle.Primary)
            .setEmoji(cat.emoji.includes('<') ? cat.emoji.match(/:(\d+)>/)[1] : cat.emoji);
    });

    const row1 = new ActionRowBuilder().addComponents(buttons.slice(0, 3));
    const row2 = new ActionRowBuilder().addComponents(buttons.slice(3, 5));
    const lastCategory = Object.entries(CAR_CATEGORIES)[5];
    row2.addComponents(
        new ButtonBuilder()
            .setCustomId(`carcat_${lastCategory[0]}`)
            .setLabel(lastCategory[1].name)
            .setStyle(ButtonStyle.Primary)
            .setEmoji(lastCategory[1].emoji.includes('<') ? lastCategory[1].emoji.match(/:(\d+)>/)[1] : lastCategory[1].emoji)
    );

    return [row1, row2];
}

async function showCategoryItems(interaction, categoryKey) {
    const category = CAR_CATEGORIES[categoryKey];
    
    const itemsList = category.items.map((item, index) => {
        const rarityEmoji = {
            'common': '⚪',
            'uncommon': '🟢',
            'rare': '🔵',
            'epic': '🟣',
            'legendary': '🟡'
        }[item.rarity];

        return (
            `${item.emoji} **${item.name}** ${rarityEmoji}\n` +
            `${item.brand} • $${item.price.toLocaleString()} USD\n` +
            `*${item.description}*\n` +
            `**Bonuses:** Mental -${item.bonuses.mental}% | Hygiene -${item.bonuses.hygiene}% | XP +${item.bonuses.xp}% | Work +${item.bonuses.work}%\n`
        );
    }).join('\n');

    const embed = new EmbedBuilder()
        .setColor('#FF6B35')
        .setTitle(`${category.emoji} ${category.name.toUpperCase()} COLLECTION`)
        .setDescription(
            `${category.description}\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `${itemsList}\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `Select a vehicle below to view financing options!`
        )
        .setFooter({ text: '💳 25% down • Flexible payments • Drive today!' })
        .setTimestamp();

    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId(`caritem_${categoryKey}`)
        .setPlaceholder('🚗 Choose a vehicle...')
        .addOptions(
            category.items.map((item, index) => ({
                label: `${item.brand} ${item.name}`,
                description: `$${item.price.toLocaleString()} • ${item.bonuses.xp}% XP • ${item.bonuses.work}% Work`,
                value: index.toString(),
                emoji: item.emoji.includes('<') ? undefined : item.emoji
            }))
        );

    const backButton = new ButtonBuilder()
        .setCustomId('carback_main')
        .setLabel('← Back to Categories')
        .setStyle(ButtonStyle.Secondary);

    const row1 = new ActionRowBuilder().addComponents(selectMenu);
    const row2 = new ActionRowBuilder().addComponents(backButton);

    await interaction.editReply({
        embeds: [embed],
        components: [row1, row2]
    });
}

async function showItemDetails(interaction, categoryKey, itemIndex) {
    const category = CAR_CATEGORIES[categoryKey];
    const item = category.items[itemIndex];
    
    const priceVXM = await convertUSDtoVXM(item.price, interaction);
    const downPayment = Math.ceil(priceVXM * 0.25);
    const loanAmount = priceVXM - downPayment;
    
    const biweeklyPayments = 24;
    const monthlyPayments = 12;
    
    const biweeklyInterest = 0.05;
    const monthlyInterest = 0.12;
    
    const biweeklyPayment = Math.ceil((loanAmount + (loanAmount * biweeklyInterest)) / biweeklyPayments);
    const monthlyPayment = Math.ceil((loanAmount + (loanAmount * monthlyInterest)) / monthlyPayments);

    const rarityColor = {
        'common': 0x808080,
        'uncommon': 0x00FF00,
        'rare': 0x0000FF,
        'epic': 0x9932CC,
        'legendary': 0xFFD700
    }[item.rarity];

    const embed = new EmbedBuilder()
        .setColor(rarityColor)
        .setTitle(`${item.emoji} ${item.brand} ${item.name}`)
        .setDescription(
            `*${item.description}*\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `💰 **Pricing:**\n` +
            `• MSRP: $${item.price.toLocaleString()} USD\n` +
            `• VXM Price: ${priceVXM.toLocaleString()} VXM\n` +
            `• Down Payment (25%): ${downPayment.toLocaleString()} VXM\n` +
            `• Loan Amount: ${loanAmount.toLocaleString()} VXM\n\n` +
            `📋 **Financing Options:**\n\n` +
            `**Option 1: Biweekly Payments**\n` +
            `• ${biweeklyPayment.toLocaleString()} VXM every 2 weeks\n` +
            `• ${biweeklyPayments} payments (1 year)\n` +
            `• 5% interest rate\n` +
            `• Total: ${(downPayment + (biweeklyPayment * biweeklyPayments)).toLocaleString()} VXM\n\n` +
            `**Option 2: Monthly Payments**\n` +
            `• ${monthlyPayment.toLocaleString()} VXM per month\n` +
            `• ${monthlyPayments} payments (1 year)\n` +
            `• 12% interest rate\n` +
            `• Total: ${(downPayment + (monthlyPayment * monthlyPayments)).toLocaleString()} VXM\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `<a:Coin:1429253214917624020> **Vehicle Benefits:**\n` +
            `• Mental Decay: -${item.bonuses.mental}%\n` +
            `• Hygiene Decay: -${item.bonuses.hygiene}%\n` +
            `• XP Bonus: +${item.bonuses.xp}%\n` +
            `• Work Payout: +${item.bonuses.work}%\n\n` +
            `🏆 **Rarity:** ${item.rarity.toUpperCase()}`
        )
        .setFooter({ text: 'Choose your payment plan below!' })
        .setTimestamp();

    const biweeklyButton = new ButtonBuilder()
        .setCustomId(`carfinance_${categoryKey}_${itemIndex}_biweekly`)
        .setLabel(`Biweekly: ${biweeklyPayment.toLocaleString()} VXM`)
        .setStyle(ButtonStyle.Success)
        .setEmoji('📆');

    const monthlyButton = new ButtonBuilder()
        .setCustomId(`carfinance_${categoryKey}_${itemIndex}_monthly`)
        .setLabel(`Monthly: ${monthlyPayment.toLocaleString()} VXM`)
        .setStyle(ButtonStyle.Primary)
        .setEmoji('📅');

    const backButton = new ButtonBuilder()
        .setCustomId(`carcat_${categoryKey}`)
        .setLabel('← Back to Category')
        .setStyle(ButtonStyle.Secondary);

    const row = new ActionRowBuilder().addComponents(biweeklyButton, monthlyButton, backButton);

    await interaction.editReply( {
        embeds: [embed],
        components: [row]
    });
}

async function processPurchase(interaction, categoryKey, itemIndex, paymentType) {
    try {
        const category = CAR_CATEGORIES[categoryKey];
        const item = category.items[itemIndex];
        
        const priceVXM = await convertUSDtoVXM(item.price, interaction);
        const downPaymentAmount = Math.ceil(priceVXM * 0.25);
        const downPaymentWithFees = calculateWithFees(downPaymentAmount);
        
        const userAccount = await storage.getUserByDiscordId(interaction.user.id);
        
        if (!userAccount) {
            return await interaction.editReply( {
                content: '❌ Account not found! Use `/start` to create an account.',
                embeds: [],
                components: []
            });
        }

        const wallet = await storage.getWallet(userAccount.id);
        const balance = wallet ? parseFloat(wallet.vexiumBalance || 0) : 0;
        
        if (balance < downPaymentWithFees) {
            return await interaction.editReply( {
                content: `❌ Insufficient funds! You need ${downPaymentWithFees.toLocaleString()} VXM for the down payment (${downPaymentAmount.toLocaleString()} VXM + 5% fee).`,
                embeds: [],
                components: []
            });
        }

        const loanAmount = priceVXM - downPaymentAmount;
        const payments = paymentType === 'biweekly' ? 24 : 12;
        const interestRate = paymentType === 'biweekly' ? 0.05 : 0.12;
        const paymentAmount = Math.ceil((loanAmount + (loanAmount * interestRate)) / payments);
        
        const nextPaymentDue = new Date();
        if (paymentType === 'biweekly') {
            nextPaymentDue.setDate(nextPaymentDue.getDate() + 14);
        } else {
            nextPaymentDue.setMonth(nextPaymentDue.getMonth() + 1);
        }

        await storage.deductBalance(userAccount.discordId, downPaymentWithFees);

        const user = await storage.getUser(userAccount.id);
        
        const carData = {
            name: item.name,
            brand: item.brand,
            category: categoryKey,
            price: item.price,
            bonuses: item.bonuses,
            rarity: item.rarity,
            emoji: item.emoji
        };
        
        await storage.createUserCar({
            userId: user.id,
            carId: 0,
            purchasePrice: priceVXM.toString(),
            downPayment: downPaymentAmount.toString(),
            loanAmount: loanAmount.toString(),
            interestRate: interestRate.toString(),
            paymentFrequency: paymentType,
            paymentsRemaining: payments,
            paymentAmount: paymentAmount.toString(),
            nextPaymentDue,
            isPaidOff: false,
            totalPaid: downPaymentAmount.toString(),
            carData: JSON.stringify(carData)
        });

        const successEmbed = new EmbedBuilder()
            .setColor('#00FF00')
            .setTitle(`<a:FireworkStars:1394054510216872088> CONGRATULATIONS! <a:FireworkStars:1394054510216872088>`)
            .setDescription(
                `${item.emoji} **You just drove off with a ${item.brand} ${item.name}!** ${item.emoji}\n\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                `💳 **Financing Summary:**\n` +
                `• Down Payment: ${downPaymentAmount.toLocaleString()} VXM\n` +
                `• Transaction Fee (5%): ${(downPaymentWithFees - downPaymentAmount).toLocaleString()} VXM\n` +
                `• Loan Amount: ${loanAmount.toLocaleString()} VXM\n` +
                `• Payment Plan: ${paymentType === 'biweekly' ? 'Biweekly' : 'Monthly'}\n` +
                `• Interest Rate: ${(interestRate * 100)}%\n` +
                `• Payment Amount: ${paymentAmount.toLocaleString()} VXM\n` +
                `• Payments Remaining: ${payments}\n` +
                `• Next Payment Due: <t:${Math.floor(nextPaymentDue.getTime() / 1000)}:F>\n\n` +
                `<a:Coin:1429253214917624020> **Active Bonuses:**\n` +
                `• Mental Decay: -${item.bonuses.mental}%\n` +
                `• Hygiene Decay: -${item.bonuses.hygiene}%\n` +
                `• XP Bonus: +${item.bonuses.xp}%\n` +
                `• Work Payout: +${item.bonuses.work}%\n\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                `💰 **New Balance:** ${(balance - downPaymentWithFees).toLocaleString()} VXM\n\n` +
                `<a:red_fire:1394057602681536714> **Your car is now in your garage!** <a:red_fire:1394057602681536714>\n` +
                `Use \`/mygarage\` to view all your vehicles!`
            )
            .setFooter({ text: '⚠️ Make sure to pay on time to avoid repossession!' })
            .setTimestamp();

        await interaction.editReply( {
            content: null,
            embeds: [successEmbed],
            components: []
        });

    } catch (error) {
        console.error('Error processing car purchase:', error);
        await interaction.editReply( {
            content: '❌ Failed to complete the purchase. Please try again.',
            embeds: [],
            components: []
        });
    }
}
