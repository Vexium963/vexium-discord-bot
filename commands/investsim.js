const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const TatsuDesign = require('../utils/tatsuDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('investsim')
        .setDescription('One-click investment simulation mode')
        .addSubcommand(subcommand =>
            subcommand
                .setName('quick')
                .setDescription('Quick investment simulation with preset scenarios')
                .addStringOption(option =>
                    option
                        .setName('scenario')
                        .setDescription('Investment scenario to simulate')
                        .setRequired(false)
                        .addChoices(
                            { name: 'Conservative Growth', value: 'conservative' },
                            { name: 'Balanced Portfolio', value: 'balanced' },
                            { name: 'Aggressive Growth', value: 'aggressive' },
                            { name: 'Day Trading', value: 'daytrading' },
                            { name: 'Long-term Hold', value: 'longterm' },
                            { name: 'Risk Assessment', value: 'risk' }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('amount')
                        .setDescription('Investment amount in Vexium')
                        .setRequired(false)
                        .setMinValue(100)
                        .setMaxValue(100000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('custom')
                .setDescription('Custom investment simulation with your parameters')
                .addIntegerOption(option =>
                    option
                        .setName('amount')
                        .setDescription('Investment amount in Vexium')
                        .setRequired(true)
                        .setMinValue(100)
                        .setMaxValue(100000)
                )
                .addStringOption(option =>
                    option
                        .setName('strategy')
                        .setDescription('Investment strategy')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Growth Stocks', value: 'growth' },
                            { name: 'Value Investing', value: 'value' },
                            { name: 'Dividend Stocks', value: 'dividend' },
                            { name: 'Crypto Focus', value: 'crypto' },
                            { name: 'Real Estate', value: 'realestate' },
                            { name: 'Bonds', value: 'bonds' }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('timeframe')
                        .setDescription('Investment timeframe in months')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(120)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('compare')
                .setDescription('Compare multiple investment strategies side-by-side')
                .addIntegerOption(option =>
                    option
                        .setName('amount')
                        .setDescription('Investment amount in Vexium')
                        .setRequired(true)
                        .setMinValue(100)
                        .setMaxValue(100000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('market')
                .setDescription('Simulate different market conditions')
                .addStringOption(option =>
                    option
                        .setName('condition')
                        .setDescription('Market condition to simulate')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Bull Market', value: 'bull' },
                            { name: 'Bear Market', value: 'bear' },
                            { name: 'Volatile Market', value: 'volatile' },
                            { name: 'Stable Growth', value: 'stable' },
                            { name: 'Recession', value: 'recession' },
                            { name: 'Recovery', value: 'recovery' }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('amount')
                        .setDescription('Investment amount in Vexium')
                        .setRequired(false)
                        .setMinValue(100)
                        .setMaxValue(100000)
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const storage = interaction.client.storage || require('../server/storage').storage;
        const user = await storage.getUserByDiscordId(interaction.user.id);
        const tatsuDesign = new TatsuDesign();

        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please create an account first using `/start`.',
                ephemeral: true
            });
        }

        switch (subcommand) {
            case 'quick':
                await handleQuickSimulation(interaction, user, tatsuDesign);
                break;
            case 'custom':
                await handleCustomSimulation(interaction, user, tatsuDesign);
                break;
            case 'compare':
                await handleCompareSimulation(interaction, user, tatsuDesign);
                break;
            case 'market':
                await handleMarketSimulation(interaction, user, tatsuDesign);
                break;
        }
    },

    async handleInvestSimButton(interaction) {
        const customId = interaction.customId;
        const scenario = customId.split('_')[1];
        const storage = interaction.client.storage || require('../server/storage').storage;
        const user = await storage.getUserByDiscordId(interaction.user.id);
        const tatsuDesign = new TatsuDesign();

        if (!user) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Please create an account first using `/start`.',
                ephemeral: true
            });
        }

        try {
            await interaction.deferUpdate();
            
            if (scenario === 'rerun') {
                // Rerun last simulation
                const simulation = await runInvestmentSimulation('balanced', 1000);
                const embed = createSimulationEmbed(simulation, tatsuDesign);
                
                const actionRow = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('investsim_rerun')
                            .setLabel('Run Again')
                            .setStyle(ButtonStyle.Primary)
                            .setEmoji('🔄'),
                        new ButtonBuilder()
                            .setCustomId('investsim_details')
                            .setLabel('View Details')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('📋'),
                        new ButtonBuilder()
                            .setCustomId('investsim_compare')
                            .setLabel('Compare')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('📊')
                    );

                await interaction.editReply({
                    embeds: [embed],
                    components: [actionRow]
                });
            } else if (['conservative', 'balanced', 'aggressive', 'daytrading', 'longterm', 'risk'].includes(scenario)) {
                // Run specific scenario
                const simulation = await runInvestmentSimulation(scenario, 1000);
                const embed = createSimulationEmbed(simulation, tatsuDesign);
                
                const actionRow = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('investsim_rerun')
                            .setLabel('Run Again')
                            .setStyle(ButtonStyle.Primary)
                            .setEmoji('🔄'),
                        new ButtonBuilder()
                            .setCustomId('investsim_details')
                            .setLabel('View Details')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('📋'),
                        new ButtonBuilder()
                            .setCustomId('investsim_compare')
                            .setLabel('Compare')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('📊')
                    );

                await interaction.editReply({
                    embeds: [embed],
                    components: [actionRow]
                });
            } else if (scenario === 'details') {
                // Show detailed breakdown
                const detailsEmbed = new EmbedBuilder()
                    .setTitle('📊 Investment Simulation Details')
                    .setDescription('**Understanding Your Investment Results**')
                    .setColor('#5865F2')
                    .addFields(
                        {
                            name: '📈 Key Metrics Explained',
                            value: '• **Total Return**: Overall profit/loss percentage\n• **Annualized Return**: Expected yearly return rate\n• **Max Drawdown**: Largest loss from peak value\n• **Sharpe Ratio**: Risk-adjusted return measure',
                            inline: false
                        },
                        {
                            name: '⚠️ Risk Levels',
                            value: '• **Low**: Stable but modest returns\n• **Moderate**: Balanced risk and reward\n• **High**: Volatile but high potential\n• **Very High**: Extreme volatility',
                            inline: false
                        },
                        {
                            name: '💡 Investment Tips',
                            value: '• Diversify across multiple strategies\n• Consider your risk tolerance\n• Long-term investing reduces volatility\n• Regular investing (DCA) can smooth returns',
                            inline: false
                        }
                    )
                    .setTimestamp();

                await interaction.editReply({
                    embeds: [detailsEmbed]
                });
            } else if (scenario === 'compare') {
                // Run comparison simulation
                const amount = 1000;
                const strategies = ['conservative', 'balanced', 'aggressive', 'daytrading', 'longterm'];
                const comparisons = [];
                
                for (const strategy of strategies) {
                    const simulation = await runInvestmentSimulation(strategy, amount);
                    comparisons.push(simulation);
                }
                
                const embed = createComparisonEmbed(comparisons, amount, tatsuDesign);
                
                const actionRow = new ActionRowBuilder()
                    .addComponents(
                        new ButtonBuilder()
                            .setCustomId('investsim_detailed_compare')
                            .setLabel('Detailed View')
                            .setStyle(ButtonStyle.Primary)
                            .setEmoji('📊'),
                        new ButtonBuilder()
                            .setCustomId('investsim_best_strategy')
                            .setLabel('Best Strategy')
                            .setStyle(ButtonStyle.Success)
                            .setEmoji('🏆'),
                        new ButtonBuilder()
                            .setCustomId('investsim_risk_reward')
                            .setLabel('Risk/Reward')
                            .setStyle(ButtonStyle.Secondary)
                            .setEmoji('⚖️')
                    );

                await interaction.editReply({
                    embeds: [embed],
                    components: [actionRow]
                });
            }
        } catch (error) {
            console.error('Error handling investment simulation button:', error);
            await interaction.editReply({
                content: '❌ An error occurred while processing your simulation.',
                embeds: [],
                components: []
            });
        }
    }
};

