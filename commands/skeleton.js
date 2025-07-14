const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('skeleton')
        .setDescription('🔄 Demo dynamic loading skeletons for smooth UI transitions')
        .addStringOption(option =>
            option.setName('type')
                .setDescription('Choose a skeleton type to demonstrate')
                .setRequired(false)
                .addChoices(
                    { name: 'Economy Skeleton', value: 'economy' },
                    { name: 'Profile Skeleton', value: 'profile' },
                    { name: 'Banking Skeleton', value: 'banking' },
                    { name: 'Marketplace Skeleton', value: 'marketplace' },
                    { name: 'NFT Skeleton', value: 'nft' },
                    { name: 'Leaderboard Skeleton', value: 'leaderboard' },
                    { name: 'Animated Skeleton', value: 'animated' },
                    { name: 'Transition Demo', value: 'transition' }
                )
        ),

    async execute(interaction) {
        const type = interaction.options?.getString?.('type') || interaction.args?.[0]?.toLowerCase() || 'main';
        
        const skeletonLoader = interaction.client.skeletonLoader;
        
        try {
            switch (type) {
                case 'economy':
                    await showEconomySkeleton(interaction, skeletonLoader);
                    break;
                case 'profile':
                    await showProfileSkeleton(interaction, skeletonLoader);
                    break;
                case 'banking':
                    await showBankingSkeleton(interaction, skeletonLoader);
                    break;
                case 'marketplace':
                    await showMarketplaceSkeleton(interaction, skeletonLoader);
                    break;
                case 'nft':
                    await showNFTSkeleton(interaction, skeletonLoader);
                    break;
                case 'leaderboard':
                    await showLeaderboardSkeleton(interaction, skeletonLoader);
                    break;
                case 'animated':
                    await showAnimatedSkeleton(interaction, skeletonLoader);
                    break;
                case 'transition':
                    await showTransitionDemo(interaction, skeletonLoader);
                    break;
                default:
                    await showMainSkeleton(interaction, skeletonLoader);
            }
        } catch (error) {
            console.error('Error in skeleton command:', error);
            const errorMessage = {
                content: '❌ Skeleton demo failed. Please try again.',
                ephemeral: true
            };
            
            if (interaction.reply) {
                await SafeInteractionHandler.safeReply(interaction, errorMessage);
            } else if (interaction.channel) {
                await interaction.channel.send(errorMessage);
            }
        }
    }
};

async function showMainSkeleton(interaction, skeletonLoader) {
    const embed = new EmbedBuilder()
        .setTitle('🔄 Dynamic Loading Skeletons')
        .setDescription('Experience smooth UI transitions with dynamic loading states!')
        .addFields(
            { name: '✨ Features', value: 'Placeholder content that mimics final layout structure', inline: false },
            { name: '🎯 Benefits', value: 'Reduced perceived loading time and smoother UX', inline: false },
            { name: '🎨 Types', value: 'Economy, Profile, Banking, Marketplace, NFT, and more', inline: false }
        )
        .setColor('#36393f')
        .setTimestamp();

    const buttons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('skeleton_economy')
                .setLabel('💰 Economy')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('skeleton_profile')
                .setLabel('👤 Profile')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('skeleton_banking')
                .setLabel('🏦 Banking')
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('skeleton_transition')
                .setLabel('🔄 Transition')
                .setStyle(ButtonStyle.Success)
        );

    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [buttons]
        });
    } else if (interaction.channel) {
        await interaction.channel.send({
            embeds: [embed],
            components: [buttons]
        });
    }
}

