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
        const theme = interaction.options.getString('theme') || 'gallery';
        const animate = interaction.options.getBoolean('animate') || false;
        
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

        if (badgesResult.badges.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle('🏆 Badge Collection')
                .setDescription('🎯 You haven\'t earned any badges yet! Start your journey:\n\n• Use `/daily` to claim your daily reward\n• Complete `/work` tasks to earn tokens\n• Open a `/acc` bank account\n• Try `/onboarding` to get started\n• Complete activities to unlock achievements')
                .setColor('#ffd700')
                .setThumbnail(interaction.user.displayAvatarURL())
                .setTimestamp();
            
            return await interaction.reply({
                embeds: [embed]
            });
        }

        const { BadgeShowcase } = require('../utils/badgeShowcase');
        const showcase = new BadgeShowcase();
        
        if (animate) {
            await showcase.createAnimatedShowcase(interaction, interaction.user.id, badgesResult.badges, theme);
        } else {
            const showcaseData = showcase.createShowcaseEmbed(interaction.user.id, badgesResult.badges, theme, 0);
            await interaction.reply({
                embeds: [showcaseData.embed],
                components: showcaseData.components
            });
        }
    }
};