async function handleQuickSimulation(interaction, user, tatsuDesign) {
    const scenario = interaction.options.getString('scenario');
    const amount = interaction.options.getInteger('amount') || 1000;

    if (!scenario) {
        // Show scenario selection menu
        const scenarioEmbed = new EmbedBuilder()
            .setTitle('📊 Investment Simulation - Quick Mode')
            .setDescription('Choose from preset investment scenarios to simulate potential returns')
            .setColor('#5865F2')
            .addFields(
                {
                    name: '🛡️ Conservative Growth',
                    value: '• Low risk, steady returns\n• 3-7% annual growth\n• Bonds & stable stocks',
                    inline: true
                },
                {
                    name: '⚖️ Balanced Portfolio',
                    value: '• Moderate risk & reward\n• 5-12% annual growth\n• Mixed asset classes',
                    inline: true
                },
                {
                    name: '🚀 Aggressive Growth',
                    value: '• High risk, high reward\n• 8-25% annual growth\n• Growth stocks & crypto',
                    inline: true
                },
                {
                    name: '⚡ Day Trading',
                    value: '• Very high risk\n• Daily profit/loss cycles\n• Active management',
                    inline: true
                },
                {
                    name: '🏦 Long-term Hold',
                    value: '• Buy & hold strategy\n• 6-15% annual growth\n• Compound interest focus',
                    inline: true
                },
                {
                    name: '🎯 Risk Assessment',
                    value: '• Test your risk tolerance\n• Multiple scenarios\n• Educational insights',
                    inline: true
                }
            )
            .setFooter({ text: 'Use buttons below to select a scenario' })
            .setTimestamp();

        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('investsim_conservative')
                    .setLabel('Conservative')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🛡️'),
                new ButtonBuilder()
                    .setCustomId('investsim_balanced')
                    .setLabel('Balanced')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('⚖️'),
                new ButtonBuilder()
                    .setCustomId('investsim_aggressive')
                    .setLabel('Aggressive')
                    .setStyle(ButtonStyle.Danger)
                    .setEmoji('🚀')
            );

        const actionRow2 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('investsim_daytrading')
                    .setLabel('Day Trading')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⚡'),
                new ButtonBuilder()
                    .setCustomId('investsim_longterm')
                    .setLabel('Long-term')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('🏦'),
                new ButtonBuilder()
                    .setCustomId('investsim_risk')
                    .setLabel('Risk Test')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🎯')
            );

        // Use safe interaction handler
        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [scenarioEmbed],
            components: [actionRow, actionRow2]
        });
        return;
    }

    // Run the selected scenario
    const simulation = await runInvestmentSimulation(scenario, amount);
    const embed = createSimulationEmbed(simulation, tatsuDesign);
    
    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('investsim_rerun')
                .setLabel('Run Again')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🔄'),
            new ButtonBuilder()
                .setCustomId('investsim_details')
                .setLabel('View Details')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📋'),
            new ButtonBuilder()
                .setCustomId('investsim_compare')
                .setLabel('Compare')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📊')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [actionRow]
    });
}

