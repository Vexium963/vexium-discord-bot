const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const AnimatedLoadingScreens = require('../utils/animatedLoadingScreens');
const UnifiedDesignSystem = require('../utils/unifiedDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('loading-demo')
        .setDescription('Demonstrate animated loading screens with playful character interactions')
        .addSubcommand(subcommand =>
            subcommand
                .setName('showcase')
                .setDescription('View all loading screen characters and animations')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('economy')
                .setDescription('Demonstrate economy-themed loading with Penny')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('social')
                .setDescription('Demonstrate social-themed loading with Spark')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('gaming')
                .setDescription('Demonstrate gaming-themed loading with Sage')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('quick')
                .setDescription('Demonstrate quick loading with Dash')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('story')
                .setDescription('Demonstrate story-based loading animation')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('custom')
                .setDescription('Create custom loading screen')
                .addStringOption(option =>
                    option.setName('character')
                        .setDescription('Choose character')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Vex (Tech Expert)', value: 'vex' },
                            { name: 'Penny (Financial Advisor)', value: 'penny' },
                            { name: 'Spark (Energetic)', value: 'spark' },
                            { name: 'Sage (Wise)', value: 'sage' },
                            { name: 'Dash (Speedy)', value: 'dash' }
                        )
                )
                .addStringOption(option =>
                    option.setName('theme')
                        .setDescription('Choose theme')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Economy', value: 'economy' },
                            { name: 'Social', value: 'social' },
                            { name: 'Gaming', value: 'gaming' },
                            { name: 'General', value: 'general' }
                        )
                )
                .addIntegerOption(option =>
                    option.setName('duration')
                        .setDescription('Duration in milliseconds (1000-10000)')
                        .setRequired(false)
                        .setMinValue(1000)
                        .setMaxValue(10000)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const loadingScreens = new AnimatedLoadingScreens();

        try {
            await SafeInteractionHandler.safeDefer(interaction);

            switch (subcommand) {
                case 'showcase':
                    await handleShowcase(interaction, loadingScreens);
                    break;
                case 'economy':
                    await handleEconomyDemo(interaction, loadingScreens);
                    break;
                case 'social':
                    await handleSocialDemo(interaction, loadingScreens);
                    break;
                case 'gaming':
                    await handleGamingDemo(interaction, loadingScreens);
                    break;
                case 'quick':
                    await handleQuickDemo(interaction, loadingScreens);
                    break;
                case 'story':
                    await handleStoryDemo(interaction, loadingScreens);
                    break;
                case 'custom':
                    await handleCustomDemo(interaction, loadingScreens);
                    break;
            }
        } catch (error) {
            console.error('Error in loading-demo command:', error);
            await SafeInteractionHandler.safeFollowUp(interaction, {
                content: 'There was an error running the loading demo. Please try again.',
                ephemeral: true
            });
        }
    }
};

async function handleShowcase(interaction, loadingScreens) {
    const embed = new EmbedBuilder()
        .setTitle('🎭 Animated Loading Screens Showcase')
        .setDescription('Meet our playful characters who will guide you through loading experiences!')
        .setColor('#9B59B6')
        .setTimestamp();

    // Character showcase
    const characters = [
        { name: 'Vex', emoji: '🤖', desc: 'Tech-savvy robot who loves optimizing systems' },
        { name: 'Penny', emoji: '💰', desc: 'Financial expert focused on your economic success' },
        { name: 'Spark', emoji: '⚡', desc: 'Energetic dynamo who powers through tasks' },
        { name: 'Sage', emoji: '🧙‍♂️', desc: 'Wise wizard with ancient knowledge' },
        { name: 'Dash', emoji: '🏃‍♂️', desc: 'Speed demon who races through processes' }
    ];

    const charactersText = characters.map(char => 
        `${char.emoji} **${char.name}**: ${char.desc}`
    ).join('\n');

    embed.addFields({
        name: '🎨 Available Characters',
        value: charactersText,
        inline: false
    });

    // Themes showcase
    const themes = [
        { name: 'Economy', emoji: '💰', desc: 'Financial transactions and money management' },
        { name: 'Social', emoji: '👥', desc: 'Community interactions and social features' },
        { name: 'Gaming', emoji: '🎮', desc: 'Adventures and gaming experiences' },
        { name: 'General', emoji: '⚡', desc: 'Standard loading for various tasks' }
    ];

    const themesText = themes.map(theme => 
        `${theme.emoji} **${theme.name}**: ${theme.desc}`
    ).join('\n');

    embed.addFields({
        name: '🎯 Available Themes',
        value: themesText,
        inline: false
    });

    // Interactive buttons
    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('demo_economy')
                .setLabel('Economy Demo')
                .setStyle(ButtonStyle.Success)
                .setEmoji('💰'),
            new ButtonBuilder()
                .setCustomId('demo_social')
                .setLabel('Social Demo')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('⚡'),
            new ButtonBuilder()
                .setCustomId('demo_gaming')
                .setLabel('Gaming Demo')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🧙‍♂️'),
            new ButtonBuilder()
                .setCustomId('demo_quick')
                .setLabel('Quick Demo')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('🏃‍♂️')
        );

    await SafeInteractionHandler.safeFollowUp(interaction, {
        embeds: [embed],
        components: [actionRow]
    });
}

