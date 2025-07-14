const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const storage = require('../server/storage');
const TatsuDesignSystem = require('../utils/tatsuDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('leaderboards')
        .setDescription('🏆 View trading leaderboards and competitions')
        .addSubcommand(subcommand =>
            subcommand
                .setName('wealth')
                .setDescription('💰 Top traders by total portfolio value')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('returns')
                .setDescription('📈 Best performing traders by percentage returns')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('streaks')
                .setDescription('🔥 Longest daily claim streaks')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('competitions')
                .setDescription('🎯 Active trading competitions')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('follow')
                .setDescription('👥 Follow top traders')
                .addUserOption(option =>
                    option
                        .setName('trader')
                        .setDescription('Trader to follow')
                        .setRequired(true)
                )
                .addIntegerOption(option =>
                    option
                        .setName('copy_percentage')
                        .setDescription('Percentage of your trades to copy (1-50%)')
                        .setMinValue(1)
                        .setMaxValue(50)
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('unfollow')
                .setDescription('❌ Stop following a trader')
                .addUserOption(option =>
                    option
                        .setName('trader')
                        .setDescription('Trader to unfollow')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('following')
                .setDescription('👀 View traders you are following')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const tatsuDesign = new TatsuDesignSystem(interaction.client);

        // Get user from database with error handling
        let user;
        try {
            // Clear cache and get fresh storage instance
            delete require.cache[require.resolve('../server/storage')];
            const { storage } = require('../server/storage');
            user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }
        } catch (storageError) {
            console.error('Storage error in leaderboards command:', storageError);
            await SafeInteractionHandler.safeReply(interaction, {
                content: 'Database connection issue. Please try again in a moment.',
                ephemeral: true
            });
            return;
        }

        const socialTrading = interaction.client.socialTrading;
        if (!socialTrading) {
            await SafeInteractionHandler.safeReply(interaction, {
                content: 'Social trading features are currently unavailable. Please try again later.',
                ephemeral: true
            });
            return;
        }

        switch (subcommand) {
            case 'wealth':
                await handleWealthLeaderboard(interaction, socialTrading, tatsuDesign);
                break;
            case 'returns':
                await handleReturnsLeaderboard(interaction, socialTrading, tatsuDesign);
                break;
            case 'streaks':
                await handleStreaksLeaderboard(interaction, socialTrading, tatsuDesign);
                break;
            case 'competitions':
                await handleCompetitions(interaction, socialTrading, tatsuDesign);
                break;
            case 'follow':
                await handleFollowTrader(interaction, user, socialTrading, tatsuDesign);
                break;
            case 'unfollow':
                await handleUnfollowTrader(interaction, user, socialTrading, tatsuDesign);
                break;
            case 'following':
                await handleViewFollowing(interaction, user, socialTrading, tatsuDesign);
                break;
        }
    }
};

async function handleWealthLeaderboard(interaction, socialTrading, tatsuDesign) {
    const leaderboard = socialTrading.getLeaderboard('portfolio', 20);
    const userRank = socialTrading.getUserRank(interaction.user.id, 'portfolio');
    
    const embed = new EmbedBuilder()
        .setTitle('💰 Wealth Leaderboard')
        .setDescription('**Top traders by total portfolio value**')
        .setColor('#FFD700')
        .setTimestamp();

    if (leaderboard.length === 0) {
        embed.addFields({
            name: '📊 No Data',
            value: 'No traders found with active portfolios.',
            inline: false
        });
    } else {
        let leaderboardText = '';
        
        leaderboard.forEach((trader, index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            const totalValue = trader.totalValue.toLocaleString();
            const returnText = trader.portfolioReturn >= 0 ? 
                `+${trader.portfolioReturn.toLocaleString()}` : 
                `${trader.portfolioReturn.toLocaleString()}`;
            
            leaderboardText += `${medal} **${trader.username}**\n`;
            leaderboardText += `💰 ${totalValue} Vexium\n`;
            leaderboardText += `📈 ${returnText} return\n\n`;
        });

        embed.addFields({
            name: '🏆 Top Traders',
            value: leaderboardText,
            inline: false
        });
    }

    // User's rank
    if (userRank) {
        embed.addFields({
            name: '📊 Your Rank',
            value: `**#${userRank}** out of ${leaderboard.length} traders`,
            inline: false
        });
    }

    const buttons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('leaderboard_returns')
                .setLabel('Returns Board')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📈'),
            new ButtonBuilder()
                .setCustomId('leaderboard_competitions')
                .setLabel('Competitions')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🎯'),
            new ButtonBuilder()
                .setCustomId('leaderboard_follow_top')
                .setLabel('Follow Top Trader')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('👥')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [buttons]
    });
}