async function handleCustomSimulation(interaction, user, tatsuDesign) {
    const amount = interaction.options.getInteger('amount');
    const strategy = interaction.options.getString('strategy');
    const timeframe = interaction.options.getInteger('timeframe');

    const simulation = await runCustomSimulation(amount, strategy, timeframe);
    const embed = createCustomSimulationEmbed(simulation, tatsuDesign);
    
    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('investsim_adjust')
                .setLabel('Adjust Parameters')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('⚙️'),
            new ButtonBuilder()
                .setCustomId('investsim_optimize')
                .setLabel('Optimize')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🎯'),
            new ButtonBuilder()
                .setCustomId('investsim_risk_analysis')
                .setLabel('Risk Analysis')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('⚠️')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [actionRow]
    });
}

async function handleCompareSimulation(interaction, user, tatsuDesign) {
    const amount = interaction.options.getInteger('amount');
    
    // Run multiple simulations for comparison
    const strategies = ['conservative', 'balanced', 'aggressive', 'daytrading', 'longterm'];
    const comparisons = [];
    
    for (const strategy of strategies) {
        const simulation = await runInvestmentSimulation(strategy, amount);
        comparisons.push(simulation);
    }
    
    const embed = createComparisonEmbed(comparisons, amount, tatsuDesign);
    
    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('investsim_detailed_compare')
                .setLabel('Detailed View')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📊'),
            new ButtonBuilder()
                .setCustomId('investsim_best_strategy')
                .setLabel('Best Strategy')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🏆'),
            new ButtonBuilder()
                .setCustomId('investsim_risk_reward')
                .setLabel('Risk/Reward')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('⚖️')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [actionRow]
    });
}

