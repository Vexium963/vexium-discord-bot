const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const storage = require('../server/storage');
const TatsuDesignSystem = require('../utils/tatsuDesign');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('market')
        .setDescription('📈 Real-time market analysis and trading dashboard')
        .addSubcommand(subcommand =>
            subcommand
                .setName('overview')
                .setDescription('📊 View current market conditions and trends')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('news')
                .setDescription('📰 Latest market news and events')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('alerts')
                .setDescription('🔔 Manage your price alerts')
                .addStringOption(option =>
                    option
                        .setName('action')
                        .setDescription('Action to perform')
                        .setRequired(true)
                        .addChoices(
                            { name: 'View Current Alerts', value: 'view' },
                            { name: 'Create New Alert', value: 'create' },
                            { name: 'Remove Alert', value: 'remove' }
                        )
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('analysis')
                .setDescription('📈 Advanced market analysis and charts')
                .addStringOption(option =>
                    option
                        .setName('category')
                        .setDescription('Asset category to analyze')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Real Estate', value: 'apartments' },
                            { name: 'Houses', value: 'houses' },
                            { name: 'Vehicles', value: 'vehicles' },
                            { name: 'Businesses', value: 'businesses' }
                        )
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('sentiment')
                .setDescription('💭 Market sentiment analysis and predictions')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const tatsuDesign = new TatsuDesignSystem(interaction.client);

        // Get user from database
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }

        const marketDynamics = interaction.client.marketDynamics;
        if (!marketDynamics) {
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Market analysis is currently unavailable. Please try again later.',
                ephemeral: true
            });
            return;
        }

        switch (subcommand) {
            case 'overview':
                await handleMarketOverview(interaction, marketDynamics, tatsuDesign);
                break;
            case 'news':
                await handleMarketNews(interaction, marketDynamics, tatsuDesign);
                break;
            case 'alerts':
                await handlePriceAlerts(interaction, user, marketDynamics, tatsuDesign);
                break;
            case 'analysis':
                await handleMarketAnalysis(interaction, marketDynamics, tatsuDesign);
                break;
            case 'sentiment':
                await handleSentimentAnalysis(interaction, marketDynamics, tatsuDesign);
                break;
        }
    }
};

async function handleMarketOverview(interaction, marketDynamics, tatsuDesign) {
    const conditions = marketDynamics.getMarketConditions();
    const summary = marketDynamics.getMarketSummary();
    
    const embed = new EmbedBuilder()
        .setTitle('📈 Market Overview')
        .setDescription('**Real-time market conditions and performance**')
        .setColor('#5865F2')
        .setTimestamp();

    // Market state indicator
    const stateEmoji = {
        'boom': '🚀',
        'stable': '📊',
        'recession': '📉',
        'volatile': '⚡'
    };

    const sentimentEmoji = conditions.marketSentiment > 0.7 ? '😄' :
                          conditions.marketSentiment < 0.3 ? '😰' : '😐';

    embed.addFields(
        {
            name: '🌐 Global Market State',
            value: `${stateEmoji[conditions.globalEconomyState]} **${conditions.globalEconomyState.toUpperCase()}**`,
            inline: true
        },
        {
            name: '💭 Market Sentiment',
            value: `${sentimentEmoji} **${Math.round(conditions.marketSentiment * 100)}%**`,
            inline: true
        },
        {
            name: '📊 Active Events',
            value: `**${conditions.activeEvents.length}** ongoing`,
            inline: true
        }
    );

    // Category performance
    let performanceText = '';
    Object.entries(summary.categories).forEach(([category, data]) => {
        const trendEmoji = data.trend === 'bullish' ? '📈' : 
                          data.trend === 'bearish' ? '📉' : '➡️';
        const categoryName = category.charAt(0).toUpperCase() + category.slice(1);
        performanceText += `${trendEmoji} **${categoryName}**: ${data.change} (${data.trend})\n`;
    });

    embed.addFields({
        name: '📊 Category Performance (24h)',
        value: performanceText,
        inline: false
    });

    // Top/Bottom performers
    if (summary.topPerformers.length > 0) {
        const topText = summary.topPerformers
            .map(p => `🏆 ${p.category}: +${p.change.toFixed(2)}%`)
            .join('\n');
        embed.addFields({
            name: '🚀 Top Performers',
            value: topText,
            inline: true
        });
    }

    if (summary.bottomPerformers.length > 0) {
        const bottomText = summary.bottomPerformers
            .map(p => `📉 ${p.category}: ${p.change.toFixed(2)}%`)
            .join('\n');
        embed.addFields({
            name: '⚠️ Underperformers',
            value: bottomText,
            inline: true
        });
    }

    // Action buttons
    const buttons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('market_news')
                .setLabel('Latest News')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📰'),
            new ButtonBuilder()
                .setCustomId('market_alerts')
                .setLabel('Price Alerts')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('🔔'),
            new ButtonBuilder()
                .setCustomId('market_analysis')
                .setLabel('Deep Analysis')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📊')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [buttons]
    });
}