async function handleReturnsLeaderboard(interaction, socialTrading, tatsuDesign) {
    const leaderboard = socialTrading.getLeaderboard('profit', 20);
    
    const embed = new EmbedBuilder()
        .setTitle('📈 Returns Leaderboard')
        .setDescription('**Best performing traders by percentage returns**')
        .setColor('#57F287')
        .setTimestamp();

    if (leaderboard.length === 0) {
        embed.addFields({
            name: '📊 No Data',
            value: 'No traders found with measurable returns.',
            inline: false
        });
    } else {
        let leaderboardText = '';
        
        leaderboard.forEach((trader, index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            const percentage = trader.returnPercentage.toFixed(2);
            const isProfit = trader.returnPercentage >= 0;
            const arrow = isProfit ? '📈' : '📉';
            const sign = isProfit ? '+' : '';
            
            leaderboardText += `${medal} **${trader.username}**\n`;
            leaderboardText += `${arrow} ${sign}${percentage}%\n`;
            leaderboardText += `💰 ${sign}${trader.totalReturn.toLocaleString()} Vexium\n\n`;
        });

        embed.addFields({
            name: '🏆 Top Performers',
            value: leaderboardText,
            inline: false
        });
    }

    const buttons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('leaderboard_wealth')
                .setLabel('Wealth Board')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('💰'),
            new ButtonBuilder()
                .setCustomId('copy_trade_setup')
                .setLabel('Copy Trading')
                .setStyle(ButtonStyle.Success)
                .setEmoji('📋')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [buttons]
    });
}

async function handleStreaksLeaderboard(interaction, socialTrading, tatsuDesign) {
    const leaderboard = socialTrading.getLeaderboard('streak', 20);
    
    const embed = new EmbedBuilder()
        .setTitle('🔥 Streak Leaderboard')
        .setDescription('**Longest daily claim streaks**')
        .setColor('#FEE75C')
        .setTimestamp();

    if (leaderboard.length === 0) {
        embed.addFields({
            name: '📊 No Data',
            value: 'No active streaks found.',
            inline: false
        });
    } else {
        let leaderboardText = '';
        
        leaderboard.forEach((trader, index) => {
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
            const streakEmoji = trader.streak >= 30 ? '🔥' : 
                               trader.streak >= 14 ? '⚡' : 
                               trader.streak >= 7 ? '✨' : '🌟';
            
            leaderboardText += `${medal} **${trader.username}**\n`;
            leaderboardText += `${streakEmoji} ${trader.streak} days\n\n`;
        });

        embed.addFields({
            name: '🏆 Streak Champions',
            value: leaderboardText,
            inline: false
        });
    }

    embed.addFields({
        name: '🎯 Streak Rewards',
        value: '🌟 **7 days**: 1.5x daily bonus\n⚡ **14 days**: 2x daily bonus\n🔥 **30 days**: 3x daily bonus + special badge',
        inline: false
    });

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed]
    });
}