async function handleMarketSimulation(interaction, user, tatsuDesign) {
    const condition = interaction.options.getString('condition');
    const amount = interaction.options.getInteger('amount') || 1000;

    const simulation = await runMarketConditionSimulation(condition, amount);
    const embed = createMarketSimulationEmbed(simulation, tatsuDesign);
    
    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('investsim_market_history')
                .setLabel('Historical Data')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📈'),
            new ButtonBuilder()
                .setCustomId('investsim_strategy_tips')
                .setLabel('Strategy Tips')
                .setStyle(ButtonStyle.Success)
                .setEmoji('💡'),
            new ButtonBuilder()
                .setCustomId('investsim_market_compare')
                .setLabel('Compare Markets')
                .setStyle(ButtonStyle.Secondary)
                .setEmoji('📊')
        );

    await SafeInteractionHandler.safeReply(interaction, {
        embeds: [embed],
        components: [actionRow]
    });
}

async function runInvestmentSimulation(scenario, amount) {
    const scenarios = {
        conservative: {
            name: 'Conservative Growth',
            minReturn: 0.03,
            maxReturn: 0.07,
            volatility: 0.05,
            riskLevel: 'Low',
            timeframe: 12
        },
        balanced: {
            name: 'Balanced Portfolio',
            minReturn: 0.05,
            maxReturn: 0.12,
            volatility: 0.15,
            riskLevel: 'Moderate',
            timeframe: 12
        },
        aggressive: {
            name: 'Aggressive Growth',
            minReturn: 0.08,
            maxReturn: 0.25,
            volatility: 0.30,
            riskLevel: 'High',
            timeframe: 12
        },
        daytrading: {
            name: 'Day Trading',
            minReturn: -0.20,
            maxReturn: 0.40,
            volatility: 0.50,
            riskLevel: 'Very High',
            timeframe: 1
        },
        longterm: {
            name: 'Long-term Hold',
            minReturn: 0.06,
            maxReturn: 0.15,
            volatility: 0.20,
            riskLevel: 'Moderate',
            timeframe: 36
        },
        risk: {
            name: 'Risk Assessment',
            minReturn: -0.30,
            maxReturn: 0.30,
            volatility: 0.40,
            riskLevel: 'Variable',
            timeframe: 6
        }
    };

    const config = scenarios[scenario];
    const monthlyReturns = [];
    let currentValue = amount;
    
    for (let month = 0; month < config.timeframe; month++) {
        const randomReturn = config.minReturn + Math.random() * (config.maxReturn - config.minReturn);
        const volatilityAdjustment = (Math.random() - 0.5) * config.volatility;
        const monthlyReturn = (randomReturn + volatilityAdjustment) / 12;
        
        currentValue *= (1 + monthlyReturn);
        monthlyReturns.push({
            month: month + 1,
            value: currentValue,
            return: monthlyReturn
        });
    }

    const totalReturn = (currentValue - amount) / amount;
    const annualizedReturn = Math.pow(currentValue / amount, 12 / config.timeframe) - 1;
    
    return {
        scenario: config.name,
        initialAmount: amount,
        finalAmount: currentValue,
        totalReturn: totalReturn,
        annualizedReturn: annualizedReturn,
        riskLevel: config.riskLevel,
        timeframe: config.timeframe,
        monthlyData: monthlyReturns,
        maxDrawdown: calculateMaxDrawdown(monthlyReturns),
        sharpeRatio: calculateSharpeRatio(monthlyReturns)
    };
}