async function showEconomySkeleton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createEconomySkeleton();
    
    // Show skeleton first
    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, { embeds: [skeletonEmbed] });
    } else if (interaction.channel) {
        const message = await interaction.channel.send({ embeds: [skeletonEmbed] });
        interaction.lastMessage = message;
    }
    
    // Wait 2 seconds to simulate loading
    await skeletonLoader.sleep(2000);
    
    // Show final content
    const finalEmbed = new EmbedBuilder()
        .setTitle('💰 Economy Data Loaded')
        .setDescription('Your financial information has been retrieved successfully!')
        .addFields(
            { name: '💰 Balance', value: '1,250 Vexium', inline: true },
            { name: '🎁 Daily Reward', value: 'Available in 6h 23m', inline: true },
            { name: '⚡ Status', value: 'Active Member', inline: true }
        )
        .setColor('#00ff88')
        .setTimestamp();

    if (interaction.editReply) {
        await interaction.editReply({ embeds: [finalEmbed] });
    } else if (interaction.lastMessage) {
        await interaction.lastMessage.edit({ embeds: [finalEmbed] });
    }
}

async function showProfileSkeleton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createProfileSkeleton();
    
    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, { embeds: [skeletonEmbed] });
    } else if (interaction.channel) {
        const message = await interaction.channel.send({ embeds: [skeletonEmbed] });
        interaction.lastMessage = message;
    }
    
    await skeletonLoader.sleep(1800);
    
    const finalEmbed = new EmbedBuilder()
        .setTitle('👤 Profile Loaded')
        .setDescription('User profile information retrieved successfully!')
        .addFields(
            { name: '👤 User Info', value: 'Active since March 2024', inline: false },
            { name: '📊 Level', value: 'Level 15', inline: true },
            { name: '🏆 Badges', value: 'Early Adopter, High Roller', inline: true }
        )
        .setColor('#9b59b6')
        .setTimestamp();

    if (interaction.editReply) {
        await interaction.editReply({ embeds: [finalEmbed] });
    } else if (interaction.lastMessage) {
        await interaction.lastMessage.edit({ embeds: [finalEmbed] });
    }
}

async function showBankingSkeleton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createBankingSkeleton();
    
    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, { embeds: [skeletonEmbed] });
    } else if (interaction.channel) {
        const message = await interaction.channel.send({ embeds: [skeletonEmbed] });
        interaction.lastMessage = message;
    }
    
    await skeletonLoader.sleep(2200);
    
    const finalEmbed = new EmbedBuilder()
        .setTitle('🏦 Banking Data Loaded')
        .setDescription('Your financial accounts have been accessed successfully!')
        .addFields(
            { name: '🏦 Account', value: 'Premium Account #12345', inline: false },
            { name: '💰 Balance', value: '5,750 Vexium', inline: true },
            { name: '📊 Interest', value: '2.5% APY', inline: true },
            { name: '💳 Loans', value: 'No active loans', inline: true }
        )
        .setColor('#3498db')
        .setTimestamp();

    if (interaction.editReply) {
        await interaction.editReply({ embeds: [finalEmbed] });
    } else if (interaction.lastMessage) {
        await interaction.lastMessage.edit({ embeds: [finalEmbed] });
    }
}

async function showMarketplaceSkeleton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createMarketplaceSkeleton();
    
    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, { embeds: [skeletonEmbed] });
    } else if (interaction.channel) {
        const message = await interaction.channel.send({ embeds: [skeletonEmbed] });
        interaction.lastMessage = message;
    }
    
    await skeletonLoader.sleep(1600);
    
    const finalEmbed = new EmbedBuilder()
        .setTitle('🛒 Marketplace Loaded')
        .setDescription('Available items and listings have been retrieved!')
        .addFields(
            { name: '🛍️ Rare Sword', value: '150 Vexium', inline: true },
            { name: '🛍️ Magic Potion', value: '75 Vexium', inline: true },
            { name: '🛍️ Gold Ring', value: '300 Vexium', inline: true }
        )
        .setColor('#e74c3c')
        .setTimestamp();

    if (interaction.editReply) {
        await interaction.editReply({ embeds: [finalEmbed] });
    } else if (interaction.lastMessage) {
        await interaction.lastMessage.edit({ embeds: [finalEmbed] });
    }
}

