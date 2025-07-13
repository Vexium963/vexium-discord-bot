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

        // Get actual onboarding badges (only badges specifically from onboarding steps)
        const onboardingBadges = badgesResult.badges.filter(badge => 
            badge.name.toLowerCase().includes('onboarding') || 
            badge.name.toLowerCase().includes('first step') ||
            badge.name.toLowerCase().includes('beginner')
        );

        // Get profile badges (all other badges including banker, early adopter, etc.)
        const profileBadges = badgesResult.badges.filter(badge => 
            !badge.name.toLowerCase().includes('onboarding') &&
            !badge.name.toLowerCase().includes('first step') &&
            !badge.name.toLowerCase().includes('beginner')
        );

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
            .setTitle('Badge Showcase <a:FireworkStars:1394054510216872088>')
            .setColor('#ffd700')
            .setThumbnail(interaction.user.displayAvatarURL())
            .setTimestamp();

        // Onboarding Badges section
        let onboardingText = '';
        if (onboardingBadges.length > 0) {
            // Use alta drone emojis for onboarding badges (one emoji per badge)
            const onboardingEmojiText = onboardingBadges.map((badge, index) => {
                return altaDroneEmojis[index % altaDroneEmojis.length];
            }).join(' ');
            onboardingText = onboardingEmojiText;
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
            // Use appropriate emojis for profile badges
            const profileEmojiText = profileBadges.map(badge => {
                // Handle specific badge types
                if (badge.name.toLowerCase().includes('early adopter')) {
                    return '<a:SparkleStars:1394051209580773396>';
                } else if (badge.name.toLowerCase().includes('banker')) {
                    return '<:icon_bank:1394050576496590858>';
                } else if (badge.name.toLowerCase().includes('high roller')) {
                    return '<a:moneybag:1394060071041765456>';
                } else if (badge.name.toLowerCase().includes('portfolio')) {
                    return '<:StocksPepe:1394050719648321597>';
                } else if (badge.name.toLowerCase().includes('trader')) {
                    return '<a:PixelCoin:1394060459950342325>';
                } else if (badge.name.toLowerCase().includes('security')) {
                    return '<:security_sirfus:1394051086209519758>';
                } else if (badge.name.toLowerCase().includes('leader')) {
                    return '<:Crown:1394059808969199616>';
                } else if (badge.name.toLowerCase().includes('social')) {
                    return '<a:Tada_Purple:1394054195606192263>';
                } else if (badge.name.toLowerCase().includes('mansion')) {
                    return '<:Minecraft_house:1394060919730077799>';
                } else if (badge.name.toLowerCase().includes('room')) {
                    return '<:MSP_Room:1394060837030727945>';
                } else {
                    return badge.emoji || '🏆';
                }
            }).join(' ');
            profileText = profileEmojiText;
        } else {
            profileText = 'No profile badges earned yet';
        }

        embed.addFields({
            name: 'Profile Badges',
            value: profileText,
            inline: false
        });

        // Add engaging progress bar
        const totalBadges = badgesResult.badges.length;
        const totalAvailableBadges = 16; // Total badges available in the system
        const progressPercentage = Math.round((totalBadges / totalAvailableBadges) * 100);
        
        // Create visual progress bar
        const progressBarLength = 20;
        const filledBars = Math.round((progressPercentage / 100) * progressBarLength);
        const emptyBars = progressBarLength - filledBars;
        
        const progressBar = '▓'.repeat(filledBars) + '░'.repeat(emptyBars);
        
        // Progress messages based on completion
        let progressMessage = '';
        if (progressPercentage === 0) {
            progressMessage = '🌟 Start your badge journey! Use `/daily` and `/work` to earn your first badges!';
        } else if (progressPercentage < 25) {
            progressMessage = '🚀 Great start! Keep using commands to unlock more badges!';
        } else if (progressPercentage < 50) {
            progressMessage = '⭐ You\'re making progress! Try `/onboarding` to complete steps!';
        } else if (progressPercentage < 75) {
            progressMessage = '🏆 Excellent work! You\'re becoming a badge master!';
        } else if (progressPercentage < 100) {
            progressMessage = '💎 Almost there! Just a few more badges to collect!';
        } else {
            progressMessage = '🎉 Badge Master! You\'ve collected all available badges!';
        }

        embed.addFields({
            name: '<a:diamond:1394056358420283392> Badge Collection Progress',
            value: `\`\`\`\n${progressBar}\`\`\`\n**${totalBadges}/${totalAvailableBadges} badges collected (${progressPercentage}%)**\n\n${progressMessage}`,
            inline: false
        });

        await interaction.reply({
            embeds: [embed]
        });
    }
};