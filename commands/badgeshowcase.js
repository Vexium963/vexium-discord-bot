const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('badgeshowcase')
        .setDescription('Display your animated badge collection showcase')
        .addStringOption(option =>
            option.setName('theme')
                .setDescription('Choose a showcase theme')
                .setRequired(false)
                .addChoices(
                    { name: 'Gallery View', value: 'gallery' },
                    { name: 'Trophy Case', value: 'trophy' },
                    { name: 'Timeline View', value: 'timeline' },
                    { name: 'Rarity Collection', value: 'rarity' }
                )
        )
        .addBooleanOption(option =>
            option.setName('animate')
                .setDescription('Start with animations enabled')
                .setRequired(false)
        ),
    
    async execute(interaction) {
        const onboardingService = interaction.client.onboardingService;
        if (!onboardingService) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Badge service not available.',
                ephemeral: true
            });
        }

        const badgesResult = await onboardingService.getUserBadges(interaction.user.id);
        if (!badgesResult.success) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Unable to retrieve your badges. Please try again.',
                ephemeral: true
            });
        }

        // Map all badges to alta drone emojis
        const altaDroneEmojis = [
            '<a:alta_non_binary_drone:1394053332066238539>',
            '<a:alta_lava_drone:1394053406078926970>',
            '<a:alta_electric_drone:1394053484214751293>',
            '<a:alta_lambda_drone:1394053554175606875>',
            '<a:alta_trans_drone:1394053670345248940>',
            '<a:alta_portal_drone:1394053766478827561>',
            '<a:alta_companion_drone:1394053838109147317>',
            '<a:alta_elin_drone:1394053985668960358>'
        ];

        const embed = new EmbedBuilder()
            .setTitle('Badge Showcase <a:diamond:1394056358420283392>')
            .setColor('#ffd700')
            .setThumbnail(interaction.user.displayAvatarURL())
            .setTimestamp();

        // Show all badges with alta drone emojis
        let badgeText = '';
        if (badgesResult.badges.length > 0) {
            badgeText = badgesResult.badges.map((badge, index) => {
                return altaDroneEmojis[index % altaDroneEmojis.length];
            }).join(' ');
        } else {
            badgeText = 'No badges earned yet';
        }

        embed.setDescription(badgeText);

        // Add progress bar
        const totalBadges = badgesResult.badges.length;
        const totalAvailableBadges = 16;
        const progressPercentage = Math.round((totalBadges / totalAvailableBadges) * 100);
        
        const progressBarLength = 20;
        const filledBars = Math.round((progressPercentage / 100) * progressBarLength);
        const emptyBars = progressBarLength - filledBars;
        const progressBar = '▓'.repeat(filledBars) + '░'.repeat(emptyBars);

        embed.addFields({
            name: 'Progress',
            value: `\`\`\`\n${progressBar}\`\`\`\n**${totalBadges}/${totalAvailableBadges} badges collected (${progressPercentage}%)**`,
            inline: false
        });

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed]
        });
    }
};