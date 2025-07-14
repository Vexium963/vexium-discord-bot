const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('jail')
        .setDescription('Jail system management')
        .addSubcommand(subcommand =>
            subcommand
                .setName('status')
                .setDescription('Check your jail status')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('bail')
                .setDescription('Pay bail to get out of jail early')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('history')
                .setDescription('View your jail history')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('leaderboard')
                .setDescription('View jail leaderboard')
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

        switch (subcommand) {
            case 'status':
                await this.handleStatus(interaction, user);
                break;
            case 'bail':
                await this.handleBail(interaction, user);
                break;
            case 'history':
                await this.handleHistory(interaction, user);
                break;
            case 'leaderboard':
                await this.handleLeaderboard(interaction, user);
                break;
        }
    },

    async handleStatus(interaction, user) {
        const isJailed = await storage.isUserJailed(user.id);
        
        if (!isJailed) {
            const embed = new EmbedBuilder()
                .setTitle('🔓 Freedom Status')
                .setDescription('You are currently free!')
                .addFields({
                    name: '📊 Status', 
                    value: '✅ Not in jail',
                    inline: true
                })
                .setColor('#00ff00')
                .setTimestamp();
            
            return await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        }

        const activeRecord = await storage.getActiveJailRecord(user.id);
        const timeRemaining = await storage.getJailTimeRemaining(user.id);
        
        const embed = new EmbedBuilder()
            .setTitle('🔒 Jail Status')
            .setDescription('You are currently in jail!')
            .addFields(
                { name: '⚖️ Crime', value: activeRecord.crime, inline: true },
                { name: '⏰ Time Remaining', value: `${timeRemaining} minutes`, inline: true },
                { name: '💰 Fine', value: `${activeRecord.fine || 0} Vexium`, inline: true }
            )
            .setColor('#ff0000')
            .setTimestamp();

        if (activeRecord.bail_amount && !activeRecord.bail_paid) {
            embed.addFields({
                name: '🏦 Bail Amount',
                value: `${activeRecord.bail_amount} Vexium`,
                inline: true
            });

            const bailButton = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('pay_bail')
                        .setLabel('Pay Bail')
                        .setStyle(ButtonStyle.Success)
                        .setEmoji('💰')
                );

            return await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], components: [bailButton] });
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    },

    async handleBail(interaction, user) {
        const activeRecord = await storage.getActiveJailRecord(user.id);
        
        if (!activeRecord) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You are not currently in jail.',
                ephemeral: true
            });
        }

        if (activeRecord.bail_paid) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Bail has already been paid.',
                ephemeral: true
            });
        }

        if (!activeRecord.bail_amount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ No bail is set for this crime.',
                ephemeral: true
            });
        }

        const tokenManager = interaction.client.tokenManager;
        const bailAmount = parseFloat(activeRecord.bail_amount);
        
        // Check if user has enough tokens
        const balance = await tokenManager.getBalance(user.id);
        if (!balance.success || balance.balance < bailAmount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ You don't have enough Vexium to pay bail. Required: ${bailAmount}, Available: ${balance.balance || 0}`,
                ephemeral: true
            });
        }

        // Remove bail amount from user
        const payment = await tokenManager.removeTokens(
            user.id,
            bailAmount,
            `Bail payment for ${activeRecord.crime}`,
            'bail'
        );

        if (!payment.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Failed to pay bail: ${payment.error}`,
                ephemeral: true
            });
        }

        // Update jail record and release user
        await storage.updateJailRecord(activeRecord.id, { 
            isReleased: true,
            bail_paid: true
        });

        const embed = new EmbedBuilder()
            .setTitle('🔓 Bail Paid!')
            .setDescription('You have been released from jail!')
            .addFields(
                { name: '💰 Bail Amount', value: `${bailAmount} Vexium`, inline: true },
                { name: '💼 New Balance', value: `${payment.newBalance.toFixed(2)} Vexium`, inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();

        if (payment.txHash && !payment.txHash.startsWith('simulated_')) {
            embed.addFields({
                name: '🔗 Transaction', 
                value: `[View on Solscan](${payment.explorerUrl})`,
                inline: false
            });
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    },

    async handleHistory(interaction, user) {
        const records = await storage.getUserJailRecords(user.id);
        
        if (records.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle('📋 Jail History')
                .setDescription('You have a clean record!')
                .setColor('#00ff00')
                .setTimestamp();
            
            return await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        }

        const embed = new EmbedBuilder()
            .setTitle('📋 Jail History')
            .setDescription(`Total arrests: ${records.length}`)
            .setColor('#ff6b6b')
            .setTimestamp();

        // Show last 10 records
        const recentRecords = records.slice(0, 10);
        for (const record of recentRecords) {
            const jailedDate = new Date(record.jailed_at).toLocaleDateString();
            const status = record.is_released ? 
                (record.bail_paid ? '🏦 Bailed Out' : '⏰ Released') : 
                '🔒 Active';
            
            embed.addFields({
                name: `${record.crime} - ${jailedDate}`,
                value: `Status: ${status}\nSentence: ${record.sentence} min\nFine: ${record.fine || 0} Vexium`,
                inline: true
            });
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    },

    async handleLeaderboard(interaction, user) {
        // This would require additional query to get top offenders
        const embed = new EmbedBuilder()
            .setTitle('🏆 Jail Leaderboard')
            .setDescription('Most wanted criminals in the server!')
            .addFields({
                name: 'Coming Soon',
                value: 'Leaderboard feature will be implemented soon!',
                inline: false
            })
            .setColor('#ffd700')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    }
};