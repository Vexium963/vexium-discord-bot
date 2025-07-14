const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('economy')
        .setDescription('Economy management commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('enable')
                .setDescription('Enable economy system for this server')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('disable')
                .setDescription('Disable economy system for this server')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('status')
                .setDescription('Check economy system status')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('balance')
                .setDescription('Check your Vexium balance')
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

        // Check if server exists, create if not
        if (!interaction.guild) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ This command can only be used in a server.',
                ephemeral: true
            });
        }
        
        let server = await storage.getServer(interaction.guild.id);
        if (!server) {
            server = await storage.createServer({
                guildId: interaction.guild.id,
                name: interaction.guild.name,
                economyEnabled: false
            });
        }

        switch (subcommand) {
            case 'enable':
                if (!interaction.member || !interaction.member.permissions.has('Administrator')) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You need administrator permissions to enable the economy system.',
                        ephemeral: true
                    });
                }

                await storage.updateServer(interaction.guild.id, {
                    economyEnabled: true
                });

                const enableEmbed = new EmbedBuilder()
                    .setTitle('🏦 Economy System Enabled')
                    .setDescription('The Vexium economy system has been enabled for this server!')
                    .setColor('#00ff00')
                    .addFields(
                        { name: 'Features Unlocked', value: '• Vexium wallet system\n• Marketplace\n• Banking services\n• Investment opportunities\n• Risk commands' },
                        { name: 'Next Steps', value: 'Users can now create tickets to verify their accounts and start using the economy system.' }
                    )
                    .setTimestamp();

                await SafeInteractionHandler.safeReply(interaction, { embeds: [enableEmbed] });
                break;

            case 'disable':
                if (!interaction.member || !interaction.member.permissions.has('Administrator')) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You need administrator permissions to disable the economy system.',
                        ephemeral: true
                    });
                }

                await storage.updateServer(interaction.guild.id, {
                    economyEnabled: false
                });

                const disableEmbed = new EmbedBuilder()
                    .setTitle('🏦 Economy System Disabled')
                    .setDescription('The Vexium economy system has been disabled for this server.')
                    .setColor('#ff0000')
                    .setTimestamp();

                await SafeInteractionHandler.safeReply(interaction, { embeds: [disableEmbed] });
                break;

            case 'status':
                const statusEmbed = new EmbedBuilder()
                    .setTitle('🏦 Economy System Status')
                    .setDescription(`**Server:** ${interaction.guild.name}`)
                    .addFields(
                        { name: 'Economy Status', value: server.economyEnabled ? '✅ Enabled' : '❌ Disabled' },
                        { name: 'Registered Users', value: 'Loading...', inline: true },
                        { name: 'Active Wallets', value: 'Loading...', inline: true },
                        { name: 'Marketplace Listings', value: 'Loading...', inline: true }
                    )
                    .setColor(server.economyEnabled ? '#00ff00' : '#ff0000')
                    .setTimestamp();

                await SafeInteractionHandler.safeReply(interaction, { embeds: [statusEmbed] });
                break;

            case 'balance':
                if (!server.economyEnabled) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Economy system is not enabled on this server.',
                        ephemeral: true
                    });
                }

                const wallet = await storage.getWallet(user.id);
                if (!wallet) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ You don\'t have a wallet yet. Please create a verification ticket first.',
                        ephemeral: true
                    });
                }

                const balanceEmbed = new EmbedBuilder()
                    .setTitle('💰 Your Vexium Balance')
                    .setDescription(`**Balance:** ${wallet.vexiumBalance} Vexium`)
                    .addFields(
                        { name: 'Wallet Status', value: wallet.isLinked ? '✅ Linked to Phantom' : '❌ Not linked' },
                        { name: 'Phantom Address', value: wallet.phantomAddress || 'Not set' }
                    )
                    .setColor('#9945ff')
                    .setThumbnail(interaction.user.displayAvatarURL())
                    .setTimestamp();

                await SafeInteractionHandler.safeReply(interaction, { embeds: [balanceEmbed], ephemeral: true });
                break;
        }
    }
};
