const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('demo')
        .setDescription('🎯 Demo micro-interactions and animations')
        .addStringOption(option =>
            option.setName('effect')
                .setDescription('Choose an effect to demonstrate')
                .setRequired(false)
                .addChoices(
                    { name: 'Ripple Effect', value: 'ripple' },
                    { name: 'Pulse Animation', value: 'pulse' },
                    { name: 'Button Carousel', value: 'carousel' },
                    { name: 'Loading States', value: 'loading' },
                    { name: 'Slide Animation', value: 'slide' }
                )
        ),

    async execute(interaction) {
        const effect = interaction.options?.getString?.('effect') || interaction.args?.[0]?.toLowerCase() || 'main';
        
        const microInteractionManager = interaction.client.microInteractionManager;
        const animationManager = interaction.client.animationManager;
        
        try {
            switch (effect) {
                case 'ripple':
                    await showRippleDemo(interaction, microInteractionManager);
                    break;
                case 'pulse':
                    await showPulseDemo(interaction, microInteractionManager);
                    break;
                case 'carousel':
                    await showCarouselDemo(interaction, microInteractionManager);
                    break;
                case 'loading':
                    await showLoadingDemo(interaction, animationManager);
                    break;
                case 'slide':
                    await showSlideDemo(interaction, microInteractionManager);
                    break;
                default:
                    await showMainDemo(interaction, microInteractionManager, animationManager);
            }
        } catch (error) {
            console.error('Error in demo command:', error);
            const errorMessage = {
                content: '❌ Demo failed. Please try again.',
                ephemeral: true
            };
            
            if (interaction.reply) {
                await SafeInteractionHandler.safeReply(interaction, errorMessage);
            } else if (interaction.channel) {
                await interaction.channel.send(errorMessage);
            }
        }
    }
};

async function showMainDemo(interaction, microInteractionManager, animationManager) {
    const embed = new EmbedBuilder()
        .setTitle('🎯 Micro-Interactions Demo')
        .setDescription('Experience smooth animations and interactive elements!')
        .addFields(
            { name: '✨ Features', value: 'Ripple effects, pulse animations, loading states, and more', inline: false },
            { name: '🎮 Interactive', value: 'Click buttons below to see different effects', inline: false },
            { name: '🎨 Smooth', value: 'All animations use optimized timing and transitions', inline: false }
        )
        .setColor('#4a90e2')
        .setTimestamp();

    const buttons = new ActionRowBuilder()
        .addComponents(
            microInteractionManager.createInteractiveButton('demo_ripple', '💫 Ripple Effect', ButtonStyle.Primary),
            microInteractionManager.createInteractiveButton('demo_pulse', '🔄 Pulse Animation', ButtonStyle.Secondary),
            microInteractionManager.createInteractiveButton('demo_loading', '⏳ Loading Demo', ButtonStyle.Success),
            microInteractionManager.createInteractiveButton('demo_carousel', '🎠 Carousel', ButtonStyle.Danger)
        );

    // Apply fade-in animation
    if (animationManager && animationManager.supportsAnimations(interaction)) {
        const loadingEmbed = animationManager.createLoadingEmbed('Starting Demo', 'Preparing interactive elements...');
        await animationManager.sendMessage(interaction, { embeds: [loadingEmbed] });
        
        await animationManager.sleep(800);
        
        await animationManager.editMessage(interaction, {
            embeds: [embed],
            components: [buttons]
        });
    } else {
        if (interaction.reply) {
            await SafeInteractionHandler.safeReply(interaction, {
                embeds: [embed],
                components: [buttons]
            });
        } else if (interaction.channel) {
            await interaction.channel.send({
                embeds: [embed],
                components: [buttons]
            });
        }
    }
}

async function showRippleDemo(interaction, microInteractionManager) {
    const embed = new EmbedBuilder()
        .setTitle('💫 Ripple Effect Demo')
        .setDescription('Watch the button create ripple effects when clicked!')
        .addFields(
            { name: '🌊 Effect', value: 'Simulates water ripples spreading from click point', inline: true },
            { name: '⚡ Duration', value: '500ms smooth transition', inline: true },
            { name: '🎯 Usage', value: 'Perfect for confirmation actions', inline: true }
        )
        .setColor('#00ff88')
        .setTimestamp();

    const button = new ActionRowBuilder()
        .addComponents(
            microInteractionManager.createInteractiveButton('ripple_trigger', '🌊 Create Ripple', ButtonStyle.Primary)
        );

    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [button]
        });
    } else if (interaction.channel) {
        await interaction.channel.send({
            embeds: [embed],
            components: [button]
        });
    }
}

