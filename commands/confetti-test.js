const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('confetti-test')
        .setDescription('Test the confetti cannon system with different styles and effects')
        .addSubcommand(subcommand =>
            subcommand.setName('all-styles')
                .setDescription('Test all confetti styles')
        )
        .addSubcommand(subcommand =>
            subcommand.setName('achievement')
                .setDescription('Test achievement confetti')
        )
        .addSubcommand(subcommand =>
            subcommand.setName('milestone')
                .setDescription('Test milestone confetti')
        )
        .addSubcommand(subcommand =>
            subcommand.setName('custom')
                .setDescription('Test custom confetti with user preferences')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        
        if (subcommand === 'all-styles') {
            await this.testAllStyles(interaction);
        } else if (subcommand === 'achievement') {
            await this.testAchievementConfetti(interaction);
        } else if (subcommand === 'milestone') {
            await this.testMilestoneConfetti(interaction);
        } else if (subcommand === 'custom') {
            await this.testCustomConfetti(interaction);
        }
    },

    async testAllStyles(interaction) {
        const styles = [
            { name: 'celebration', emoji: '🎉' },
            { name: 'premium', emoji: '⭐' },
            { name: 'sparkle', emoji: '✨' },
            { name: 'galaxy', emoji: '🌌' },
            { name: 'rainbow', emoji: '🌈' }
        ];

        const confettiCannon = interaction.client.confettiCannon;
        
        if (!confettiCannon) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Confetti cannon not initialized!',
                ephemeral: true
            });
        }

        await SafeInteractionHandler.safeReply(interaction, {
            content: '🎊 Testing all confetti styles...',
            ephemeral: true
        });

        for (const style of styles) {
            const confettiEmbed = await confettiCannon.createConfettiEffect(
                `${style.emoji} ${style.name.toUpperCase()} Style Test`,
                `This is how the ${style.name} confetti style looks!`,
                style.name,
                1.0,
                interaction.user,
                style.emoji
            );

            await interaction.followUp({
                embeds: [confettiEmbed],
                ephemeral: true
            });

            // Small delay between styles
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    },

    async testAchievementConfetti(interaction) {
        const confettiCannon = interaction.client.confettiCannon;
        
        if (!confettiCannon) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Confetti cannon not initialized!',
                ephemeral: true
            });
        }

        const confettiEmbed = await confettiCannon.createConfettiEffect(
            '🏆 Achievement Unlocked!',
            'Test Achievement Badge\nYou have successfully tested the achievement confetti system!',
            'premium',
            1.5,
            interaction.user,
            '🏆'
        );

        confettiEmbed.addFields(
            { name: '🎁 Reward', value: '100 Test Tokens', inline: true },
            { name: '📈 Progress', value: 'Testing Complete!', inline: true }
        );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [confettiEmbed],
            ephemeral: true
        });
    },

    async testMilestoneConfetti(interaction) {
        const confettiCannon = interaction.client.confettiCannon;
        
        if (!confettiCannon) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Confetti cannon not initialized!',
                ephemeral: true
            });
        }

        const confettiEmbed = await confettiCannon.createConfettiEffect(
            '🌟 Milestone Reached!',
            'Level 10 Achieved!\nYou have reached a major milestone in your journey!',
            'galaxy',
            2.0,
            interaction.user,
            '🌟'
        );

        confettiEmbed.addFields(
            { name: '🚀 Level', value: '10', inline: true },
            { name: '🎯 Next Goal', value: 'Level 20', inline: true },
            { name: '🏅 Bonus', value: 'Special Milestone Reward', inline: true }
        );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [confettiEmbed],
            ephemeral: true
        });
    },

    async testCustomConfetti(interaction) {
        const confettiCannon = interaction.client.confettiCannon;
        
        if (!confettiCannon) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Confetti cannon not initialized!',
                ephemeral: true
            });
        }

        // Get user preferences
        const preferences = await storage.getConfettiPreferences(interaction.user.id);
        
        let style = 'celebration';
        let intensity = 1.0;
        let emoji = '🎉';
        
        if (preferences) {
            style = preferences.preferredStyle;
            intensity = preferences.intensity;
            emoji = preferences.favoriteEmoji;
        }

        const confettiEmbed = await confettiCannon.createConfettiEffect(
            '🎨 Custom Confetti Test',
            `Testing your personalized confetti settings!\nStyle: ${style}\nIntensity: ${intensity}x\nEmoji: ${emoji}`,
            style,
            intensity,
            interaction.user,
            emoji
        );

        const settingsButton = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('open_confetti_settings')
                .setLabel('Customize Settings')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('⚙️')
        );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [confettiEmbed],
            components: [settingsButton],
            ephemeral: true
        });
    }
};