async function runCustomSimulation(amount, strategy, timeframe) {
    const strategies = {
        growth: { minReturn: 0.08, maxReturn: 0.20, volatility: 0.25 },
        value: { minReturn: 0.05, maxReturn: 0.12, volatility: 0.18 },
        dividend: { minReturn: 0.04, maxReturn: 0.08, volatility: 0.12 },
        crypto: { minReturn: -0.30, maxReturn: 0.50, volatility: 0.60 },
        realestate: { minReturn: 0.03, maxReturn: 0.15, volatility: 0.20 },
        bonds: { minReturn: 0.02, maxReturn: 0.06, volatility: 0.08 }
    };

    const config = strategies[strategy];
    const monthlyReturns = [];
    let currentValue = amount;
    
    for (let month = 0; month < timeframe; month++) {
        const randomReturn = config.minReturn + Math.random() * (config.maxReturn - config.minReturn);
        const volatilityAdjustment = (Math.random() - 0.5) * config.volatility;
        const monthlyReturn = (randomReturn + volatilityAdjustment) / 12;
        
        currentValue *= (1 + monthlyReturn);
        monthlyReturns.push({
            month: month + 1,
            value: currentValue,
            return: monthlyReturn
        });
    }

    const totalReturn = (currentValue - amount) / amount;
    const annualizedReturn = Math.pow(currentValue / amount, 12 / timeframe) - 1;
    
    return {
        strategy: strategy,
        initialAmount: amount,
        finalAmount: currentValue,
        totalReturn: totalReturn,
        annualizedReturn: annualizedReturn,
        timeframe: timeframe,
        monthlyData: monthlyReturns,
        maxDrawdown: calculateMaxDrawdown(monthlyReturns),
        sharpeRatio: calculateSharpeRatio(monthlyReturns)
    };
}

async function runMarketConditionSimulation(condition, amount) {
    const conditions = {
        bull: { trend: 0.15, volatility: 0.20, crashRisk: 0.05 },
        bear: { trend: -0.10, volatility: 0.30, crashRisk: 0.20 },
        volatile: { trend: 0.05, volatility: 0.40, crashRisk: 0.15 },
        stable: { trend: 0.06, volatility: 0.10, crashRisk: 0.02 },
        recession: { trend: -0.20, volatility: 0.35, crashRisk: 0.30 },
        recovery: { trend: 0.20, volatility: 0.25, crashRisk: 0.10 }
    };

    const config = conditions[condition];
    const monthlyReturns = [];
    let currentValue = amount;
    
    for (let month = 0; month < 12; month++) {
        let monthlyReturn = config.trend / 12;
        
        // Add volatility
        monthlyReturn += (Math.random() - 0.5) * config.volatility / 12;
        
        // Random crash events
        if (Math.random() < config.crashRisk / 12) {
            monthlyReturn -= 0.10 + Math.random() * 0.20; // 10-30% crash
        }
        
        currentValue *= (1 + monthlyReturn);
        monthlyReturns.push({
            month: month + 1,
            value: currentValue,
            return: monthlyReturn
        });
    }

    const totalReturn = (currentValue - amount) / amount;
    
    return {
        condition: condition,
        initialAmount: amount,
        finalAmount: currentValue,
        totalReturn: totalReturn,
        monthlyData: monthlyReturns,
        maxDrawdown: calculateMaxDrawdown(monthlyReturns),
        volatility: config.volatility,
        crashEvents: monthlyReturns.filter(m => m.return < -0.10).length
    };
}

function calculateMaxDrawdown(monthlyReturns) {
    let maxDrawdown = 0;
    let peak = monthlyReturns[0]?.value || 0;
    
    for (const month of monthlyReturns) {
        if (month.value > peak) {
            peak = month.value;
        }
        const drawdown = (peak - month.value) / peak;
        maxDrawdown = Math.max(maxDrawdown, drawdown);
    }
    
    return maxDrawdown;
}

function calculateSharpeRatio(monthlyReturns) {
    const returns = monthlyReturns.map(m => m.return);
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const stdDev = Math.sqrt(returns.reduce((a, b) => a + Math.pow(b - avgReturn, 2), 0) / returns.length);
    return stdDev === 0 ? 0 : (avgReturn * 12) / (stdDev * Math.sqrt(12));
}