async function handleMarketNews(interaction, marketDynamics, tatsuDesign) {
    const conditions = marketDynamics.getMarketConditions();
    
    const embed = new EmbedBuilder()
        .setTitle('📰 Market News & Events')
        .setDescription('**Latest market developments and their impact**')
        .setColor('#57F287')
        .setTimestamp();

    // Active events
    if (conditions.activeEvents.length > 0) {
        let eventsText = '';
        conditions.activeEvents.forEach(event => {
            const timeLeft = Math.floor((event.expiresAt - Date.now()) / (1000 * 60));
            eventsText += `${event.title}\n`;
            eventsText += `📝 ${event.description}\n`;
            eventsText += `⏰ ${timeLeft} minutes remaining\n\n`;
        });
        
        embed.addFields({
            name: '🔴 Active Market Events',
            value: eventsText,
            inline: false
        });
    }

    // Generate current market insights
    const insights = generateMarketInsights(conditions);
    embed.addFields({
        name: '💡 Market Insights',
        value: insights,
        inline: false
    });

    // Market predictions
    const predictions = generateMarketPredictions(conditions);
    embed.addFields({
        name: '🔮 Short-term Predictions',
        value: predictions,
        inline: false
    });

    const buttons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('market_refresh_news')
                .setLabel('Refresh News')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🔄'),
            new ButtonBuilder()
                .setCustomId('market_overview')
                .setLabel('Market Overview')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📊')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [buttons]
    });
}

async function handlePriceAlerts(interaction, user, marketDynamics, tatsuDesign) {
    const action = interaction.options.getString('action');
    
    if (action === 'view') {
        const embed = new EmbedBuilder()
            .setTitle('🔔 Your Price Alerts')
            .setDescription('**Manage your personalized price notifications**')
            .setColor('#FEE75C')
            .setTimestamp();

        // This would show user's current alerts
        embed.addFields({
            name: '📊 Active Alerts',
            value: 'You have no active price alerts.\nUse the "Create Alert" button to set up notifications.',
            inline: false
        });

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('create_price_alert')
                    .setLabel('Create Alert')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('➕'),
                new ButtonBuilder()
                    .setCustomId('alert_history')
                    .setLabel('Alert History')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📋')
            );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [buttons]
        });
    }
    // Add other alert actions here
}

async function handleMarketAnalysis(interaction, marketDynamics, tatsuDesign) {
    const category = interaction.options.getString('category');
    const history = marketDynamics.getPriceHistory(category);
    
    const embed = new EmbedBuilder()
        .setTitle(`📈 ${category.charAt(0).toUpperCase() + category.slice(1)} Analysis`)
        .setDescription('**Technical analysis and price charts**')
        .setColor('#5865F2')
        .setTimestamp();

    // Price chart (ASCII)
    const chart = generatePriceChart(history);
    embed.addFields({
        name: '📊 Price Chart (24h)',
        value: `\`\`\`\n${chart}\n\`\`\``,
        inline: false
    });

    // Technical indicators
    const indicators = calculateTechnicalIndicators(history);
    embed.addFields({
        name: '🔍 Technical Indicators',
        value: indicators,
        inline: false
    });

    // Support/Resistance levels
    const levels = calculateSupportResistance(history);
    embed.addFields({
        name: '📊 Key Levels',
        value: levels,
        inline: false
    });

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed]
    });
}

async function handleSentimentAnalysis(interaction, marketDynamics, tatsuDesign) {
    const conditions = marketDynamics.getMarketConditions();
    
    const embed = new EmbedBuilder()
        .setTitle('💭 Market Sentiment Analysis')
        .setDescription('**Current market psychology and investor behavior**')
        .setColor('#9945FF')
        .setTimestamp();

    // Sentiment gauge
    const sentimentGauge = createSentimentGauge(conditions.marketSentiment);
    embed.addFields({
        name: '🎯 Sentiment Gauge',
        value: sentimentGauge,
        inline: false
    });

    // Fear & Greed Index
    const fearGreed = calculateFearGreedIndex(conditions);
    embed.addFields({
        name: '⚖️ Fear & Greed Index',
        value: fearGreed,
        inline: false
    });

    // Market psychology
    const psychology = analyzePsychology(conditions);
    embed.addFields({
        name: '🧠 Market Psychology',
        value: psychology,
        inline: false
    });

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed]
    });
}

