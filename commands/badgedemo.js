const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { BadgeShowcase } = require('../utils/badgeShowcase');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('badgedemo')
        .setDescription('Experience the animated badge showcase system with demo badges')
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
        
        // Create demo badges for showcase
        const demoBadges = [
            {
                id: 'demo_early',
                name: 'Early Adopter',
                description: 'Joined the Vexium community early',
                emoji: '🌟',
                rarity: 'common',
                category: 'achievement',
                awardedAt: new Date('2025-01-01')
            },
            {
                id: 'demo_worker',
                name: 'Hard Worker',
                description: 'Completed 10 work activities',
                emoji: '💼',
                rarity: 'uncommon',
                category: 'economy',
                awardedAt: new Date('2025-01-05')
            },
            {
                id: 'demo_banker',
                name: 'Banking Expert',
                description: 'Mastered the banking system',
                emoji: '🏦',
                rarity: 'rare',
                category: 'finance',
                awardedAt: new Date('2025-01-10')
            },
            {
                id: 'demo_collector',
                name: 'NFT Collector',
                description: 'Collected 5 unique NFTs',
                emoji: '🎨',
                rarity: 'epic',
                category: 'blockchain',
                awardedAt: new Date('2025-01-15')
            },
            {
                id: 'demo_legend',
                name: 'Vexium Legend',
                description: 'Achieved legendary status',
                emoji: '👑',
                rarity: 'legendary',
                category: 'prestige',
                awardedAt: new Date('2025-01-20')
            },
            {
                id: 'demo_trader',
                name: 'Market Trader',
                description: 'Completed 50 marketplace transactions',
                emoji: '📈',
                rarity: 'rare',
                category: 'trading',
                awardedAt: new Date('2025-01-12')
            },
            {
                id: 'demo_streak',
                name: 'Streak Master',
                description: 'Maintained a 30-day streak',
                emoji: '🔥',
                rarity: 'epic',
                category: 'dedication',
                awardedAt: new Date('2025-01-18')
            },
            {
                id: 'demo_social',
                name: 'Social Butterfly',
                description: 'Active community member',
                emoji: '🦋',
                rarity: 'uncommon',
                category: 'social',
                awardedAt: new Date('2025-01-08')
            }
        ];

        const showcase = new BadgeShowcase();
        
        // Add demo notice
        const demoEmbed = new EmbedBuilder()
            .setTitle('🎭 Badge Showcase Demo')
            .setDescription('This is a demonstration of the animated badge showcase system with sample badges.\n\n**Available Themes:**\n🏛️ Gallery - Clean grid layout\n🏆 Trophy - Detailed showcase\n⏰ Timeline - Chronological order\n💎 Rarity - Grouped by rarity\n\n**Features:**\n✨ Smooth animations\n🎨 Rarity-based effects\n📊 Collection statistics\n🔗 Sharing capabilities')
            .setColor('#9b59b6')
            .setFooter({ text: 'Use /badgeshowcase for your actual badges' })
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [demoEmbed]
        });

        // Wait 2 seconds then show the showcase
        setTimeout(async () => {
            try {
                if (animate) {
                    await showcase.createAnimatedShowcase(interaction, interaction.user.id, demoBadges, theme);
                } else {
                    const showcaseData = showcase.createShowcaseEmbed(interaction.user.id, demoBadges, theme, 0);
                    await interaction.followUp({
                        embeds: [showcaseData.embed],
                        components: showcaseData.components
                    });
                }
            } catch (error) {
                console.error('Demo showcase error:', error);
                await interaction.followUp({
                    content: '❌ Demo showcase failed to load.',
                    ephemeral: true
                });
            }
        }, 2000);
    }
};