function createSimulationEmbed(simulation, tatsuDesign) {
    const profitLoss = simulation.finalAmount - simulation.initialAmount;
    const profitColor = profitLoss > 0 ? '#57F287' : '#ED4245'; // Use Discord colors directly
    const profitEmoji = profitLoss > 0 ? '📈' : '📉';
    
    const embed = new EmbedBuilder()
        .setTitle(`${profitEmoji} Investment Simulation: ${simulation.scenario}`)
        .setDescription(`**Simulation Results** - ${simulation.timeframe} months`)
        .setColor(profitColor)
        .addFields(
            {
                name: '💰 Initial Investment',
                value: `${simulation.initialAmount.toLocaleString()} Vexium`,
                inline: true
            },
            {
                name: '📊 Final Value',
                value: `${Math.round(simulation.finalAmount).toLocaleString()} Vexium`,
                inline: true
            },
            {
                name: '💸 Profit/Loss',
                value: `${profitLoss > 0 ? '+' : ''}${Math.round(profitLoss).toLocaleString()} Vexium`,
                inline: true
            },
            {
                name: '📈 Total Return',
                value: `${(simulation.totalReturn * 100).toFixed(2)}%`,
                inline: true
            },
            {
                name: '🎯 Annualized Return',
                value: `${(simulation.annualizedReturn * 100).toFixed(2)}%`,
                inline: true
            },
            {
                name: '⚠️ Risk Level',
                value: simulation.riskLevel,
                inline: true
            },
            {
                name: '📉 Max Drawdown',
                value: `${(simulation.maxDrawdown * 100).toFixed(2)}%`,
                inline: true
            },
            {
                name: '📊 Sharpe Ratio',
                value: simulation.sharpeRatio.toFixed(2),
                inline: true
            },
            {
                name: '⏱️ Timeframe',
                value: `${simulation.timeframe} months`,
                inline: true
            }
        )
        .setFooter({ text: '💡 This is a simulation based on historical patterns' })
        .setTimestamp();

    return embed;
}

function createCustomSimulationEmbed(simulation, tatsuDesign) {
    const profitLoss = simulation.finalAmount - simulation.initialAmount;
    const profitColor = profitLoss > 0 ? '#57F287' : '#ED4245'; // Use Discord colors directly
    const profitEmoji = profitLoss > 0 ? '📈' : '📉';
    
    const embed = new EmbedBuilder()
        .setTitle(`${profitEmoji} Custom Investment Simulation`)
        .setDescription(`**Strategy:** ${simulation.strategy.charAt(0).toUpperCase() + simulation.strategy.slice(1)}`)
        .setColor(profitColor)
        .addFields(
            {
                name: '💰 Investment Details',
                value: `• **Initial:** ${simulation.initialAmount.toLocaleString()} Vexium\n• **Final:** ${Math.round(simulation.finalAmount).toLocaleString()} Vexium\n• **P&L:** ${profitLoss > 0 ? '+' : ''}${Math.round(profitLoss).toLocaleString()} Vexium`,
                inline: true
            },
            {
                name: '📊 Performance Metrics',
                value: `• **Total Return:** ${(simulation.totalReturn * 100).toFixed(2)}%\n• **Annualized:** ${(simulation.annualizedReturn * 100).toFixed(2)}%\n• **Sharpe Ratio:** ${simulation.sharpeRatio.toFixed(2)}`,
                inline: true
            },
            {
                name: '⚠️ Risk Assessment',
                value: `• **Max Drawdown:** ${(simulation.maxDrawdown * 100).toFixed(2)}%\n• **Timeframe:** ${simulation.timeframe} months\n• **Volatility:** ${getVolatilityRating(simulation.strategy)}`,
                inline: true
            }
        )
        .setFooter({ text: '💡 Customize parameters to optimize your strategy' })
        .setTimestamp();

    return embed;
}

