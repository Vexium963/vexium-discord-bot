const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('emoji-test')
        .setDescription('🎨 Test custom animated emojis and their integration'),

    async execute(interaction) {
        try {
            const customEmojis = interaction.client.customEmojis;
            
            // Test all custom emojis
            const testEmbed = new EmbedBuilder()
                .setTitle(`${customEmojis.getAnimatedEmoji('celebration_burst')} Custom Emoji Test`)
                .setDescription('Testing all custom animated emojis in the system')
                .addFields(
                    { 
                        name: `${customEmojis.getAnimatedEmoji('coin_flip')} Economy Emojis`, 
                        value: `${customEmojis.getAnimatedEmoji('coin_flip')} Coin Flip\n${customEmojis.getAnimatedEmoji('wallet_open')} Wallet\n${customEmojis.getAnimatedEmoji('chart_rising')} Chart`, 
                        inline: true 
                    },
                    { 
                        name: `${customEmojis.getAnimatedEmoji('sparkle_trail')} Animation Emojis`, 
                        value: `${customEmojis.getAnimatedEmoji('sparkle_trail')} Sparkles\n${customEmojis.getAnimatedEmoji('fire_animation')} Fire\n${customEmojis.getAnimatedEmoji('rocket_launch')} Rocket`, 
                        inline: true 
                    },
                    { 
                        name: `${customEmojis.getAnimatedEmoji('badge_shine')} Achievement Emojis`, 
                        value: `${customEmojis.getAnimatedEmoji('badge_shine')} Badge\n${customEmojis.getAnimatedEmoji('crown_glow')} Crown\n${customEmojis.getAnimatedEmoji('milestone_reach')} Milestone`, 
                        inline: true 
                    }
                )
                .setColor('#4a90e2')
                .setTimestamp();

            // Test animated sequences
            const sequenceEmbed = new EmbedBuilder()
                .setTitle(`${customEmojis.getAnimatedEmoji('loading_dots')} Animated Sequences`)
                .setDescription('Examples of text-based animated sequences')
                .addFields(
                    { 
                        name: 'Loading Animation', 
                        value: customEmojis.createAnimatedSequence('loading').join(' → '), 
                        inline: false 
                    },
                    { 
                        name: 'Celebration Animation', 
                        value: customEmojis.createAnimatedSequence('celebration').join(' → '), 
                        inline: false 
                    },
                    { 
                        name: 'Progress Animation', 
                        value: customEmojis.createAnimatedSequence('progress').join('\n'), 
                        inline: false 
                    }
                )
                .setColor('#27ae60');

            // Test command-specific emoji sets
            const commandEmojis = customEmojis.getCommandEmojis();
            const commandEmbed = new EmbedBuilder()
                .setTitle(`${customEmojis.getAnimatedEmoji('progress_bar')} Command-Specific Emojis`)
                .setDescription('Emojis optimized for different bot commands')
                .addFields(
                    { 
                        name: `${commandEmojis.daily.main} Daily Command`, 
                        value: `Main: ${commandEmojis.daily.main}\nStreak: ${commandEmojis.daily.streak}\nReward: ${commandEmojis.daily.reward}`, 
                        inline: true 
                    },
                    { 
                        name: `${commandEmojis.work.main} Work Command`, 
                        value: `Main: ${commandEmojis.work.main}\nTools: ${commandEmojis.work.tools}\nSuccess: ${commandEmojis.work.success}`, 
                        inline: true 
                    },
                    { 
                        name: `${commandEmojis.onboarding.main} Onboarding`, 
                        value: `Main: ${commandEmojis.onboarding.main}\nProgress: ${commandEmojis.onboarding.progress}\nMilestone: ${commandEmojis.onboarding.milestone}`, 
                        inline: true 
                    }
                )
                .setColor('#e74c3c');

            // Test progress bar creation
            const progressEmbed = new EmbedBuilder()
                .setTitle(`${customEmojis.getAnimatedEmoji('chart_rising')} Progress Bar Styles`)
                .setDescription('Different progress bar visualization styles')
                .addFields(
                    { 
                        name: 'Modern Style', 
                        value: customEmojis.createProgressBar(7, 10, 15, 'modern'), 
                        inline: false 
                    },
                    { 
                        name: 'Gems Style', 
                        value: customEmojis.createProgressBar(4, 10, 10, 'gems'), 
                        inline: false 
                    },
                    { 
                        name: 'Fire Style', 
                        value: customEmojis.createProgressBar(6, 10, 12, 'fire'), 
                        inline: false 
                    }
                )
                .setColor('#9b59b6');

            const button = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('emoji_test_animate')
                        .setLabel(`${customEmojis.getEmoji('sparkles')} Animate!`)
                        .setStyle(ButtonStyle.Primary)
                );

            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [testEmbed, sequenceEmbed, commandEmbed, progressEmbed],
                components: [button],
                ephemeral: true
            });

        } catch (error) {
            console.error('Error in emoji-test command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Error testing custom emojis. Please check the console for details.',
                ephemeral: true
            });
        }
    }
};