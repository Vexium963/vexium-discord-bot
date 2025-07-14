const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('purge')
        .setDescription('Delete messages from the channel')
        .addIntegerOption(option =>
            option.setName('amount')
                .setDescription('Number of messages to delete (1-1000)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(1000)
        )
        .addUserOption(option =>
            option.setName('user')
                .setDescription('Delete messages from a specific user')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    async execute(interaction) {
        try {
            // Check permissions
            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ You need the "Manage Messages" permission to use this command.',
                    ephemeral: true
                });
            }

            // Check bot permissions
            if (!interaction.guild.members.me.permissions.has(PermissionFlagsBits.ManageMessages)) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ I need the "Manage Messages" permission to purge messages.',
                    ephemeral: true
                });
            }

            let amount;
            let targetUser = null;

            // Handle both slash command and prefix command
            if (interaction.options && interaction.options.getInteger) {
                // Slash command
                amount = interaction.options.getInteger('amount');
                targetUser = interaction.options.getUser('user');
            } else if (interaction.args && interaction.args.length > 0) {
                // Prefix command (,purge amount [user])
                amount = parseInt(interaction.args[0]);
                
                if (isNaN(amount) || amount < 1 || amount > 1000) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Please provide a valid number between 1 and 1000. Usage: `,purge <amount>` or `,purge <amount> @user`',
                        ephemeral: true
                    });
                }

                // Check if user mentioned in prefix command
                if (interaction.message && interaction.message.mentions.users.size > 0) {
                    targetUser = interaction.message.mentions.users.first();
                }
            } else {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Please provide the number of messages to delete. Usage: `/purge <amount>` or `,purge <amount>`',
                    ephemeral: true
                });
            }

            // Validate amount
            if (!amount || amount < 1 || amount > 1000) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Please provide a number between 1 and 1000.',
                    ephemeral: true
                });
            }

            // Defer reply for slash commands
            if (interaction.deferred === false && interaction.replied === false) {
                await interaction.deferReply({ ephemeral: true });
            }

            const channel = interaction.channel;
            let deletedCount = 0;
            let processedCount = 0;

            // Create progress embed
            const progressEmbed = new EmbedBuilder()
                .setTitle('🧹 Purging Messages...')
                .setDescription(`Deleting ${amount} messages${targetUser ? ` from ${targetUser.tag}` : ''}...`)
                .setColor('#ffaa00')
                .setTimestamp();

            // Update initial message
            if (interaction.deferred) {
                await interaction.editReply({ embeds: [progressEmbed] });
            } else {
                await SafeInteractionHandler.safeReply(interaction, { embeds: [progressEmbed], ephemeral: true });
            }

            // Batch delete messages (Discord allows max 100 per batch)
            const batchSize = 100;
            let remainingAmount = amount;

            while (remainingAmount > 0 && processedCount < amount) {
                const fetchAmount = Math.min(batchSize, remainingAmount);
                
                try {
                    // Fetch messages
                    const messages = await channel.messages.fetch({ 
                        limit: fetchAmount,
                        before: interaction.id // Don't delete the purge command itself
                    });

                    if (messages.size === 0) break; // No more messages to delete

                    let messagesToDelete = Array.from(messages.values());

                    // Filter by user if specified
                    if (targetUser) {
                        messagesToDelete = messagesToDelete.filter(msg => msg.author.id === targetUser.id);
                    }

                    // Filter out messages older than 14 days (Discord limitation)
                    const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
                    const recentMessages = messagesToDelete.filter(msg => msg.createdTimestamp > twoWeeksAgo);
                    const oldMessages = messagesToDelete.filter(msg => msg.createdTimestamp <= twoWeeksAgo);

                    // Bulk delete recent messages
                    if (recentMessages.length > 0) {
                        if (recentMessages.length === 1) {
                            await recentMessages[0].delete();
                            deletedCount += 1;
                        } else {
                            await channel.bulkDelete(recentMessages, true);
                            deletedCount += recentMessages.length;
                        }
                    }

                    // Delete old messages individually
                    for (const oldMessage of oldMessages) {
                        try {
                            await oldMessage.delete();
                            deletedCount += 1;
                            // Small delay to avoid rate limiting
                            await new Promise(resolve => setTimeout(resolve, 100));
                        } catch (error) {
                            console.error('Error deleting old message:', error);
                        }
                    }

                    processedCount += messages.size;
                    remainingAmount -= fetchAmount;

                    // Update progress every 50 messages
                    if (deletedCount % 50 === 0) {
                        const updatedProgressEmbed = new EmbedBuilder()
                            .setTitle('🧹 Purging Messages...')
                            .setDescription(`Deleted ${deletedCount}/${amount} messages${targetUser ? ` from ${targetUser.tag}` : ''}...`)
                            .setColor('#ffaa00')
                            .setTimestamp();

                        try {
                            await interaction.editReply({ embeds: [updatedProgressEmbed] });
                        } catch (error) {
                            // Ignore edit errors during progress updates
                        }
                    }

                    // Small delay between batches to avoid rate limiting
                    await new Promise(resolve => setTimeout(resolve, 500));

                } catch (error) {
                    console.error('Error during message deletion:', error);
                    
                    if (error.code === 50013) { // Missing permissions
                        const errorEmbed = new EmbedBuilder()
                            .setTitle('❌ Permission Error')
                            .setDescription('I don\'t have permission to delete some messages. This might be due to message age or permission restrictions.')
                            .setColor('#ff0000')
                            .setTimestamp();

                        return await interaction.editReply({ embeds: [errorEmbed] });
                    }
                    
                    break; // Stop on other errors
                }
            }

            // Create completion embed
            const completionEmbed = new EmbedBuilder()
                .setTitle('✅ Purge Complete')
                .setDescription(`Successfully deleted **${deletedCount}** message${deletedCount !== 1 ? 's' : ''}${targetUser ? ` from ${targetUser.tag}` : ''}.`)
                .setColor('#00ff00')
                .setFooter({ text: `Requested by ${interaction.user.tag}` })
                .setTimestamp();

            if (deletedCount < amount) {
                completionEmbed.addFields({
                    name: 'ℹ️ Note',
                    value: `Only ${deletedCount} out of ${amount} messages were deleted. This might be due to message age limits or insufficient messages in the channel.`,
                    inline: false
                });
            }

            await interaction.editReply({ embeds: [completionEmbed] });

            // Log the purge action
            try {
                let user = await storage.getUserByDiscordId(interaction.user.id);
                if (!user) {
                    user = await storage.createUser({
                        discordId: interaction.user.id,
                        username: interaction.user.username,
                        discriminator: interaction.user.discriminator,
                        isVerified: false
                    });
                }

                await storage.createTransaction({
                    fromUserId: user.id,
                    toUserId: null,
                    amount: '0',
                    type: 'admin_action',
                    description: `Purged ${deletedCount} messages${targetUser ? ` from ${targetUser.tag}` : ''} in ${channel.name}`,
                    status: 'completed'
                });
            } catch (error) {
                console.error('Error logging purge action:', error);
            }

            // Send a temporary confirmation message that auto-deletes
            const confirmMessage = await channel.send({
                embeds: [new EmbedBuilder()
                    .setDescription(`🧹 ${interaction.user} purged **${deletedCount}** message${deletedCount !== 1 ? 's' : ''}${targetUser ? ` from ${targetUser.tag}` : ''}.`)
                    .setColor('#00ff00')
                ]
            });

            // Delete the confirmation message after 5 seconds
            setTimeout(() => {
                confirmMessage.delete().catch(() => {});
            }, 5000);

        } catch (error) {
            console.error('Error in purge command:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('❌ Error')
                .setDescription('An error occurred while purging messages. Please try again.')
                .setColor('#ff0000')
                .setTimestamp();

            if (interaction.deferred) {
                await interaction.editReply({ embeds: [errorEmbed] });
            } else {
                await SafeInteractionHandler.safeReply(interaction, { embeds: [errorEmbed], ephemeral: true });
            }
        }
    }
};