function createComparisonEmbed(comparisons, amount, tatsuDesign) {
    const embed = new EmbedBuilder()
        .setTitle('📊 Investment Strategy Comparison')
        .setDescription(`**Investment Amount:** ${amount.toLocaleString()} Vexium`)
        .setColor('#5865F2')
        .setTimestamp();

    let comparisonText = '';
    comparisons.forEach((sim, index) => {
        const profitLoss = sim.finalAmount - sim.initialAmount;
        const profitEmoji = profitLoss > 0 ? '📈' : '📉';
        const returnPercent = (sim.totalReturn * 100).toFixed(1);
        
        comparisonText += `${profitEmoji} **${sim.scenario}**\n`;
        comparisonText += `• Return: ${returnPercent}%\n`;
        comparisonText += `• Final: ${Math.round(sim.finalAmount).toLocaleString()}\n`;
        comparisonText += `• Risk: ${sim.riskLevel}\n\n`;
    });

    embed.addFields({
        name: '🏆 Strategy Performance',
        value: comparisonText,
        inline: false
    });

    // Find best performing strategy
    const bestStrategy = comparisons.reduce((best, current) => 
        current.totalReturn > best.totalReturn ? current : best
    );

    embed.addFields({
        name: '🥇 Best Performer',
        value: `**${bestStrategy.scenario}** with ${(bestStrategy.totalReturn * 100).toFixed(1)}% return`,
        inline: false
    });

    return embed;
}

function createMarketSimulationEmbed(simulation, tatsuDesign) {
    const profitLoss = simulation.finalAmount - simulation.initialAmount;
    const profitColor = profitLoss > 0 ? '#57F287' : '#ED4245';
    const profitEmoji = profitLoss > 0 ? '📈' : '📉';
    
    const marketEmojis = {
        bull: '🐂',
        bear: '🐻',
        volatile: '🌪️',
        stable: '🏔️',
        recession: '📉',
        recovery: '🔄'
    };

    const embed = new EmbedBuilder()
        .setTitle(`${marketEmojis[simulation.condition]} Market Simulation: ${simulation.condition.charAt(0).toUpperCase() + simulation.condition.slice(1)}`)
        .setDescription('**12-Month Market Condition Simulation**')
        .setColor(profitColor)
        .addFields(
            {
                name: '💰 Investment Results',
                value: `• **Initial:** ${simulation.initialAmount.toLocaleString()} Vexium\n• **Final:** ${Math.round(simulation.finalAmount).toLocaleString()} Vexium\n• **Return:** ${(simulation.totalReturn * 100).toFixed(2)}%`,
                inline: true
            },
            {
                name: '📊 Market Metrics',
                value: `• **Volatility:** ${(simulation.volatility * 100).toFixed(1)}%\n• **Max Drawdown:** ${(simulation.maxDrawdown * 100).toFixed(2)}%\n• **Crash Events:** ${simulation.crashEvents}`,
                inline: true
            },
            {
                name: '🎯 Strategy Tips',
                value: getMarketStrategyTips(simulation.condition),
                inline: false
            }
        )
        .setFooter({ text: '💡 Historical market patterns used for simulation' })
        .setTimestamp();

    return embed;
}

function getVolatilityRating(strategy) {
    const ratings = {
        growth: 'High',
        value: 'Medium',
        dividend: 'Low',
        crypto: 'Very High',
        realestate: 'Medium',
        bonds: 'Very Low'
    };
    return ratings[strategy] || 'Unknown';
}

function getMarketStrategyTips(condition) {
    const tips = {
        bull: '• Ride the trend with growth stocks\n• Consider taking profits gradually\n• Watch for overvaluation signals',
        bear: '• Focus on defensive stocks\n• Dollar-cost averaging works well\n• Look for quality at discounted prices',
        volatile: '• Use stop-loss orders\n• Consider shorter timeframes\n• Diversify across asset classes',
        stable: '• Perfect for long-term strategies\n• Compound interest works best\n• Consider dividend stocks',
        recession: '• Cash is king during downturns\n• Look for recession-proof sectors\n• Prepare for opportunities',
        recovery: '• Early recovery offers best returns\n• Focus on cyclical stocks\n• Monitor economic indicators'
    };
    return tips[condition] || 'No specific tips available';
}