async function showPulseDemo(interaction, microInteractionManager) {
    const embed = new EmbedBuilder()
        .setTitle('🔄 Pulse Animation Demo')
        .setDescription('Experience rhythmic pulsing effects!')
        .addFields(
            { name: '💓 Pattern', value: 'Smooth color transitions in sequence', inline: true },
            { name: '🎵 Rhythm', value: '3 pulses with 200ms intervals', inline: true },
            { name: '🌈 Colors', value: 'Primary → Secondary → Success', inline: true }
        )
        .setColor('#ff6b6b')
        .setTimestamp();

    const button = new ActionRowBuilder()
        .addComponents(
            microInteractionManager.createInteractiveButton('pulse_trigger', '💓 Start Pulse', ButtonStyle.Primary)
        );

    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [button]
        });
    } else if (interaction.channel) {
        await interaction.channel.send({
            embeds: [embed],
            components: [button]
        });
    }
}

async function showCarouselDemo(interaction, microInteractionManager) {
    const items = [
        { name: 'Feature 1', description: 'Smooth Navigation' },
        { name: 'Feature 2', description: 'Interactive Elements' },
        { name: 'Feature 3', description: 'Visual Feedback' },
        { name: 'Feature 4', description: 'Responsive Design' },
        { name: 'Feature 5', description: 'Accessibility' }
    ];

    const embed = new EmbedBuilder()
        .setTitle('🎠 Button Carousel Demo')
        .setDescription(`**${items[0].name}**\n\n${items[0].description}`)
        .addFields(
            { name: '🎯 Current', value: `${items[0].name}`, inline: true },
            { name: '📊 Progress', value: `1 / ${items.length}`, inline: true },
            { name: '🎮 Controls', value: 'Use Previous/Next buttons', inline: true }
        )
        .setColor('#9b59b6')
        .setTimestamp();

    const buttons = microInteractionManager.createButtonCarousel(items, 0, { prefix: 'demo_carousel' });

    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [buttons]
        });
    } else if (interaction.channel) {
        await interaction.channel.send({
            embeds: [embed],
            components: [buttons]
        });
    }
}

async function showLoadingDemo(interaction, animationManager) {
    const embed = new EmbedBuilder()
        .setTitle('⏳ Loading States Demo')
        .setDescription('Watch various loading animations in action!')
        .addFields(
            { name: '🔄 Spinner', value: 'Rotating loading indicator', inline: true },
            { name: '📊 Progress', value: 'Step-by-step progress bar', inline: true },
            { name: '🎨 Smooth', value: 'Optimized for Discord', inline: true }
        )
        .setColor('#f39c12')
        .setTimestamp();

    const button = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('loading_trigger')
                .setLabel('⏳ Start Loading Demo')
                .setStyle(ButtonStyle.Primary)
        );

    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [button]
        });
    } else if (interaction.channel) {
        await interaction.channel.send({
            embeds: [embed],
            components: [button]
        });
    }
}

async function showSlideDemo(interaction, microInteractionManager) {
    const slides = [
        {
            title: '🌟 Welcome to Vexium',
            description: 'Experience the future of Discord economy bots',
            color: '#4a90e2'
        },
        {
            title: '💰 Earn Vexium Tokens',
            description: 'Daily rewards, work activities, and more',
            color: '#00ff88'
        },
        {
            title: '🎨 Create & Trade NFTs',
            description: 'Build collections and explore the marketplace',
            color: '#9b59b6'
        }
    ];

    const currentSlide = slides[0];
    const embed = new EmbedBuilder()
        .setTitle(currentSlide.title)
        .setDescription(currentSlide.description)
        .addFields(
            { name: '📱 Slide', value: '1 / 3', inline: true },
            { name: '🎯 Demo', value: 'Slide Animation', inline: true },
            { name: '⚡ Effect', value: 'Smooth Transitions', inline: true }
        )
        .setColor(currentSlide.color)
        .setTimestamp();

    const buttons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('slide_prev_0')
                .setLabel('◀️ Previous')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(true),
            new ButtonBuilder()
                .setCustomId('slide_next_0')
                .setLabel('Next ▶️')
                .setStyle(ButtonStyle.Primary)
        );

    if (interaction.reply) {
        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [buttons]
        });
    } else if (interaction.channel) {
        await interaction.channel.send({
            embeds: [embed],
            components: [buttons]
        });
    }
}