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

        // Get onboarding badges (alta drone emojis)
        const onboardingBadges = badgesResult.badges.filter(badge => 
            badge.category === 'onboarding' || badge.name.toLowerCase().includes('onboarding')
        );

        // Get profile badges (other badges)
        const profileBadges = badgesResult.badges.filter(badge => 
            badge.category !== 'onboarding' && !badge.name.toLowerCase().includes('onboarding')
        );

        const embed = new EmbedBuilder()
            .setTitle('Badge Collection')
            .setColor('#ffd700')
            .setThumbnail(interaction.user.displayAvatarURL())
            .setTimestamp();

        // Onboarding Badges section
        let onboardingText = '';
        if (onboardingBadges.length > 0) {
            onboardingText = onboardingBadges.map(badge => badge.emoji || '🏆').join(' ');
        } else {
            onboardingText = 'No onboarding badges earned yet';
        }

        embed.addFields({
            name: 'Onboarding Badges',
            value: onboardingText,
            inline: false
        });

        // Profile Badges section
        let profileText = '';
        if (profileBadges.length > 0) {
            profileText = profileBadges.map(badge => badge.emoji || '🏆').join(' ');
        } else {
            profileText = 'No profile badges earned yet';
        }

        embed.addFields({
            name: 'Profile Badges',
            value: profileText,
            inline: false
        });

        await interaction.reply({
            embeds: [embed]
        });
    }
};