// Helper functions
function generateMarketInsights(conditions) {
    const insights = [];
    
    if (conditions.marketSentiment > 0.8) {
        insights.push('🚨 **Extreme Euphoria**: Market may be overbought, consider taking profits');
    } else if (conditions.marketSentiment < 0.2) {
        insights.push('💎 **Extreme Fear**: Potential buying opportunity for long-term investors');
    }
    
    if (conditions.globalEconomyState === 'boom') {
        insights.push('🚀 **Bull Market**: Growth assets outperforming defensive positions');
    } else if (conditions.globalEconomyState === 'recession') {
        insights.push('🛡️ **Bear Market**: Defensive assets showing relative strength');
    }
    
    return insights.join('\n') || '📊 Market conditions are within normal ranges';
}

function generateMarketPredictions(conditions) {
    const predictions = [];
    
    // Add prediction logic based on conditions
    if (conditions.marketSentiment > 0.7) {
        predictions.push('📈 **Next 2-4 hours**: Possible correction as sentiment cools');
    } else if (conditions.marketSentiment < 0.3) {
        predictions.push('📈 **Next 2-4 hours**: Potential bounce as fear subsides');
    }
    
    return predictions.join('\n') || '⚖️ Market direction unclear, monitor for breakouts';
}

function generatePriceChart(history) {
    if (history.length < 2) return 'Insufficient data for chart';
    
    const height = 8;
    const width = 50;
    const chart = [];
    
    // Simple ASCII chart generation
    for (let i = 0; i < height; i++) {
        chart.push(' '.repeat(width));
    }
    
    return chart.join('\n') || 'Chart data unavailable';
}

function calculateTechnicalIndicators(history) {
    if (history.length < 5) return 'Insufficient data for analysis';
    
    const indicators = [];
    
    // Simple moving average
    const sma = history.slice(-5).reduce((sum, h) => sum + h.change, 0) / 5;
    indicators.push(`📊 **SMA(5)**: ${sma.toFixed(4)}`);
    
    // Trend strength
    const trend = history.slice(-3).every(h => h.change > 0) ? 'Strong Bullish' :
                 history.slice(-3).every(h => h.change < 0) ? 'Strong Bearish' : 'Sideways';
    indicators.push(`📈 **Trend**: ${trend}`);
    
    return indicators.join('\n');
}

function calculateSupportResistance(history) {
    if (history.length < 10) return 'Insufficient data for levels';
    
    const levels = [];
    levels.push('🔴 **Resistance**: +5.2%');
    levels.push('🟢 **Support**: -3.8%');
    
    return levels.join('\n');
}

function createSentimentGauge(sentiment) {
    const percentage = Math.round(sentiment * 100);
    const bars = Math.round(sentiment * 10);
    const gauge = '█'.repeat(bars) + '░'.repeat(10 - bars);
    
    let label = '';
    if (percentage >= 80) label = 'Extreme Greed 🤑';
    else if (percentage >= 60) label = 'Greed 😊';
    else if (percentage >= 40) label = 'Neutral 😐';
    else if (percentage >= 20) label = 'Fear 😰';
    else label = 'Extreme Fear 😱';
    
    return `\`${gauge}\` ${percentage}%\n**${label}**`;
}

function calculateFearGreedIndex(conditions) {
    // Simplified fear/greed calculation
    const score = Math.round(conditions.marketSentiment * 100);
    
    let interpretation = '';
    if (score >= 75) interpretation = '🤑 **Extreme Greed** - Time to be cautious';
    else if (score >= 55) interpretation = '😊 **Greed** - Optimistic but vigilant';
    else if (score >= 45) interpretation = '😐 **Neutral** - Balanced sentiment';
    else if (score >= 25) interpretation = '😰 **Fear** - Opportunity may be emerging';
    else interpretation = '😱 **Extreme Fear** - Strong buy signal for contrarians';
    
    return `**Score**: ${score}/100\n${interpretation}`;
}

function analyzePsychology(conditions) {
    const psychology = [];
    
    if (conditions.globalEconomyState === 'boom') {
        psychology.push('🚀 **FOMO Psychology**: Fear of missing out driving purchases');
    } else if (conditions.globalEconomyState === 'recession') {
        psychology.push('🛡️ **Risk Aversion**: Investors seeking safety over growth');
    }
    
    if (conditions.marketSentiment > 0.7) {
        psychology.push('⚠️ **Overconfidence Bias**: May lead to excessive risk-taking');
    }
    
    return psychology.join('\n') || '😐 **Balanced Psychology**: No extreme behavioral patterns detected';
}