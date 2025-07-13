const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');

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

        // Check if user has linked wallet
        if (!wallet || !wallet.isLinked) {
            return await interaction.reply({
                content: '❌ You need to link your Phantom wallet first to use risk commands. Use `,linkwallet` to get started.',
                ephemeral: true
            });
        }

        const tokenManager = interaction.client.tokenManager;

        switch (subcommand) {
            case 'rob':
                await handleRob(interaction, user, tokenManager);
                break;
            case 'heist':
                await handleHeist(interaction, user, tokenManager);
                break;
            case 'launder':
                await handleLaunder(interaction, user, tokenManager);
                break;
            case 'slut':
                await handleSlut(interaction, user, tokenManager);
                break;
            case 'steal':
                await handleSteal(interaction, user, tokenManager);
                break;
        }
    }
};

async function handleRob(interaction, user, tokenManager) {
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

    // Get target user balance
    const targetBalance = await tokenManager.getBalance(target.id);
    if (!targetBalance.success || !targetBalance.isLinked) {
        return await interaction.reply({
            content: '❌ Target user doesn\'t have a linked wallet.',
            ephemeral: true
        });
    }

    if (targetBalance.balance < 1) {
        return await interaction.reply({
            content: '❌ Target user has no money to rob.',
            ephemeral: true
        });
    }

    // Calculate success probability and potential gain
    const robSuccessRate = 0.6; // 60% success rate
    const isRobSuccessful = Math.random() < robSuccessRate;

    if (isRobSuccessful) {
        // Successful rob - use USD-based reward
        const usdAmount = tokenManager.USD_REWARDS.RISK.ROB; // $0.75
        const stolenAmount = Math.min(targetBalance.balance * 0.1, tokenManager.usdToTokens(usdAmount)); // Max 10% or USD equivalent
        
        // Transfer tokens from target to robber
        const transfer = await tokenManager.transferTokens(
            target.id,
            interaction.user.id,
            stolenAmount,
            `Robbery by ${interaction.user.username}`
        );

        if (!transfer.success) {
            return await interaction.reply({
                content: `❌ Robbery failed: ${transfer.error}`,
                ephemeral: true
            });
        }

        const successEmbed = new EmbedBuilder()
            .setTitle('🎭 Robbery Successful')
            .setDescription(`You successfully robbed ${target.username}!`)
            .addFields(
                { name: '💰 Amount Stolen', value: `${stolenAmount} Vexium`, inline: true },
                { name: '💼 Your New Balance', value: `${transfer.recipientBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();

        if (transfer.txHash && !transfer.txHash.startsWith('simulated_')) {
            successEmbed.addFields({
                name: '🔗 Transaction', 
                value: `[View on Solscan](${transfer.explorerUrl})`,
                inline: false
            });
        }

        await interaction.reply({ embeds: [successEmbed] });
    } else {
        // Failed rob - user loses money (USD-based penalty)
        const penaltyUsd = tokenManager.USD_REWARDS.RISK.ROB * 0.5; // $0.375 penalty
        const penalty = tokenManager.usdToTokens(penaltyUsd);
        
        const loss = await tokenManager.removeTokens(
            interaction.user.id,
            penalty,
            'Failed robbery penalty',
            'penalty'
        );

        if (!loss.success) {
            return await interaction.reply({
                content: `❌ Robbery failed and you couldn't pay the penalty: ${loss.error}`,
                ephemeral: true
            });
        }

        const failureEmbed = new EmbedBuilder()
            .setTitle('🚨 Robbery Failed')
            .setDescription(`You were caught trying to rob ${target.username}!`)
            .addFields(
                { name: '💸 Penalty', value: `${penalty} Vexium`, inline: true },
                { name: '💼 Your New Balance', value: `${loss.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#ff0000')
            .setTimestamp();

        await interaction.reply({ embeds: [failureEmbed] });
    }
}

async function handleHeist(interaction, user, tokenManager) {
    const participants = interaction.options.getInteger('participants');
    
    // Calculate success probability based on participants
    const baseSuccessRate = 0.3; // 30% base success rate
    const successRate = Math.min(0.8, baseSuccessRate + (participants * 0.08)); // Max 80% with 10 participants
    
    const isSuccessful = Math.random() < successRate;
    
    if (isSuccessful) {
        // Successful heist - use USD-based reward
        const usdAmount = tokenManager.USD_REWARDS.RISK.HEIST; // $2.00
        const heistReward = tokenManager.usdToTokens(usdAmount);
        
        const reward = await tokenManager.addTokens(
            interaction.user.id,
            heistReward,
            'Heist reward',
            'heist'
        );

        if (!reward.success) {
            return await interaction.reply({
                content: `❌ Heist failed: ${reward.error}`,
                ephemeral: true
            });
        }

        const successEmbed = new EmbedBuilder()
            .setTitle('🎯 Heist Successful!')
            .setDescription(`You and your ${participants} accomplices pulled off the perfect heist!`)
            .addFields(
                { name: '💰 Your Share', value: `${heistReward} Vexium`, inline: true },
                { name: '👥 Participants', value: `${participants} people`, inline: true },
                { name: '📊 Success Rate', value: `${(successRate * 100).toFixed(1)}%`, inline: true },
                { name: '💼 New Balance', value: `${reward.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();

        if (reward.txHash && !reward.txHash.startsWith('simulated_')) {
            successEmbed.addFields({
                name: '🔗 Transaction', 
                value: `[View on Solscan](${reward.explorerUrl})`,
                inline: false
            });
        }

        await interaction.reply({ embeds: [successEmbed] });
    } else {
        // Failed heist - user loses money (USD-based penalty)
        const penaltyUsd = tokenManager.USD_REWARDS.RISK.HEIST * 0.5; // $1.00 penalty
        const penalty = tokenManager.usdToTokens(penaltyUsd);
        
        const loss = await tokenManager.removeTokens(
            interaction.user.id,
            penalty,
            'Failed heist penalty',
            'penalty'
        );

        if (!loss.success) {
            return await interaction.reply({
                content: `❌ Heist failed and you couldn't pay the penalty: ${loss.error}`,
                ephemeral: true
            });
        }

        const failureEmbed = new EmbedBuilder()
            .setTitle('🚨 Heist Failed!')
            .setDescription(`The heist was a disaster! You and your ${participants} accomplices got caught!`)
            .addFields(
                { name: '💸 Penalty', value: `${penalty} Vexium`, inline: true },
                { name: '👥 Participants', value: `${participants} people`, inline: true },
                { name: '📊 Success Rate', value: `${(successRate * 100).toFixed(1)}%`, inline: true },
                { name: '💼 New Balance', value: `${loss.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#ff0000')
            .setTimestamp();

        await interaction.reply({ embeds: [failureEmbed] });
    }
}

async function handleLaunder(interaction, user, tokenManager) {
    const amount = interaction.options.getNumber('amount');
    
    // Check if user has enough balance
    const balanceCheck = await tokenManager.hasBalance(interaction.user.id, amount);
    if (!balanceCheck.success || !balanceCheck.hasBalance) {
        return await interaction.reply({
            content: `❌ Insufficient balance. You need ${amount} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
            ephemeral: true
        });
    }

    // Laundering fee (10% of amount)
    const fee = amount * 0.1;
    const laundered = amount - fee;

    // Remove original amount and add laundered amount
    const removal = await tokenManager.removeTokens(
        interaction.user.id,
        amount,
        'Money laundering - dirty money',
        'laundering'
    );

    if (!removal.success) {
        return await interaction.reply({
            content: `❌ Laundering failed: ${removal.error}`,
            ephemeral: true
        });
    }

    const addition = await tokenManager.addTokens(
        interaction.user.id,
        laundered,
        'Money laundering - clean money',
        'laundering'
    );

    if (!addition.success) {
        return await interaction.reply({
            content: `❌ Laundering failed: ${addition.error}`,
            ephemeral: true
        });
    }

    const launderEmbed = new EmbedBuilder()
        .setTitle('🧽 Money Laundered')
        .setDescription('Your dirty money has been cleaned!')
        .addFields(
            { name: '💰 Original Amount', value: `${amount} Vexium`, inline: true },
            { name: '💸 Laundering Fee', value: `${fee} Vexium`, inline: true },
            { name: '✨ Clean Money', value: `${laundered} Vexium`, inline: true },
            { name: '💼 New Balance', value: `${addition.newBalance.toFixed(2)} Vexium`, inline: true }
        )
        .setColor('#4a90e2')
        .setTimestamp();

    if (addition.txHash && !addition.txHash.startsWith('simulated_')) {
        launderEmbed.addFields({
            name: '🔗 Transaction', 
            value: `[View on Solscan](${addition.explorerUrl})`,
            inline: false
        });
    }

    await interaction.reply({ embeds: [launderEmbed] });
}

async function handleSlut(interaction, user, tokenManager) {
    const outcomes = [
        { success: true, usdAmount: 0.40, message: 'You earned money through risky activities!' },
        { success: true, usdAmount: 0.50, message: 'A generous client paid well!' },
        { success: true, usdAmount: 0.60, message: 'You hit the jackpot with premium services!' },
        { success: false, usdAmount: 0.20, message: 'You got caught and had to pay a fine!' },
        { success: false, usdAmount: 0.30, message: 'Things went wrong and you lost money!' }
    ];

    const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
    const tokenAmount = tokenManager.usdToTokens(outcome.usdAmount);
    
    let result;
    if (outcome.success) {
        result = await tokenManager.addTokens(
            interaction.user.id,
            tokenAmount,
            'Risky activity earnings',
            'risk_activity'
        );
    } else {
        result = await tokenManager.removeTokens(
            interaction.user.id,
            tokenAmount,
            'Risky activity penalty',
            'risk_penalty'
        );
    }

    if (!result.success) {
        return await interaction.reply({
            content: `❌ Activity failed: ${result.error}`,
            ephemeral: true
        });
    }

    const embed = new EmbedBuilder()
        .setTitle(outcome.success ? '💰 Risky Activity Success' : '💸 Risky Activity Failed')
        .setDescription(outcome.message)
        .addFields(
            { name: outcome.success ? '💰 Earned' : '💸 Lost', value: `${outcome.amount} Vexium`, inline: true },
            { name: '💼 New Balance', value: `${result.newBalance.toFixed(2)} Vexium`, inline: true }
        )
        .setColor(outcome.success ? '#00ff00' : '#ff0000')
        .setTimestamp();

    if (result.txHash && !result.txHash.startsWith('simulated_')) {
        embed.addFields({
            name: '🔗 Transaction', 
            value: `[View on Solscan](${result.explorerUrl})`,
            inline: false
        });
    }

    await interaction.reply({ embeds: [embed] });
}

async function handleSteal(interaction, user, tokenManager) {
    const listingId = interaction.options.getInteger('listing_id');
    
    return await interaction.reply({
        content: '🚧 Marketplace stealing functionality coming soon!',
        ephemeral: true
    });
}