async function handleEconomyDemo(interaction, loadingScreens) {
    const steps = [
        { title: 'Initializing Wallet', description: 'Connecting to your digital wallet securely...' },
        { title: 'Verifying Funds', description: 'Checking available balance and transaction history...' },
        { title: 'Processing Transaction', description: 'Executing secure blockchain transaction...' },
        { title: 'Updating Records', description: 'Synchronizing with database and ledger...' },
        { title: 'Generating Receipt', description: 'Creating transaction confirmation...' }
    ];

    await loadingScreens.createLoadingScreen(interaction, {
        title: 'Economy Transaction Processing',
        description: 'Penny is handling your financial transaction with care!',
        theme: 'economy',
        character: 'penny',
        duration: 4000,
        steps: steps.map(step => ({ action: step.title, message: step.description }))
    });
}

async function handleSocialDemo(interaction, loadingScreens) {
    const steps = [
        { title: 'Scanning Social Networks', description: 'Analyzing community connections...' },
        { title: 'Calculating Engagement', description: 'Processing likes, shares, and comments...' },
        { title: 'Updating Social Score', description: 'Recalculating your influence metrics...' },
        { title: 'Generating Insights', description: 'Creating personalized recommendations...' },
        { title: 'Broadcasting Update', description: 'Sharing your achievements with friends...' }
    ];

    await loadingScreens.createLoadingScreen(interaction, {
        title: 'Social Network Analysis',
        description: 'Spark is energizing your social connections!',
        theme: 'social',
        character: 'spark',
        duration: 3500,
        steps: steps.map(step => ({ action: step.title, message: step.description }))
    });
}

async function handleGamingDemo(interaction, loadingScreens) {
    const storySteps = [
        { title: 'Entering the Realm', description: 'The mystical portal shimmers with ancient energy...' },
        { title: 'Consulting the Oracles', description: 'Seeking wisdom from the digital spirits...' },
        { title: 'Weaving Magic Spells', description: 'Casting enchantments of computation...' },
        { title: 'Summoning Allies', description: 'Calling upon the guardians of code...' },
        { title: 'Unlocking Mysteries', description: 'Revealing the secrets of the algorithm...' },
        { title: 'Completing the Quest', description: 'Victory approaches as the prophecy unfolds...' }
    ];

    await loadingScreens.createStoryLoader(interaction, storySteps, 'sage');
}

async function handleQuickDemo(interaction, loadingScreens) {
    await loadingScreens.createLoadingScreen(interaction, {
        title: 'Lightning Fast Processing',
        description: 'Dash is racing through your request at maximum speed!',
        theme: 'general',
        character: 'dash',
        duration: 2000,
        steps: [
            { action: 'Speed Check', message: 'Activating turbo mode...' },
            { action: 'Racing Through Data', message: 'Processing at light speed...' },
            { action: 'Final Sprint', message: 'Crossing the finish line...' }
        ]
    });
}

async function handleStoryDemo(interaction, loadingScreens) {
    const adventureSteps = [
        { title: 'The Journey Begins', description: 'You step into the digital wilderness...' },
        { title: 'Meeting the Guide', description: 'A wise AI companion joins your quest...' },
        { title: 'Facing the Challenge', description: 'Complex algorithms block your path...' },
        { title: 'Finding the Solution', description: 'Innovative thinking breaks through barriers...' },
        { title: 'Claiming the Reward', description: 'Your perseverance pays off magnificently...' },
        { title: 'Returning Home', description: 'The adventure concludes with newfound wisdom...' }
    ];

    await loadingScreens.createStoryLoader(interaction, adventureSteps, 'vex');
}

async function handleCustomDemo(interaction, loadingScreens) {
    const character = interaction.options.getString('character') || 'vex';
    const theme = interaction.options.getString('theme') || 'general';
    const duration = interaction.options.getInteger('duration') || 3000;

    const customSteps = [
        { title: 'Initializing Custom Process', description: 'Setting up your personalized experience...' },
        { title: 'Applying Preferences', description: 'Customizing based on your selections...' },
        { title: 'Optimizing Performance', description: 'Fine-tuning for maximum efficiency...' },
        { title: 'Finalizing Setup', description: 'Completing your custom configuration...' }
    ];

    await loadingScreens.createLoadingScreen(interaction, {
        title: `Custom Loading Experience - ${character.charAt(0).toUpperCase() + character.slice(1)}`,
        description: `Your personalized loading screen with ${character} in ${theme} theme!`,
        theme,
        character,
        duration,
        steps: customSteps.map(step => ({ action: step.title, message: step.description }))
    });
}

// Button handler helpers (would be integrated into main button handler)
async function handleDemoButton(interaction, loadingScreens) {
    const customId = interaction.customId;
    
    switch (customId) {
        case 'demo_economy':
            await handleEconomyDemo(interaction, loadingScreens);
            break;
        case 'demo_social':
            await handleSocialDemo(interaction, loadingScreens);
            break;
        case 'demo_gaming':
            await handleGamingDemo(interaction, loadingScreens);
            break;
        case 'demo_quick':
            await handleQuickDemo(interaction, loadingScreens);
            break;
    }
}