async function showNFTSkeleton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createNFTSkeleton();
    
    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, { embeds: [skeletonEmbed] });
    } else if (interaction.channel) {
        const message = await interaction.channel.send({ embeds: [skeletonEmbed] });
        interaction.lastMessage = message;
    }
    
    await skeletonLoader.sleep(2000);
    
    const finalEmbed = new EmbedBuilder()
        .setTitle('🎨 NFT Data Loaded')
        .setDescription('Collection and marketplace information retrieved!')
        .addFields(
            { name: '🎨 Collection', value: 'Vexium Legends (1,000 items)', inline: false },
            { name: '💎 Floor Price', value: '0.5 SOL', inline: true },
            { name: '📈 Volume', value: '125 SOL (24h)', inline: true }
        )
        .setColor('#ff6b6b')
        .setTimestamp();

    if (interaction.editReply) {
        await interaction.editReply({ embeds: [finalEmbed] });
    } else if (interaction.lastMessage) {
        await interaction.lastMessage.edit({ embeds: [finalEmbed] });
    }
}

async function showLeaderboardSkeleton(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createLeaderboardSkeleton();
    
    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, { embeds: [skeletonEmbed] });
    } else if (interaction.channel) {
        const message = await interaction.channel.send({ embeds: [skeletonEmbed] });
        interaction.lastMessage = message;
    }
    
    await skeletonLoader.sleep(1500);
    
    const finalEmbed = new EmbedBuilder()
        .setTitle('🏆 Leaderboard Loaded')
        .setDescription('Rankings and statistics have been calculated!')
        .addFields(
            { name: '🥇 Position 1', value: 'User123 - 15,250 Vexium', inline: false },
            { name: '🥈 Position 2', value: 'CryptoKing - 12,800 Vexium', inline: false },
            { name: '🥉 Position 3', value: 'TokenMaster - 10,500 Vexium', inline: false },
            { name: '🏅 Position 4', value: 'VexiumPro - 8,200 Vexium', inline: false },
            { name: '🏅 Position 5', value: 'DiamondHands - 7,100 Vexium', inline: false }
        )
        .setColor('#f39c12')
        .setTimestamp();

    if (interaction.editReply) {
        await interaction.editReply({ embeds: [finalEmbed] });
    } else if (interaction.lastMessage) {
        await interaction.lastMessage.edit({ embeds: [finalEmbed] });
    }
}

async function showAnimatedSkeleton(interaction, skeletonLoader) {
    const frames = skeletonLoader.createAnimatedSkeleton('Processing Data', 3000);
    
    await skeletonLoader.animateSkeletonLoading(interaction, frames, 3000);
    
    const finalEmbed = new EmbedBuilder()
        .setTitle('✅ Animation Complete')
        .setDescription('Animated skeleton loading demonstration finished!')
        .addFields(
            { name: '🎯 Demo Type', value: 'Animated Progress', inline: true },
            { name: '⏱️ Duration', value: '3 seconds', inline: true },
            { name: '🎨 Frames', value: '8 animation frames', inline: true }
        )
        .setColor('#2ecc71')
        .setTimestamp();

    if (interaction.editReply) {
        await interaction.editReply({ embeds: [finalEmbed] });
    } else if (interaction.lastMessage) {
        await interaction.lastMessage.edit({ embeds: [finalEmbed] });
    }
}

async function showTransitionDemo(interaction, skeletonLoader) {
    const skeletonEmbed = skeletonLoader.createCommandSkeleton('Transition Demo', 'Demonstrating smooth skeleton-to-content transition...');
    
    const finalEmbed = new EmbedBuilder()
        .setTitle('🔄 Transition Demo Complete')
        .setDescription('Smooth transition from skeleton to final content!')
        .addFields(
            { name: '✨ Effect', value: 'Skeleton → Loading → Content', inline: true },
            { name: '⏱️ Duration', value: '1.5 seconds', inline: true },
            { name: '🎯 Result', value: 'Seamless UX', inline: true }
        )
        .setColor('#27ae60')
        .setTimestamp();

    await skeletonLoader.createSkeletonTransition(interaction, skeletonEmbed, finalEmbed, {
        duration: 1500,
        steps: 5
    });
}