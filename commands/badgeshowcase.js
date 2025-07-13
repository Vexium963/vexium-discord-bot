const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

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
            return await interaction.reply({
                content: '❌ Badge service not available.',
                ephemeral: true
            });
        }

        const badgesResult = await onboardingService.getUserBadges(interaction.user.id);
        if (!badgesResult.success) {
            return await interaction.reply({
                content: '❌ Unable to retrieve your badges. Please try again.',
                ephemeral: true
            });
        }

        // Get actual onboarding badges (only true onboarding step badges)
        const onboardingBadges = badgesResult.badges.filter(badge => 
            badge.name.toLowerCase().includes('onboarding') || 
            badge.name.toLowerCase().includes('first step') ||
            badge.name.toLowerCase().includes('beginner') ||
            badge.name.toLowerCase().includes('welcome')
        );

        // Get profile badges (all earned badges including banker, early adopter, etc.)
        const profileBadges = badgesResult.badges;

        // Map onboarding badges to alta drone emojis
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
            .setTitle('Badge Showcase <a:SparkleStars:1394051209580773396>')
            .setColor('#ffd700')
            .setThumbnail(interaction.user.displayAvatarURL())
            .setTimestamp();

        // Onboarding Badges section
        let onboardingText = '';
        if (onboardingBadges.length > 0) {
            onboardingText = onboardingBadges.map((badge, index) => {
                return altaDroneEmojis[index % altaDroneEmojis.length];
            }).join(' ');
        } else {
            onboardingText = 'No onboarding badges earned yet';
        }

        embed.addFields({
            name: 'Onboarding Badges',
            value: onboardingText,
            inline: false
        });

        // Profile Badges section - use alta drone emojis for profile badges too
        let profileText = '';
        if (profileBadges.length > 0) {
            profileText = profileBadges.map((badge, index) => {
                return altaDroneEmojis[index % altaDroneEmojis.length];
            }).join(' ');
        } else {
            profileText = 'No profile badges earned yet';
        }

        embed.addFields({
            name: 'Profile Badges',
            value: profileText,
            inline: false
        });

        // Add progress bar
        const totalBadges = badgesResult.badges.length;
        const totalAvailableBadges = 16;
        const progressPercentage = Math.round((totalBadges / totalAvailableBadges) * 100);
        
        const progressBarLength = 20;
        const filledBars = Math.round((progressPercentage / 100) * progressBarLength);
        const emptyBars = progressBarLength - filledBars;
        const progressBar = '▓'.repeat(filledBars) + '░'.repeat(emptyBars);

        embed.addFields({
            name: 'Badge Collection Progress',
            value: `\`\`\`\n${progressBar}\`\`\`\n**${totalBadges}/${totalAvailableBadges} badges collected (${progressPercentage}%)**`,
            inline: false
        });

        await interaction.reply({
            embeds: [embed]
        });
    }
};