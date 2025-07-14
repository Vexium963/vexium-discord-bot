const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('interest')
        .setDescription('View your bank account interest information'),

    async execute(interaction) {
        // Check if user exists, create if not
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                isVerified: false
            });
        }

        const interestService = interaction.client.interestService;
        
        let bankAccount = await storage.getBankingAccount(user.id);
        if (!bankAccount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need to create a bank account first. Use `/account` to get started.',
                ephemeral: true
            });
        }

        // Get interest information
        const nextInterestDate = await interestService.getNextInterestDate(user.id);
        const potentialInterest = await interestService.calculatePotentialInterest(user.id);
        const currentBalance = parseFloat(bankAccount.balance);
        
        // Calculate time until next interest payment
        const now = new Date();
        const timeUntilInterest = nextInterestDate ? nextInterestDate.getTime() - now.getTime() : 0;
        const daysUntilInterest = Math.ceil(timeUntilInterest / (24 * 60 * 60 * 1000));
        
        // Format last interest date
        const lastInterestDate = bankAccount.lastInterestDate ? 
            new Date(bankAccount.lastInterestDate) : 
            new Date(bankAccount.createdAt);
            
        const interestEmbed = new EmbedBuilder()
            .setTitle('💰 Bank Account Interest')
            .setDescription(`Interest information for ${interaction.user.username}`)
            .addFields(
                { name: 'Current Balance', value: `${currentBalance.toFixed(2)} Vexium`, inline: true },
                { name: 'Interest Rate', value: '5% every 6 months', inline: true },
                { name: 'Potential Interest', value: `${potentialInterest.toFixed(2)} Vexium`, inline: true },
                { name: 'Last Interest Payment', value: `<t:${Math.floor(lastInterestDate.getTime() / 1000)}:R>`, inline: true },
                { name: 'Next Interest Payment', value: nextInterestDate ? `<t:${Math.floor(nextInterestDate.getTime() / 1000)}:R>` : 'N/A', inline: true },
                { name: 'Days Until Next Payment', value: timeUntilInterest > 0 ? `${daysUntilInterest} days` : 'Eligible now!', inline: true }
            )
            .setColor('#9945ff')
            .setThumbnail(interaction.user.displayAvatarURL())
            .setFooter({ text: 'Interest is calculated on your full bank balance and paid automatically' })
            .setTimestamp();

        // Add warning if balance is low
        if (currentBalance < 10) {
            interestEmbed.addFields({
                name: '💡 Pro Tip',
                value: 'Deposit more Vexium to earn higher interest payments! Use `/deposit` or `/depall` to add funds.',
                inline: false
            });
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [interestEmbed], ephemeral: true });
    }
};