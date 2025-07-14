const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('investsim')
        .setDescription('🎯 Advanced Investment Portfolio Simulator - Risk Analysis & Strategy Optimization')
        .addSubcommand(subcommand =>
            subcommand
                .setName('portfolio')
                .setDescription('Simulate complete investment portfolio with risk metrics')
                .addStringOption(option =>
                    option
                        .setName('risk_level')
                        .setDescription('Your risk tolerance level')
                        .setRequired(true)
                        .addChoices(
                            { name: '🛡️ Conservative (Low Risk)', value: 'conservative' },
                            { name: '⚖️ Balanced (Moderate Risk)', value: 'balanced' },
                            { name: '🚀 Aggressive (High Risk)', value: 'aggressive' },
                            { name: '💎 Speculative (Very High Risk)', value: 'speculative' }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('amount')
                        .setDescription('Investment amount in Vexium')
                        .setRequired(true)
                        .setMinValue(1000)
                        .setMaxValue(1000000)
                )
                .addStringOption(option =>
                    option
                        .setName('timeframe')
                        .setDescription('Investment time horizon')
                        .setRequired(true)
                        .addChoices(
                            { name: '📈 Short-term (3-12 months)', value: 'short' },
                            { name: '📊 Medium-term (1-3 years)', value: 'medium' },
                            { name: '🏦 Long-term (3-10 years)', value: 'long' },
                            { name: '🌟 Retirement (10+ years)', value: 'retirement' }
                        )
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('strategy')
                .setDescription('Compare advanced investment strategies with performance metrics')
                .addIntegerOption(option =>
                    option
                        .setName('capital')
                        .setDescription('Starting capital in Vexium')
                        .setRequired(true)
                        .setMinValue(5000)
                        .setMaxValue(1000000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('market')
                .setDescription('Test portfolio performance under different market scenarios')
                .addStringOption(option =>
                    option
                        .setName('scenario')
                        .setDescription('Market scenario to simulate')
                        .setRequired(true)
                        .addChoices(
                            { name: '🐂 Bull Market - Strong Growth', value: 'bull' },
                            { name: '🐻 Bear Market - Decline Phase', value: 'bear' },
                            { name: '📉 Market Crash - Severe Downturn', value: 'crash' },
                            { name: '🔄 Volatile Market - High Fluctuation', value: 'volatile' },
                            { name: '💹 Recovery Phase - Post-Crash Rebound', value: 'recovery' },
                            { name: '🌊 Sideways Market - Stagnant Growth', value: 'sideways' }
                        )
                )
                .addIntegerOption(option =>
                    option
                        .setName('amount')
                        .setDescription('Investment amount in Vexium')
                        .setRequired(false)
                        .setMinValue(1000)
                        .setMaxValue(500000)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('optimize')
                .setDescription('AI-powered portfolio optimization with rebalancing suggestions')
                .addIntegerOption(option =>
                    option
                        .setName('current_value')
                        .setDescription('Current portfolio value in Vexium')
                        .setRequired(true)
                        .setMinValue(1000)
                        .setMaxValue(2000000)
                )
                .addStringOption(option =>
                    option
                        .setName('goal')
                        .setDescription('Your investment goal')
                        .setRequired(true)
                        .addChoices(
                            { name: '💰 Wealth Accumulation', value: 'wealth' },
                            { name: '💵 Passive Income Generation', value: 'income' },
                            { name: '🏠 Home Purchase Fund', value: 'home' },
                            { name: '🎓 Education Fund', value: 'education' },
                            { name: '🌴 Retirement Planning', value: 'retirement' },
                            { name: '🚗 Major Purchase', value: 'purchase' }
                        )
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const designSystem = new UnifiedDesignSystem();
        
        try {
            // Only defer if not already deferred
            if (!interaction.deferred && !interaction.replied) {
                await interaction.deferReply();
            }
            
            // Get user data
            const storage = interaction.client.storage || require('../server/storage').storage;
            const user = await storage.getUserByDiscordId(interaction.user.id);
            
            if (!user) {
                return await interaction.editReply({
                    content: '❌ Please create an account first using `/start`.',
                    ephemeral: true
                });
            }

            switch (subcommand) {
                case 'portfolio':
                    await this.handlePortfolioSimulation(interaction, user, designSystem);
                    break;
                case 'strategy':
                    await this.handleStrategyComparison(interaction, user, designSystem);
                    break;
                case 'market':
                    await this.handleMarketScenario(interaction, user, designSystem);
                    break;
                case 'optimize':
                    await this.handlePortfolioOptimization(interaction, user, designSystem);
                    break;
            }
        } catch (error) {
            console.error('Error in investment simulator:', error);
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({
                    content: '❌ An error occurred while running the simulation. Please try again.',
                    ephemeral: true
                });
            } else {
                await interaction.editReply({
                    content: '❌ An error occurred while running the simulation. Please try again.',
                    ephemeral: true
                });
            }
        }
    },

    async handlePortfolioSimulation(interaction, user, designSystem) {
        const riskLevel = interaction.options.getString('risk_level');
        const amount = interaction.options.getInteger('amount');
        const timeframe = interaction.options.getString('timeframe');
        
        // Generate advanced portfolio simulation
        const simulation = this.generatePortfolioSimulation(riskLevel, amount, timeframe);
        
        const embed = new EmbedBuilder()
            .setTitle('🎯 ADVANCED PORTFOLIO SIMULATION')
            .setDescription('**Professional Investment Analysis & Risk Assessment**')
            .setColor(designSystem.colors.primary)
            .addFields(
                {
                    name: '📊 Portfolio Configuration',
                    value: `**Risk Level:** ${this.getRiskLevelDisplay(riskLevel)}\n` +
                           `**Investment:** ${amount.toLocaleString()} Vexium\n` +
                           `**Time Horizon:** ${this.getTimeframeDisplay(timeframe)}\n` +
                           `**Strategy:** ${simulation.strategy}`,
                    inline: false
                },
                {
                    name: '📈 Performance Projections',
                    value: `**Expected Return:** ${simulation.expectedReturn}%\n` +
                           `**Best Case:** +${simulation.bestCase}%\n` +
                           `**Worst Case:** ${simulation.worstCase}%\n` +
                           `**Volatility:** ${simulation.volatility}%`,
                    inline: true
                },
                {
                    name: '🎯 Risk Analysis',
                    value: `**Sharpe Ratio:** ${simulation.sharpeRatio}\n` +
                           `**Max Drawdown:** ${simulation.maxDrawdown}%\n` +
                           `**Risk Rating:** ${simulation.riskRating}\n` +
                           `**Confidence:** ${simulation.confidence}%`,
                    inline: true
                },
                {
                    name: '💼 Asset Allocation',
                    value: simulation.allocation.map(asset => 
                        `**${asset.name}:** ${asset.percentage}%`
                    ).join('\n'),
                    inline: false
                },
                {
                    name: '📋 Key Insights',
                    value: simulation.insights.map(insight => `• ${insight}`).join('\n'),
                    inline: false
                },
                {
                    name: '🔮 Projected Outcomes',
                    value: `**6 Months:** ${simulation.projections.sixMonths.toLocaleString()} Vexium\n` +
                           `**1 Year:** ${simulation.projections.oneYear.toLocaleString()} Vexium\n` +
                           `**3 Years:** ${simulation.projections.threeYears.toLocaleString()} Vexium\n` +
                           `**5 Years:** ${simulation.projections.fiveYears.toLocaleString()} Vexium`,
                    inline: false
                }
            )
            .setFooter({ text: 'Vexium Investment Simulator • Professional Portfolio Analysis' })
            .setTimestamp();

        const buttons = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('sim_rebalance')
                    .setLabel('🔄 Rebalance Portfolio')
                    .setStyle(ButtonStyle.Primary),
                new ButtonBuilder()
                    .setCustomId('sim_risk_adjust')
                    .setLabel('⚖️ Adjust Risk')
                    .setStyle(ButtonStyle.Secondary),
                new ButtonBuilder()
                    .setCustomId('sim_compare')
                    .setLabel('📊 Compare Strategies')
                    .setStyle(ButtonStyle.Success)
            );

        await interaction.editReply({
            embeds: [embed],
            components: [buttons]
        });
    },

    async handleStrategyComparison(interaction, user, designSystem) {
        const capital = interaction.options.getInteger('capital');
        
        // Generate strategy comparison
        const strategies = this.generateStrategyComparison(capital);
        
        const embed = new EmbedBuilder()
            .setTitle('📊 INVESTMENT STRATEGY COMPARISON')
            .setDescription('**Professional Analysis of Top Investment Strategies**')
            .setColor(designSystem.colors.success)
            .addFields(
                {
                    name: '💰 Capital Allocation',
                    value: `**Starting Capital:** ${capital.toLocaleString()} Vexium\n` +
                           `**Analysis Period:** 12 months\n` +
                           `**Strategies Analyzed:** ${strategies.length}`,
                    inline: false
                }
            );

        // Add each strategy comparison
        strategies.forEach(strategy => {
            embed.addFields({
                name: `${strategy.emoji} ${strategy.name}`,
                value: `**Return:** ${strategy.return}%\n` +
                       `**Risk:** ${strategy.risk}\n` +
                       `**Final Value:** ${strategy.finalValue.toLocaleString()} Vexium\n` +
                       `**Rating:** ${strategy.rating}/5 ⭐`,
                inline: true
            });
        });

        // Add winner and recommendations
        const winner = strategies.reduce((best, current) => 
            current.score > best.score ? current : best
        );

        embed.addFields(
            {
                name: '🏆 Recommended Strategy',
                value: `**Winner:** ${winner.name}\n` +
                       `**Expected Profit:** ${(winner.finalValue - capital).toLocaleString()} Vexium\n` +
                       `**Why:** ${winner.reason}`,
                inline: false
            },
            {
                name: '📈 Performance Metrics',
                value: `**Best ROI:** ${Math.max(...strategies.map(s => s.return))}%\n` +
                       `**Lowest Risk:** ${strategies.find(s => s.risk === 'Low').name}\n` +
                       `**Highest Yield:** ${strategies.find(s => s.finalValue === Math.max(...strategies.map(s => s.finalValue))).name}`,
                inline: false
            }
        );

        await interaction.editReply({
            embeds: [embed]
        });
    },

    async handleMarketScenario(interaction, user, designSystem) {
        const scenario = interaction.options.getString('scenario');
        const amount = interaction.options.getInteger('amount') || 10000;
        
        // Generate market scenario simulation
        const simulation = this.generateMarketScenario(scenario, amount);
        
        const embed = new EmbedBuilder()
            .setTitle('🌍 MARKET SCENARIO SIMULATION')
            .setDescription(`**Testing Portfolio Performance Under ${simulation.scenarioName}**`)
            .setColor(simulation.color)
            .addFields(
                {
                    name: '📊 Scenario Details',
                    value: `**Market Condition:** ${simulation.scenarioName}\n` +
                           `**Duration:** ${simulation.duration}\n` +
                           `**Market Impact:** ${simulation.impact}\n` +
                           `**Volatility Level:** ${simulation.volatilityLevel}`,
                    inline: false
                },
                {
                    name: '💼 Portfolio Impact',
                    value: `**Starting Value:** ${amount.toLocaleString()} Vexium\n` +
                           `**Ending Value:** ${simulation.endingValue.toLocaleString()} Vexium\n` +
                           `**Total Return:** ${simulation.totalReturn}%\n` +
                           `**P&L:** ${simulation.profitLoss.toLocaleString()} Vexium`,
                    inline: true
                },
                {
                    name: '📈 Performance Metrics',
                    value: `**Maximum Gain:** +${simulation.maxGain}%\n` +
                           `**Maximum Loss:** ${simulation.maxLoss}%\n` +
                           `**Recovery Time:** ${simulation.recoveryTime}\n` +
                           `**Stress Rating:** ${simulation.stressRating}/10`,
                    inline: true
                },
                {
                    name: '🎯 Strategic Insights',
                    value: simulation.insights.map(insight => `• ${insight}`).join('\n'),
                    inline: false
                },
                {
                    name: '📋 Survival Strategies',
                    value: simulation.strategies.map(strategy => `✅ ${strategy}`).join('\n'),
                    inline: false
                }
            )
            .setFooter({ text: 'Vexium Market Simulator • Professional Scenario Analysis' })
            .setTimestamp();

        await interaction.editReply({
            embeds: [embed]
        });
    },

    async handlePortfolioOptimization(interaction, user, designSystem) {
        const currentValue = interaction.options.getInteger('current_value');
        const goal = interaction.options.getString('goal');
        
        // Generate AI optimization suggestions
        const optimization = this.generatePortfolioOptimization(currentValue, goal);
        
        const embed = new EmbedBuilder()
            .setTitle('🤖 AI PORTFOLIO OPTIMIZATION')
            .setDescription('**Advanced AI-Powered Investment Analysis & Rebalancing**')
            .setColor(designSystem.colors.warning)
            .addFields(
                {
                    name: '🎯 Optimization Goals',
                    value: `**Current Value:** ${currentValue.toLocaleString()} Vexium\n` +
                           `**Investment Goal:** ${this.getGoalDisplay(goal)}\n` +
                           `**Target Timeline:** ${optimization.timeline}\n` +
                           `**Risk Tolerance:** ${optimization.riskTolerance}`,
                    inline: false
                },
                {
                    name: '🔄 Rebalancing Recommendations',
                    value: optimization.rebalancing.map(rec => 
                        `**${rec.action}:** ${rec.asset} (${rec.percentage}%)`
                    ).join('\n'),
                    inline: false
                },
                {
                    name: '📊 Optimized Allocation',
                    value: optimization.newAllocation.map(asset => 
                        `**${asset.name}:** ${asset.current}% → ${asset.recommended}%`
                    ).join('\n'),
                    inline: false
                },
                {
                    name: '🎲 Expected Improvements',
                    value: `**Return Increase:** +${optimization.returnIncrease}%\n` +
                           `**Risk Reduction:** -${optimization.riskReduction}%\n` +
                           `**Efficiency Gain:** +${optimization.efficiencyGain}%\n` +
                           `**Goal Achievement:** ${optimization.goalAchievement}%`,
                    inline: true
                },
                {
                    name: '💡 AI Insights',
                    value: optimization.aiInsights.map(insight => `🤖 ${insight}`).join('\n'),
                    inline: false
                },
                {
                    name: '📈 Projected Impact',
                    value: `**1 Year:** ${optimization.projectedValue.oneYear.toLocaleString()} Vexium\n` +
                           `**3 Years:** ${optimization.projectedValue.threeYears.toLocaleString()} Vexium\n` +
                           `**5 Years:** ${optimization.projectedValue.fiveYears.toLocaleString()} Vexium\n` +
                           `**Goal Target:** ${optimization.projectedValue.goalTarget.toLocaleString()} Vexium`,
                    inline: false
                }
            )
            .setFooter({ text: 'Vexium AI Optimizer • Professional Portfolio Management' })
            .setTimestamp();

        await interaction.editReply({
            embeds: [embed]
        });
    },

    generatePortfolioSimulation(riskLevel, amount, timeframe) {
        const riskProfiles = {
            conservative: {
                expectedReturn: 6.5,
                volatility: 8,
                sharpeRatio: 0.8,
                maxDrawdown: 5,
                strategy: 'Bonds & Dividend Stocks',
                allocation: [
                    { name: 'Government Bonds', percentage: 40 },
                    { name: 'Corporate Bonds', percentage: 25 },
                    { name: 'Dividend Stocks', percentage: 25 },
                    { name: 'Cash/Money Market', percentage: 10 }
                ]
            },
            balanced: {
                expectedReturn: 8.5,
                volatility: 12,
                sharpeRatio: 0.7,
                maxDrawdown: 12,
                strategy: 'Diversified Growth',
                allocation: [
                    { name: 'Large Cap Stocks', percentage: 35 },
                    { name: 'International Stocks', percentage: 20 },
                    { name: 'Bonds', percentage: 25 },
                    { name: 'Real Estate', percentage: 15 },
                    { name: 'Cash', percentage: 5 }
                ]
            },
            aggressive: {
                expectedReturn: 12.5,
                volatility: 18,
                sharpeRatio: 0.65,
                maxDrawdown: 22,
                strategy: 'Growth & Emerging Markets',
                allocation: [
                    { name: 'Growth Stocks', percentage: 40 },
                    { name: 'Emerging Markets', percentage: 25 },
                    { name: 'Small Cap Stocks', percentage: 20 },
                    { name: 'Crypto/Alternatives', percentage: 15 }
                ]
            },
            speculative: {
                expectedReturn: 18.5,
                volatility: 28,
                sharpeRatio: 0.55,
                maxDrawdown: 35,
                strategy: 'High-Risk Growth',
                allocation: [
                    { name: 'Cryptocurrency', percentage: 35 },
                    { name: 'Tech Stocks', percentage: 30 },
                    { name: 'Biotech/Pharma', percentage: 20 },
                    { name: 'Venture Capital', percentage: 15 }
                ]
            }
        };

        const profile = riskProfiles[riskLevel];
        const multiplier = this.getTimeframeMultiplier(timeframe);
        
        return {
            ...profile,
            bestCase: Math.round(profile.expectedReturn * 1.8),
            worstCase: Math.round(profile.expectedReturn * -0.6),
            riskRating: this.getRiskRating(riskLevel),
            confidence: 85 - (profile.volatility * 2),
            insights: this.generateInsights(riskLevel, timeframe),
            projections: {
                sixMonths: Math.round(amount * (1 + profile.expectedReturn * 0.5 / 100)),
                oneYear: Math.round(amount * (1 + profile.expectedReturn / 100)),
                threeYears: Math.round(amount * Math.pow(1 + profile.expectedReturn / 100, 3)),
                fiveYears: Math.round(amount * Math.pow(1 + profile.expectedReturn / 100, 5))
            }
        };
    },

    generateStrategyComparison(capital) {
        const strategies = [
            {
                name: 'Value Investing',
                emoji: '💎',
                return: 9.2,
                risk: 'Low',
                finalValue: Math.round(capital * 1.092),
                rating: 4,
                score: 85,
                reason: 'Consistent returns with lower volatility'
            },
            {
                name: 'Growth Investing',
                emoji: '🚀',
                return: 14.5,
                risk: 'Medium',
                finalValue: Math.round(capital * 1.145),
                rating: 4,
                score: 88,
                reason: 'Strong growth potential with moderate risk'
            },
            {
                name: 'Index Fund',
                emoji: '📊',
                return: 7.8,
                risk: 'Low',
                finalValue: Math.round(capital * 1.078),
                rating: 5,
                score: 82,
                reason: 'Most diversified and lowest cost option'
            },
            {
                name: 'Dividend Focus',
                emoji: '💰',
                return: 6.5,
                risk: 'Low',
                finalValue: Math.round(capital * 1.065),
                rating: 4,
                score: 78,
                reason: 'Steady income with capital preservation'
            },
            {
                name: 'Tech Focused',
                emoji: '💻',
                return: 18.2,
                risk: 'High',
                finalValue: Math.round(capital * 1.182),
                rating: 3,
                score: 75,
                reason: 'High growth but significant volatility'
            },
            {
                name: 'Real Estate',
                emoji: '🏠',
                return: 11.3,
                risk: 'Medium',
                finalValue: Math.round(capital * 1.113),
                rating: 4,
                score: 80,
                reason: 'Inflation hedge with steady appreciation'
            }
        ];

        return strategies.sort((a, b) => b.score - a.score);
    },

    generateMarketScenario(scenario, amount) {
        const scenarios = {
            bull: {
                scenarioName: 'Bull Market Recovery',
                duration: '12-18 months',
                impact: 'Strong Positive',
                volatilityLevel: 'Moderate',
                color: '#57f287',
                totalReturn: 28.5,
                endingValue: Math.round(amount * 1.285),
                maxGain: 35,
                maxLoss: -8,
                recoveryTime: 'N/A',
                stressRating: 3,
                insights: [
                    'Strong economic fundamentals driving growth',
                    'Low interest rates supporting asset prices',
                    'Corporate earnings exceeding expectations'
                ],
                strategies: [
                    'Increase equity allocation during pullbacks',
                    'Focus on growth stocks and cyclical sectors',
                    'Take profits gradually at market peaks'
                ]
            },
            bear: {
                scenarioName: 'Bear Market Decline',
                duration: '18-24 months',
                impact: 'Negative',
                volatilityLevel: 'High',
                color: '#ed4245',
                totalReturn: -22.3,
                endingValue: Math.round(amount * 0.777),
                maxGain: 8,
                maxLoss: -35,
                recoveryTime: '24-36 months',
                stressRating: 8,
                insights: [
                    'Economic recession reducing corporate profits',
                    'High inflation and interest rate concerns',
                    'Investor sentiment turning pessimistic'
                ],
                strategies: [
                    'Maintain diversified defensive positions',
                    'Dollar-cost average during the decline',
                    'Focus on quality companies with strong balance sheets'
                ]
            },
            crash: {
                scenarioName: 'Market Crash Event',
                duration: '6-12 months',
                impact: 'Severe Negative',
                volatilityLevel: 'Extreme',
                color: '#992d22',
                totalReturn: -45.2,
                endingValue: Math.round(amount * 0.548),
                maxGain: 15,
                maxLoss: -55,
                recoveryTime: '36-48 months',
                stressRating: 10,
                insights: [
                    'Systemic financial crisis causing panic selling',
                    'Liquidity constraints affecting all asset classes',
                    'Economic uncertainty at extreme levels'
                ],
                strategies: [
                    'Preserve capital and maintain liquidity',
                    'Gradually accumulate quality assets at deep discounts',
                    'Avoid leverage and high-risk investments'
                ]
            },
            volatile: {
                scenarioName: 'Volatile Sideways Market',
                duration: '24-36 months',
                impact: 'Neutral with Swings',
                volatilityLevel: 'Very High',
                color: '#fee75c',
                totalReturn: 2.8,
                endingValue: Math.round(amount * 1.028),
                maxGain: 25,
                maxLoss: -20,
                recoveryTime: 'Ongoing',
                stressRating: 7,
                insights: [
                    'Uncertainty causing frequent market direction changes',
                    'No clear economic trends emerging',
                    'High trading volumes with limited net progress'
                ],
                strategies: [
                    'Use volatility for tactical rebalancing',
                    'Focus on dividend-paying stocks',
                    'Maintain flexibility with shorter time horizons'
                ]
            },
            recovery: {
                scenarioName: 'Post-Crisis Recovery',
                duration: '12-18 months',
                impact: 'Strong Positive',
                volatilityLevel: 'Moderate',
                color: '#00d4aa',
                totalReturn: 42.7,
                endingValue: Math.round(amount * 1.427),
                maxGain: 50,
                maxLoss: -12,
                recoveryTime: 'N/A',
                stressRating: 4,
                insights: [
                    'Economic recovery gaining momentum',
                    'Pent-up demand driving corporate growth',
                    'Stimulus measures supporting market recovery'
                ],
                strategies: [
                    'Increase risk exposure during early recovery',
                    'Focus on cyclical and small-cap stocks',
                    'Gradually reduce defensive positions'
                ]
            },
            sideways: {
                scenarioName: 'Stagnant Sideways Market',
                duration: '36-48 months',
                impact: 'Minimal',
                volatilityLevel: 'Low',
                color: '#747f8d',
                totalReturn: 1.2,
                endingValue: Math.round(amount * 1.012),
                maxGain: 8,
                maxLoss: -6,
                recoveryTime: 'N/A',
                stressRating: 5,
                insights: [
                    'Economic growth stagnating with limited catalysts',
                    'Low inflation keeping interest rates stable',
                    'Lack of major market-moving events'
                ],
                strategies: [
                    'Focus on dividend income and bond yields',
                    'Seek international diversification',
                    'Consider alternative investments'
                ]
            }
        };

        const sim = scenarios[scenario];
        return {
            ...sim,
            profitLoss: sim.endingValue - amount
        };
    },

    generatePortfolioOptimization(currentValue, goal) {
        const goalProfiles = {
            wealth: {
                timeline: '5-10 years',
                riskTolerance: 'Moderate-High',
                returnIncrease: 2.3,
                riskReduction: 1.8,
                efficiencyGain: 3.1,
                goalAchievement: 92
            },
            income: {
                timeline: '3-5 years',
                riskTolerance: 'Low-Moderate',
                returnIncrease: 1.8,
                riskReduction: 2.5,
                efficiencyGain: 2.7,
                goalAchievement: 88
            },
            home: {
                timeline: '2-3 years',
                riskTolerance: 'Low',
                returnIncrease: 1.2,
                riskReduction: 3.2,
                efficiencyGain: 2.1,
                goalAchievement: 85
            },
            education: {
                timeline: '1-2 years',
                riskTolerance: 'Very Low',
                returnIncrease: 0.8,
                riskReduction: 4.1,
                efficiencyGain: 1.5,
                goalAchievement: 90
            },
            retirement: {
                timeline: '10+ years',
                riskTolerance: 'Moderate',
                returnIncrease: 2.8,
                riskReduction: 1.5,
                efficiencyGain: 3.8,
                goalAchievement: 95
            },
            purchase: {
                timeline: '6-12 months',
                riskTolerance: 'Very Low',
                returnIncrease: 0.5,
                riskReduction: 4.5,
                efficiencyGain: 1.2,
                goalAchievement: 88
            }
        };

        const profile = goalProfiles[goal];
        
        return {
            ...profile,
            rebalancing: [
                { action: 'Increase', asset: 'Large Cap Stocks', percentage: 35 },
                { action: 'Reduce', asset: 'Small Cap Stocks', percentage: 15 },
                { action: 'Add', asset: 'International Bonds', percentage: 20 },
                { action: 'Maintain', asset: 'Real Estate', percentage: 15 }
            ],
            newAllocation: [
                { name: 'Large Cap Stocks', current: 30, recommended: 35 },
                { name: 'International Stocks', current: 25, recommended: 20 },
                { name: 'Bonds', current: 20, recommended: 25 },
                { name: 'Real Estate', current: 15, recommended: 15 },
                { name: 'Cash/Alternatives', current: 10, recommended: 5 }
            ],
            aiInsights: [
                'Current allocation is overweight in volatile assets',
                'Rebalancing will improve risk-adjusted returns',
                'Timeline matches recommended asset allocation',
                'Tax-loss harvesting opportunities identified'
            ],
            projectedValue: {
                oneYear: Math.round(currentValue * 1.08),
                threeYears: Math.round(currentValue * Math.pow(1.085, 3)),
                fiveYears: Math.round(currentValue * Math.pow(1.09, 5)),
                goalTarget: Math.round(currentValue * 1.5)
            }
        };
    },

    getRiskLevelDisplay(level) {
        const displays = {
            conservative: '🛡️ Conservative (3-8% returns)',
            balanced: '⚖️ Balanced (6-12% returns)',
            aggressive: '🚀 Aggressive (10-18% returns)',
            speculative: '💎 Speculative (15-25% returns)'
        };
        return displays[level];
    },

    getTimeframeDisplay(timeframe) {
        const displays = {
            short: '📈 Short-term (3-12 months)',
            medium: '📊 Medium-term (1-3 years)',
            long: '🏦 Long-term (3-10 years)',
            retirement: '🌟 Retirement (10+ years)'
        };
        return displays[timeframe];
    },

    getGoalDisplay(goal) {
        const displays = {
            wealth: '💰 Wealth Accumulation',
            income: '💵 Passive Income Generation',
            home: '🏠 Home Purchase Fund',
            education: '🎓 Education Fund',
            retirement: '🌴 Retirement Planning',
            purchase: '🚗 Major Purchase'
        };
        return displays[goal];
    },

    getRiskRating(level) {
        const ratings = {
            conservative: 'Low Risk',
            balanced: 'Moderate Risk',
            aggressive: 'High Risk',
            speculative: 'Very High Risk'
        };
        return ratings[level];
    },

    getTimeframeMultiplier(timeframe) {
        const multipliers = {
            short: 1.0,
            medium: 1.2,
            long: 1.5,
            retirement: 1.8
        };
        return multipliers[timeframe];
    },

    generateInsights(riskLevel, timeframe) {
        const insights = [
            'Diversification across asset classes reduces overall portfolio risk',
            'Regular rebalancing maintains target allocation percentages',
            'Dollar-cost averaging can reduce timing risk over long periods',
            'Tax-advantaged accounts should be utilized for optimal growth',
            'Emergency fund should be maintained separately from investments'
        ];

        if (riskLevel === 'conservative') {
            insights.push('Focus on capital preservation with steady income generation');
        } else if (riskLevel === 'aggressive') {
            insights.push('Higher volatility expected but greater long-term growth potential');
        }

        if (timeframe === 'short') {
            insights.push('Short timeframe limits ability to recover from market downturns');
        } else if (timeframe === 'retirement') {
            insights.push('Long timeframe allows for more aggressive growth strategies');
        }

        return insights.slice(0, 4);
    }
};