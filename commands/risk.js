const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const { calculateRisk, applyRiskModifiers } = require('../utils/calculations');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('risk')
        .setDescription('Risk-based economy commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('rob')
                .setDescription('Attempt to rob another user')
                .addUserOption(option =>
                    option.setName('target')
                        .setDescription('User to rob')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('heist')
                .setDescription('Organize a heist with other users')
                .addIntegerOption(option =>
                    option.setName('participants')
                        .setDescription('Number of participants needed')
                        .setRequired(true)
                        .setMinValue(2)
                        .setMaxValue(10)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('launder')
                .setDescription('Launder money to hide illegal gains')
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Amount to launder')
                        .setRequired(true)
                        .setMinValue(1)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('slut')
                .setDescription('Engage in risky activity for money')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('steal')
                .setDescription('Attempt to steal from the marketplace')
                .addIntegerOption(option =>
                    option.setName('listing_id')
                        .setDescription('Listing ID to steal from')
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

        // Check if user has a wallet
        const wallet = await storage.getWallet(user.id);
        if (!wallet) {
            return await interaction.reply({
                content: '❌ You need to create a wallet first. Please create a verification ticket.',
                ephemeral: true
            });
        }

        // Check cooldowns
        const cooldownKey = `${interaction.user.id}_${subcommand}`;
        const cooldownTime = 300000; // 5 minutes
        const now = Date.now();
        
        if (interaction.client.cooldowns.has(cooldownKey)) {
            const expirationTime = interaction.client.cooldowns.get(cooldownKey) + cooldownTime;
            
            if (now < expirationTime) {
                const timeLeft = (expirationTime - now) / 1000;
                return await interaction.reply({
                    content: `❌ You need to wait ${timeLeft.toFixed(1)} more seconds before using this command again.`,
                    ephemeral: true
                });
            }
        }

        interaction.client.cooldowns.set(cooldownKey, now);

        switch (subcommand) {
            case 'rob':
                const target = interaction.options.getUser('target');
                
                if (target.id === interaction.user.id) {
                    return await interaction.reply({
                        content: '❌ You cannot rob yourself.',
                        ephemeral: true
                    });
                }

                if (target.bot) {
                    return await interaction.reply({
                        content: '❌ You cannot rob bots.',
                        ephemeral: true
                    });
                }

                // Get target user and wallet
                let targetUser = await storage.getUserByDiscordId(target.id);
                if (!targetUser) {
                    return await interaction.reply({
                        content: '❌ Target user is not registered.',
                        ephemeral: true
                    });
                }

                const targetWallet = await storage.getWallet(targetUser.id);
                if (!targetWallet) {
                    return await interaction.reply({
                        content: '❌ Target user doesn\'t have a wallet.',
                        ephemeral: true
                    });
                }

                const targetBalance = parseFloat(targetWallet.vexiumBalance);
                if (targetBalance < 1) {
                    return await interaction.reply({
                        content: '❌ Target user has no money to rob.',
                        ephemeral: true
                    });
                }

                // Calculate success probability and potential gain
                const robSuccessRate = calculateRisk('rob', wallet, targetWallet);
                const isRobSuccessful = Math.random() < robSuccessRate;

                if (isRobSuccessful) {
                    // Successful rob
                    const stolenAmount = Math.min(targetBalance * 0.1, 50); // Max 10% or 50 VXM
                    const actualAmount = Math.min(stolenAmount, targetBalance);

                    // Update balances
                    await storage.updateWallet(user.id, {
                        vexiumBalance: (parseFloat(wallet.vexiumBalance) + actualAmount).toString()
                    });

                    await storage.updateWallet(targetUser.id, {
                        vexiumBalance: (targetBalance - actualAmount).toString()
                    });

                    // Create transaction record
                    await storage.createTransaction({
                        fromUserId: targetUser.id,
                        toUserId: user.id,
                        amount: actualAmount.toString(),
                        transactionType: 'rob_success',
                        description: `Robbery of ${target.username}`,
                        status: 'completed'
                    });

                    const successEmbed = new EmbedBuilder()
                        .setTitle('🎭 Robbery Successful')
                        .setDescription(`You successfully robbed ${target.username}!`)
                        .addFields(
                            { name: 'Amount Stolen', value: `${actualAmount} VXM`, inline: true },
                            { name: 'Your New Balance', value: `${(parseFloat(wallet.vexiumBalance) + actualAmount).toFixed(2)} VXM`, inline: true }
                        )
                        .setColor('#00ff00')
                        .setTimestamp();

                    await interaction.reply({ embeds: [successEmbed] });
                } else {
                    // Failed rob - user loses money
                    const penalty = Math.min(parseFloat(wallet.vexiumBalance) * 0.05, 25);
                    
                    await storage.updateWallet(user.id, {
                        vexiumBalance: (parseFloat(wallet.vexiumBalance) - penalty).toString()
                    });

                    // Create transaction record
                    await storage.createTransaction({
                        fromUserId: user.id,
                        toUserId: null,
                        amount: penalty.toString(),
                        transactionType: 'rob_failure',
                        description: `Failed robbery penalty`,
                        status: 'completed'
                    });

                    const failureEmbed = new EmbedBuilder()
                        .setTitle('🚨 Robbery Failed')
                        .setDescription(`You were caught trying to rob ${target.username}!`)
                        .addFields(
                            { name: 'Penalty', value: `${penalty} VXM`, inline: true },
                            { name: 'Your New Balance', value: `${(parseFloat(wallet.vexiumBalance) - penalty).toFixed(2)} VXM`, inline: true }
                        )
                        .setColor('#ff0000')
                        .setTimestamp();

                    await interaction.reply({ embeds: [failureEmbed] });
                }
                break;

            case 'heist':
                const participants = interaction.options.getInteger('participants');
                
                const heistEmbed = new EmbedBuilder()
                    .setTitle('🏦 Heist Organized')
                    .setDescription(`${interaction.user.username} is organizing a heist!`)
                    .addFields(
                        { name: 'Participants Needed', value: participants.toString(), inline: true },
                        { name: 'Time Limit', value: '5 minutes', inline: true },
                        { name: 'Potential Reward', value: '100-1000 VXM', inline: true }
                    )
                    .setColor('#ff9900')
                    .setFooter({ text: 'React with 🔫 to join the heist!' })
                    .setTimestamp();

                const heistMessage = await interaction.reply({ embeds: [heistEmbed], fetchReply: true });
                await heistMessage.react('🔫');

                // Set up reaction collector
                const filter = (reaction, user) => {
                    return reaction.emoji.name === '🔫' && !user.bot;
                };

                const collector = heistMessage.createReactionCollector({ filter, time: 300000 });

                collector.on('collect', async (reaction, user) => {
                    // Handle heist participants
                    console.log(`${user.username} joined the heist`);
                });

                collector.on('end', async (collected) => {
                    const participantCount = collected.first()?.count - 1 || 0; // Subtract bot reaction
                    
                    if (participantCount >= participants) {
                        // Heist successful
                        const heistReward = Math.floor(Math.random() * 900) + 100; // 100-1000 VXM
                        const rewardPerPerson = heistReward / (participantCount + 1);

                        const resultEmbed = new EmbedBuilder()
                            .setTitle('🎉 Heist Successful!')
                            .setDescription(`The heist was successful! ${heistReward} VXM was stolen.`)
                            .addFields(
                                { name: 'Reward Per Person', value: `${rewardPerPerson.toFixed(2)} VXM`, inline: true },
                                { name: 'Total Participants', value: (participantCount + 1).toString(), inline: true }
                            )
                            .setColor('#00ff00')
                            .setTimestamp();

                        await interaction.editReply({ embeds: [resultEmbed] });
                    } else {
                        // Heist failed
                        const failEmbed = new EmbedBuilder()
                            .setTitle('🚨 Heist Failed')
                            .setDescription(`Not enough participants joined the heist. Need ${participants}, got ${participantCount}.`)
                            .setColor('#ff0000')
                            .setTimestamp();

                        await interaction.editReply({ embeds: [failEmbed] });
                    }
                });
                break;

            case 'launder':
                const launderAmount = interaction.options.getNumber('amount');
                
                if (parseFloat(wallet.vexiumBalance) < launderAmount) {
                    return await interaction.reply({
                        content: '❌ Insufficient funds to launder.',
                        ephemeral: true
                    });
                }

                // Laundering has a cost (10-30% fee)
                const launderFee = launderAmount * (0.1 + Math.random() * 0.2);
                const cleanAmount = launderAmount - launderFee;

                await storage.updateWallet(user.id, {
                    vexiumBalance: (parseFloat(wallet.vexiumBalance) - launderFee).toString()
                });

                // Create transaction record
                await storage.createTransaction({
                    fromUserId: user.id,
                    toUserId: null,
                    amount: launderFee.toString(),
                    transactionType: 'money_laundering',
                    description: `Money laundering fee`,
                    status: 'completed'
                });

                const launderEmbed = new EmbedBuilder()
                    .setTitle('💸 Money Laundered')
                    .setDescription(`You have laundered ${launderAmount} VXM`)
                    .addFields(
                        { name: 'Laundering Fee', value: `${launderFee.toFixed(2)} VXM`, inline: true },
                        { name: 'Clean Amount', value: `${cleanAmount.toFixed(2)} VXM`, inline: true },
                        { name: 'Your New Balance', value: `${(parseFloat(wallet.vexiumBalance) - launderFee).toFixed(2)} VXM`, inline: true }
                    )
                    .setColor('#9945ff')
                    .setTimestamp();

                await interaction.reply({ embeds: [launderEmbed] });
                break;

            case 'slut':
                const slutSuccessRate = 0.6; // 60% success rate
                const isSlutSuccessful = Math.random() < slutSuccessRate;

                if (isSlutSuccessful) {
                    const reward = Math.floor(Math.random() * 50) + 10; // 10-60 VXM
                    
                    await storage.updateWallet(user.id, {
                        vexiumBalance: (parseFloat(wallet.vexiumBalance) + reward).toString()
                    });

                    // Create transaction record
                    await storage.createTransaction({
                        fromUserId: null,
                        toUserId: user.id,
                        amount: reward.toString(),
                        transactionType: 'slut_success',
                        description: 'Risky activity reward',
                        status: 'completed'
                    });

                    const slutSuccessEmbed = new EmbedBuilder()
                        .setTitle('💋 Activity Successful')
                        .setDescription('Your risky activity paid off!')
                        .addFields(
                            { name: 'Reward', value: `${reward} VXM`, inline: true },
                            { name: 'Your New Balance', value: `${(parseFloat(wallet.vexiumBalance) + reward).toFixed(2)} VXM`, inline: true }
                        )
                        .setColor('#ff69b4')
                        .setTimestamp();

                    await interaction.reply({ embeds: [slutSuccessEmbed] });
                } else {
                    const penalty = Math.floor(Math.random() * 30) + 5; // 5-35 VXM
                    
                    await storage.updateWallet(user.id, {
                        vexiumBalance: (parseFloat(wallet.vexiumBalance) - penalty).toString()
                    });

                    // Create transaction record
                    await storage.createTransaction({
                        fromUserId: user.id,
                        toUserId: null,
                        amount: penalty.toString(),
                        transactionType: 'slut_failure',
                        description: 'Risky activity penalty',
                        status: 'completed'
                    });

                    const slutFailEmbed = new EmbedBuilder()
                        .setTitle('🚨 Activity Failed')
                        .setDescription('Your risky activity backfired!')
                        .addFields(
                            { name: 'Penalty', value: `${penalty} VXM`, inline: true },
                            { name: 'Your New Balance', value: `${(parseFloat(wallet.vexiumBalance) - penalty).toFixed(2)} VXM`, inline: true }
                        )
                        .setColor('#ff0000')
                        .setTimestamp();

                    await interaction.reply({ embeds: [slutFailEmbed] });
                }
                break;

            case 'steal':
                const listingId = interaction.options.getInteger('listing_id');
                const listing = await storage.getMarketplaceListing(listingId);

                if (!listing) {
                    return await interaction.reply({
                        content: '❌ Listing not found.',
                        ephemeral: true
                    });
                }

                if (listing.status !== 'active') {
                    return await interaction.reply({
                        content: '❌ This listing is not active.',
                        ephemeral: true
                    });
                }

                if (listing.sellerId === user.id) {
                    return await interaction.reply({
                        content: '❌ You cannot steal from your own listing.',
                        ephemeral: true
                    });
                }

                const stealSuccessRate = 0.3; // 30% success rate
                const isStealSuccessful = Math.random() < stealSuccessRate;

                if (isStealSuccessful) {
                    // Successful steal
                    await storage.updateMarketplaceListing(listingId, {
                        status: 'stolen'
                    });

                    // Create transaction record
                    await storage.createTransaction({
                        fromUserId: null,
                        toUserId: user.id,
                        amount: listing.price,
                        transactionType: 'marketplace_theft',
                        description: `Stole ${listing.itemName}`,
                        status: 'completed'
                    });

                    const stealSuccessEmbed = new EmbedBuilder()
                        .setTitle('🥷 Theft Successful')
                        .setDescription(`You successfully stole **${listing.itemName}**!`)
                        .addFields(
                            { name: 'Item Value', value: `${listing.price} VXM`, inline: true },
                            { name: 'Risk Level', value: 'Very High', inline: true }
                        )
                        .setColor('#00ff00')
                        .setTimestamp();

                    await interaction.reply({ embeds: [stealSuccessEmbed] });
                } else {
                    // Failed steal - heavy penalty
                    const penalty = Math.min(parseFloat(wallet.vexiumBalance) * 0.2, 100);
                    
                    await storage.updateWallet(user.id, {
                        vexiumBalance: (parseFloat(wallet.vexiumBalance) - penalty).toString()
                    });

                    // Create transaction record
                    await storage.createTransaction({
                        fromUserId: user.id,
                        toUserId: null,
                        amount: penalty.toString(),
                        transactionType: 'theft_failure',
                        description: `Failed theft penalty`,
                        status: 'completed'
                    });

                    const stealFailEmbed = new EmbedBuilder()
                        .setTitle('🚨 Theft Failed')
                        .setDescription('You were caught trying to steal from the marketplace!')
                        .addFields(
                            { name: 'Penalty', value: `${penalty} VXM`, inline: true },
                            { name: 'Your New Balance', value: `${(parseFloat(wallet.vexiumBalance) - penalty).toFixed(2)} VXM`, inline: true }
                        )
                        .setColor('#ff0000')
                        .setTimestamp();

                    await interaction.reply({ embeds: [stealFailEmbed] });
                }
                break;
        }
    }
};