async function handleCompetitions(interaction, socialTrading, tatsuDesign) {
    const competitions = socialTrading.getActiveCompetitions();
    
    const embed = new EmbedBuilder()
        .setTitle('🎯 Trading Competitions')
        .setDescription('**Active competitions and prizes**')
        .setColor('#9945FF')
        .setTimestamp();

    if (competitions.length === 0) {
        embed.addFields({
            name: '📊 No Active Competitions',
            value: 'No trading competitions are currently running.\nNew competitions start regularly!',
            inline: false
        });
    } else {
        competitions.forEach(comp => {
            const timeLeft = Math.floor(comp.timeLeft / (1000 * 60 * 60));
            const prizeText = `🥇 ${comp.prizePool * 0.5} | 🥈 ${comp.prizePool * 0.3} | 🥉 ${comp.prizePool * 0.2}`;
            
            embed.addFields({
                name: `🏆 ${comp.name}`,
                value: `${comp.description}\n💰 **Entry Fee**: ${comp.entryFee} Vexium\n🎁 **Prizes**: ${prizeText}\n👥 **Participants**: ${comp.participants}\n⏰ **Time Left**: ${timeLeft} hours`,
                inline: false
            });
        });
    }

    const buttons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('join_competition')
                .setLabel('Join Competition')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🎯'),
            new ButtonBuilder()
                .setCustomId('competition_history')
                .setLabel('Past Winners')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🏆')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [buttons]
    });
}

async function handleFollowTrader(interaction, user, socialTrading, tatsuDesign) {
    const targetUser = interaction.options.getUser('trader');
    const copyPercentage = interaction.options.getInteger('copy_percentage') || 10;
    
    if (targetUser.id === user.discordId) {
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ You cannot follow yourself!',
            ephemeral: true
        });
        return;
    }

    // Check if target user exists in database
    const targetUserData = await storage.getUserByDiscordId(targetUser.id);
    if (!targetUserData) {
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ This user is not registered in the system.',
            ephemeral: true
        });
        return;
    }

    const success = await socialTrading.followUser(user.id, targetUserData.id, copyPercentage);
    
    if (success) {
        const embed = new EmbedBuilder()
            .setTitle('✅ Now Following Trader')
            .setDescription(`You are now following **${targetUser.username}**`)
            .setColor('#57F287')
            .addFields({
                name: '📊 Copy Settings',
                value: `**Copy Percentage**: ${copyPercentage}%\n**Status**: Active`,
                inline: false
            })
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed]
        });
    } else {
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Failed to follow trader. Please try again.',
            ephemeral: true
        });
    }
}

async function handleUnfollowTrader(interaction, user, socialTrading, tatsuDesign) {
    const targetUser = interaction.options.getUser('trader');
    
    const targetUserData = await storage.getUserByDiscordId(targetUser.id);
    if (!targetUserData) {
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ This user is not registered in the system.',
            ephemeral: true
        });
        return;
    }

    const success = await socialTrading.unfollowUser(user.id, targetUserData.id);
    
    if (success) {
        await SafeInteractionHandler.safeReply(interaction, {
            content: `✅ You have stopped following **${targetUser.username}**`,
            ephemeral: true
        });
    } else {
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ You are not following this trader.',
            ephemeral: true
        });
    }
}

async function handleViewFollowing(interaction, user, socialTrading, tatsuDesign) {
    const following = socialTrading.getFollowing(user.id);
    
    const embed = new EmbedBuilder()
        .setTitle('👥 Following')
        .setDescription('**Traders you are currently following**')
        .setColor('#5865F2')
        .setTimestamp();

    if (following.length === 0) {
        embed.addFields({
            name: '📊 No Following',
            value: 'You are not following any traders yet.\nUse `/leaderboards follow` to start copy trading!',
            inline: false
        });
    } else {
        let followingText = '';
        
        for (const follow of following) {
            const targetUser = await storage.getUserById(follow.targetUserId);
            if (targetUser) {
                const daysSince = Math.floor((Date.now() - follow.startDate) / (1000 * 60 * 60 * 24));
                followingText += `👤 **${targetUser.username}**\n`;
                followingText += `📊 Copy: ${follow.copyPercentage}%\n`;
                followingText += `📅 Since: ${daysSince} days ago\n\n`;
            }
        }

        embed.addFields({
            name: '👥 Your Follows',
            value: followingText,
            inline: false
        });
    }

    const buttons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('manage_following')
                .setLabel('Manage Following')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('⚙️'),
            new ButtonBuilder()
                .setCustomId('find_traders')
                .setLabel('Find Traders')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🔍')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [buttons]
    });
}