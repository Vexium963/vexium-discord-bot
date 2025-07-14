const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require("../utils/safeInteraction");

module.exports = {
    data: new SlashCommandBuilder()
        .setName('portfolio')
        .setDescription('Manage your advanced investment portfolios')
        .addSubcommand(subcommand =>
            subcommand
                .setName('create')
                .setDescription('Create a new investment portfolio')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Portfolio name')
                        .setRequired(true)
                        .setMaxLength(32))
                .addStringOption(option =>
                    option.setName('strategy')
                        .setDescription('Investment strategy')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Conservative (Low Risk)', value: 'conservative' },
                            { name: 'Balanced (Medium Risk)', value: 'balanced' },
                            { name: 'Aggressive (High Risk)', value: 'aggressive' },
                            { name: 'Growth (High Growth)', value: 'growth' },
                            { name: 'Income (Dividend Focus)', value: 'income' }
                        )))
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View your portfolios')
                .addStringOption(option =>
                    option.setName('portfolio')
                        .setDescription('Specific portfolio to view')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('invest')
                .setDescription('Add investment to portfolio')
                .addStringOption(option =>
                    option.setName('portfolio')
                        .setDescription('Portfolio name')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('asset')
                        .setDescription('Asset type')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Stocks', value: 'stocks' },
                            { name: 'Bonds', value: 'bonds' },
                            { name: 'Crypto', value: 'crypto' },
                            { name: 'Commodities', value: 'commodities' },
                            { name: 'Real Estate', value: 'real_estate' }
                        ))
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Amount to invest (in Vexium)')
                        .setRequired(true)
                        .setMinValue(100)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('rebalance')
                .setDescription('Rebalance portfolio allocation')
                .addStringOption(option =>
                    option.setName('portfolio')
                        .setDescription('Portfolio name')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('performance')
                .setDescription('View portfolio performance analytics')
                .addStringOption(option =>
                    option.setName('portfolio')
                        .setDescription('Portfolio name')
                        .setRequired(false))
                .addStringOption(option =>
                    option.setName('period')
                        .setDescription('Time period')
                        .setRequired(false)
                        .addChoices(
                            { name: '7 Days', value: '7d' },
                            { name: '30 Days', value: '30d' },
                            { name: '90 Days', value: '90d' },
                            { name: '1 Year', value: '1y' },
                            { name: 'All Time', value: 'all' }
                        ))),

    async execute(interaction) {
        try {
            const subcommand = interaction.options.getSubcommand();
            
            // Get user from database
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                user = await storage.createUser({
                    discordId: interaction.user.id,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }

            // Check if user has a linked wallet
            const wallet = await storage.getWallet(user.id);
            if (!wallet || !wallet.isLinked || !wallet.phantomAddress) {
                const noWalletEmbed = new EmbedBuilder()
                    .setTitle('🔗 Wallet Required')
                    .setDescription('Link your Phantom wallet to access portfolio management!')
                    .addFields(
                        { name: '📈 Portfolio Benefits', value: 'Diversified investments with risk management', inline: true },
                        { name: '🎯 Strategies', value: 'Conservative, Balanced, Aggressive, Growth, Income', inline: true },
                        { name: '💡 How to link', value: 'Type `,linkwallet` to get started', inline: false }
                    )
                    .setColor('#ff6b6b')
                    .setTimestamp();
                
                return await SafeInteractionHandler.safeReply(interaction, {
                    embeds: [noWalletEmbed],
                    ephemeral: true
                });
            }

            switch (subcommand) {
                case 'create':
                    await this.handleCreatePortfolio(interaction, user);
                    break;
                case 'view':
                    await this.handleViewPortfolio(interaction, user);
                    break;
                case 'invest':
                    await this.handleInvestInPortfolio(interaction, user);
                    break;
                case 'rebalance':
                    await this.handleRebalancePortfolio(interaction, user);
                    break;
                case 'performance':
                    await this.handlePerformanceAnalysis(interaction, user);
                    break;
                default:
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Unknown subcommand.',
                        ephemeral: true
                    });
            }

        } catch (error) {
            console.error('Error in portfolio command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your portfolio request.',
                ephemeral: true
            });
        }
    },

    async handleCreatePortfolio(interaction, user) {
        const name = interaction.options.getString('name');
        const strategy = interaction.options.getString('strategy');
        
        // Check if portfolio name already exists
        const existingPortfolios = await storage.getUserPortfolios(user.id);
        if (existingPortfolios && existingPortfolios.some(p => p.name && p.name.toLowerCase() === name.toLowerCase())) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ A portfolio with this name already exists.',
                ephemeral: true
            });
        }

        // Check portfolio limit (max 5 portfolios)
        if (existingPortfolios && existingPortfolios.length >= 5) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Maximum portfolio limit reached (5 portfolios). Delete one to create a new one.',
                ephemeral: true
            });
        }

        // Define strategy configurations
        const strategyConfigs = {
            conservative: {
                name: 'Conservative',
                description: 'Low risk, steady returns',
                expectedReturn: 0.05, // 5% annually
                riskLevel: 1,
                allocation: { stocks: 20, bonds: 60, crypto: 5, commodities: 10, real_estate: 5 }
            },
            balanced: {
                name: 'Balanced',
                description: 'Medium risk, balanced growth',
                expectedReturn: 0.08, // 8% annually
                riskLevel: 2,
                allocation: { stocks: 40, bonds: 30, crypto: 10, commodities: 10, real_estate: 10 }
            },
            aggressive: {
                name: 'Aggressive',
                description: 'High risk, high potential returns',
                expectedReturn: 0.12, // 12% annually
                riskLevel: 3,
                allocation: { stocks: 60, bonds: 10, crypto: 20, commodities: 5, real_estate: 5 }
            },
            growth: {
                name: 'Growth',
                description: 'High growth potential',
                expectedReturn: 0.15, // 15% annually
                riskLevel: 4,
                allocation: { stocks: 70, bonds: 5, crypto: 15, commodities: 5, real_estate: 5 }
            },
            income: {
                name: 'Income',
                description: 'Dividend and income focused',
                expectedReturn: 0.06, // 6% annually
                riskLevel: 2,
                allocation: { stocks: 30, bonds: 50, crypto: 0, commodities: 10, real_estate: 10 }
            }
        };

        const config = strategyConfigs[strategy];
        
        // Create portfolio
        const portfolio = await storage.createPortfolio({
            userId: user.id,
            name: name,
            strategy: strategy,
            strategyName: config.name,
            description: config.description,
            expectedReturn: config.expectedReturn,
            riskLevel: config.riskLevel,
            targetAllocation: JSON.stringify(config.allocation),
            currentAllocation: JSON.stringify({ stocks: 0, bonds: 0, crypto: 0, commodities: 0, real_estate: 0 }),
            totalValue: '0',
            totalInvested: '0',
            performance: JSON.stringify([]),
            lastRebalance: new Date(),
            createdAt: new Date()
        });

        const embed = new EmbedBuilder()
            .setTitle('📈 Portfolio Created Successfully!')
            .setDescription(`Your **${name}** portfolio has been created with a ${config.name} strategy.`)
            .addFields(
                { name: '🎯 Strategy', value: config.name, inline: true },
                { name: '📊 Risk Level', value: `${config.riskLevel}/5`, inline: true },
                { name: '💰 Expected Return', value: `${(config.expectedReturn * 100).toFixed(1)}%/year`, inline: true },
                { name: '🔄 Target Allocation', value: 
                    `• Stocks: ${config.allocation.stocks}%\n` +
                    `• Bonds: ${config.allocation.bonds}%\n` +
                    `• Crypto: ${config.allocation.crypto}%\n` +
                    `• Commodities: ${config.allocation.commodities}%\n` +
                    `• Real Estate: ${config.allocation.real_estate}%`, inline: false },
                { name: '💡 Next Steps', value: 'Use `/portfolio invest` to start investing in this portfolio', inline: false }
            )
            .setColor('#00ff88')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    },

    async handleViewPortfolio(interaction, user) {
        const portfolioName = interaction.options.getString('portfolio');
        const portfolios = await storage.getUserPortfolios(user.id);
        
        if (portfolios.length === 0) {
            const noPortfolioEmbed = new EmbedBuilder()
                .setTitle('📈 No Portfolios Found')
                .setDescription('You haven\'t created any investment portfolios yet.')
                .addFields(
                    { name: '🚀 Get Started', value: 'Use `/portfolio create` to create your first portfolio', inline: false },
                    { name: '📊 Benefits', value: 'Diversified investments, risk management, performance tracking', inline: false }
                )
                .setColor('#ffa500')
                .setTimestamp();
            
            return await SafeInteractionHandler.safeReply(interaction, { embeds: [noPortfolioEmbed] });
        }

        if (portfolioName) {
            // Show specific portfolio
            const portfolio = portfolios.find(p => p.name && p.name.toLowerCase() === portfolioName.toLowerCase());
            if (!portfolio) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Portfolio not found.',
                    ephemeral: true
                });
            }

            await this.displayPortfolioDetails(interaction, portfolio);
        } else {
            // Show all portfolios overview
            await this.displayPortfolioOverview(interaction, portfolios);
        }
    },

    async displayPortfolioOverview(interaction, portfolios) {
        const totalValue = portfolios.reduce((sum, p) => sum + parseFloat(p.totalValue || 0), 0);
        const totalInvested = portfolios.reduce((sum, p) => sum + parseFloat(p.totalInvested || 0), 0);
        const totalReturn = totalValue - totalInvested;
        const totalReturnPercent = totalInvested > 0 ? ((totalReturn / totalInvested) * 100) : 0;

        const embed = new EmbedBuilder()
            .setTitle('📊 Portfolio Overview')
            .setDescription(`You have **${portfolios.length}** investment portfolios`)
            .addFields(
                { name: '💰 Total Value', value: `${totalValue.toFixed(2)} Vexium`, inline: true },
                { name: '💵 Total Invested', value: `${totalInvested.toFixed(2)} Vexium`, inline: true },
                { name: '📈 Total Return', value: `${totalReturn >= 0 ? '+' : ''}${totalReturn.toFixed(2)} Vexium (${totalReturnPercent >= 0 ? '+' : ''}${totalReturnPercent.toFixed(2)}%)`, inline: true }
            )
            .setColor(totalReturn >= 0 ? '#00ff88' : '#ff6b6b')
            .setTimestamp();

        // Add portfolio summaries
        portfolios.forEach((portfolio, index) => {
            const value = parseFloat(portfolio.totalValue || 0);
            const invested = parseFloat(portfolio.totalInvested || 0);
            const returns = value - invested;
            const returnPercent = invested > 0 ? ((returns / invested) * 100) : 0;

            embed.addFields({
                name: `${index + 1}. ${portfolio.name}`,
                value: `**${portfolio.strategyName}** | ${value.toFixed(2)} Vexium | ${returns >= 0 ? '+' : ''}${returnPercent.toFixed(2)}%`,
                inline: false
            });
        });

        const components = [
            new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('portfolio_performance')
                        .setLabel('📊 Performance')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId('portfolio_rebalance_all')
                        .setLabel('🔄 Rebalance All')
                        .setStyle(ButtonStyle.Secondary),
                    new ButtonBuilder()
                        .setCustomId('portfolio_create_new')
                        .setLabel('➕ Create New')
                        .setStyle(ButtonStyle.Success)
                        .setDisabled(portfolios.length >= 5)
                )
        ];

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], components });
    },

    async displayPortfolioDetails(interaction, portfolio) {
        const currentAllocation = JSON.parse(portfolio.currentAllocation || '{}');
        const targetAllocation = JSON.parse(portfolio.targetAllocation || '{}');
        const performance = JSON.parse(portfolio.performance || '[]');
        
        const value = parseFloat(portfolio.totalValue || 0);
        const invested = parseFloat(portfolio.totalInvested || 0);
        const returns = value - invested;
        const returnPercent = invested > 0 ? ((returns / invested) * 100) : 0;

        const embed = new EmbedBuilder()
            .setTitle(`📈 ${portfolio.name} Portfolio`)
            .setDescription(`**${portfolio.strategyName}** - ${portfolio.description}`)
            .addFields(
                { name: '💰 Current Value', value: `${value.toFixed(2)} Vexium`, inline: true },
                { name: '💵 Total Invested', value: `${invested.toFixed(2)} Vexium`, inline: true },
                { name: '📊 Returns', value: `${returns >= 0 ? '+' : ''}${returns.toFixed(2)} Vexium (${returnPercent >= 0 ? '+' : ''}${returnPercent.toFixed(2)}%)`, inline: true },
                { name: '🎯 Risk Level', value: `${portfolio.riskLevel}/5`, inline: true },
                { name: '📈 Expected Return', value: `${(portfolio.expectedReturn * 100).toFixed(1)}%/year`, inline: true },
                { name: '🗓️ Last Rebalance', value: `<t:${Math.floor(new Date(portfolio.lastRebalance).getTime() / 1000)}:R>`, inline: true }
            )
            .setColor(returns >= 0 ? '#00ff88' : '#ff6b6b')
            .setTimestamp();

        // Add allocation comparison
        const allocationText = Object.keys(targetAllocation).map(asset => {
            const target = targetAllocation[asset] || 0;
            const current = currentAllocation[asset] || 0;
            const diff = current - target;
            const status = Math.abs(diff) <= 5 ? '✅' : (diff > 0 ? '⬆️' : '⬇️');
            return `${status} ${asset.charAt(0).toUpperCase() + asset.slice(1).replace('_', ' ')}: ${current.toFixed(1)}% (target: ${target}%)`;
        }).join('\n');

        embed.addFields({
            name: '🔄 Asset Allocation',
            value: allocationText || 'No investments yet',
            inline: false
        });

        const components = [
            new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId(`portfolio_invest_${portfolio.id}`)
                        .setLabel('💰 Invest')
                        .setStyle(ButtonStyle.Success),
                    new ButtonBuilder()
                        .setCustomId(`portfolio_rebalance_${portfolio.id}`)
                        .setLabel('🔄 Rebalance')
                        .setStyle(ButtonStyle.Primary),
                    new ButtonBuilder()
                        .setCustomId(`portfolio_performance_${portfolio.id}`)
                        .setLabel('📊 Performance')
                        .setStyle(ButtonStyle.Secondary)
                )
        ];

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], components });
    },

    async handleInvestInPortfolio(interaction, user) {
        const portfolioName = interaction.options.getString('portfolio');
        const assetType = interaction.options.getString('asset');
        const amount = interaction.options.getNumber('amount');

        const portfolios = await storage.getUserPortfolios(user.id);
        const portfolio = portfolios.find(p => p.name && p.name.toLowerCase() === portfolioName.toLowerCase());
        
        if (!portfolio) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Portfolio not found.',
                ephemeral: true
            });
        }

        // Check if user has enough balance
        const wallet = await storage.getWallet(user.id);
        if (!wallet || parseFloat(wallet.balance) < amount) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Insufficient balance. You need ${amount} Vexium.`,
                ephemeral: true
            });
        }

        // Process investment - deduct tokens from wallet
        const newBalance = parseFloat(wallet.balance) - amount;
        try {
            await storage.updateWallet(user.id, {
                balance: newBalance.toString()
            });
        } catch (error) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: `❌ Investment failed: ${error.message}`,
                ephemeral: true
            });
        }

        // Update portfolio
        const currentAllocation = JSON.parse(portfolio.currentAllocation || '{}');
        const totalInvested = parseFloat(portfolio.totalInvested || 0) + amount;
        const totalValue = parseFloat(portfolio.totalValue || 0) + amount;

        // Calculate new allocation percentages
        const assetValue = (currentAllocation[assetType] || 0) * totalValue / 100 + amount;
        currentAllocation[assetType] = (assetValue / totalValue) * 100;

        // Normalize other allocations
        const otherTotal = Object.keys(currentAllocation)
            .filter(key => key !== assetType)
            .reduce((sum, key) => sum + (currentAllocation[key] || 0), 0);
        
        if (otherTotal > 0) {
            const scaleFactor = (100 - currentAllocation[assetType]) / otherTotal;
            Object.keys(currentAllocation).forEach(key => {
                if (key !== assetType) {
                    currentAllocation[key] = (currentAllocation[key] || 0) * scaleFactor;
                }
            });
        }

        // Update portfolio in database
        await storage.updatePortfolio(portfolio.id, {
            currentAllocation: JSON.stringify(currentAllocation),
            totalInvested: totalInvested.toString(),
            totalValue: totalValue.toString()
        });

        // Create transaction record
        await storage.createTransaction({
            fromUserId: user.id,
            toUserId: null,
            amount: amount.toString(),
            type: 'portfolio_investment',
            description: `Portfolio investment - ${portfolio.name} (${assetType})`,
            status: 'completed'
        });

        const embed = new EmbedBuilder()
            .setTitle('📈 Investment Successful!')
            .setDescription(`Added ${amount} Vexium to your **${portfolio.name}** portfolio`)
            .addFields(
                { name: '🎯 Asset Type', value: assetType.charAt(0).toUpperCase() + assetType.slice(1).replace('_', ' '), inline: true },
                { name: '💰 Amount', value: `${amount} Vexium`, inline: true },
                { name: '💳 New Balance', value: `${newBalance.toFixed(2)} Vexium`, inline: true },
                { name: '📊 Portfolio Value', value: `${totalValue.toFixed(2)} Vexium`, inline: true },
                { name: '🔄 New Allocation', value: `${currentAllocation[assetType].toFixed(1)}%`, inline: true },
                { name: '💡 Tip', value: 'Use `/portfolio rebalance` to optimize allocation', inline: true }
            )
            .setColor('#00ff88')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    },

    async handleRebalancePortfolio(interaction, user) {
        const portfolioName = interaction.options.getString('portfolio');
        const portfolios = await storage.getUserPortfolios(user.id);
        const portfolio = portfolios.find(p => p.name && p.name.toLowerCase() === portfolioName.toLowerCase());
        
        if (!portfolio) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Portfolio not found.',
                ephemeral: true
            });
        }

        const currentAllocation = JSON.parse(portfolio.currentAllocation || '{}');
        const targetAllocation = JSON.parse(portfolio.targetAllocation || '{}');
        const totalValue = parseFloat(portfolio.totalValue || 0);

        if (totalValue === 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Cannot rebalance empty portfolio. Add investments first.',
                ephemeral: true
            });
        }

        // Calculate rebalancing needed
        const rebalanceInfo = Object.keys(targetAllocation).map(asset => {
            const target = targetAllocation[asset] || 0;
            const current = currentAllocation[asset] || 0;
            const diff = current - target;
            const valueChange = (diff / 100) * totalValue;
            
            return {
                asset,
                current,
                target,
                diff,
                valueChange,
                action: Math.abs(diff) <= 2 ? 'hold' : (diff > 0 ? 'sell' : 'buy')
            };
        });

        // Check if rebalancing is needed
        const needsRebalancing = rebalanceInfo.some(info => Math.abs(info.diff) > 2);
        
        if (!needsRebalancing) {
            const embed = new EmbedBuilder()
                .setTitle('✅ Portfolio Already Balanced')
                .setDescription(`Your **${portfolio.name}** portfolio is already well-balanced.`)
                .addFields(
                    { name: '🎯 Current Status', value: 'All assets are within 2% of target allocation', inline: false },
                    { name: '📊 Next Check', value: 'Check again after significant market movements', inline: false }
                )
                .setColor('#00ff88')
                .setTimestamp();

            return await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        }

        // Perform rebalancing (simulate market transactions)
        const newAllocation = { ...targetAllocation };
        
        // Update portfolio
        await storage.updatePortfolio(portfolio.id, {
            currentAllocation: JSON.stringify(newAllocation),
            lastRebalance: new Date()
        });

        // Create rebalancing summary
        const rebalanceText = rebalanceInfo
            .filter(info => Math.abs(info.diff) > 2)
            .map(info => {
                const action = info.action === 'buy' ? '🔼' : '🔽';
                return `${action} ${info.asset.charAt(0).toUpperCase() + info.asset.slice(1).replace('_', ' ')}: ${info.current.toFixed(1)}% → ${info.target}%`;
            })
            .join('\n');

        const embed = new EmbedBuilder()
            .setTitle('🔄 Portfolio Rebalanced!')
            .setDescription(`Your **${portfolio.name}** portfolio has been rebalanced to target allocation.`)
            .addFields(
                { name: '📊 Rebalancing Actions', value: rebalanceText || 'No actions needed', inline: false },
                { name: '💰 Portfolio Value', value: `${totalValue.toFixed(2)} Vexium`, inline: true },
                { name: '🎯 Status', value: 'Optimally balanced', inline: true },
                { name: '⏰ Last Rebalance', value: 'Just now', inline: true }
            )
            .setColor('#00ff88')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    },

    async handlePerformanceAnalysis(interaction, user) {
        const portfolioName = interaction.options.getString('portfolio');
        const period = interaction.options.getString('period') || '30d';
        
        const portfolios = await storage.getUserPortfolios(user.id);
        
        if (portfolios.length === 0) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ No portfolios found.',
                ephemeral: true
            });
        }

        let targetPortfolios = portfolios;
        if (portfolioName) {
            const portfolio = portfolios.find(p => p.name && p.name.toLowerCase() === portfolioName.toLowerCase());
            if (!portfolio) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ Portfolio not found.',
                    ephemeral: true
                });
            }
            targetPortfolios = [portfolio];
        }

        await this.displayPerformanceAnalysis(interaction, targetPortfolios, period);
    },

    async displayPerformanceAnalysis(interaction, portfolios, period) {
        const periodNames = {
            '7d': '7 Days',
            '30d': '30 Days',
            '90d': '90 Days',
            '1y': '1 Year',
            'all': 'All Time'
        };

        const embed = new EmbedBuilder()
            .setTitle(`📊 Performance Analysis - ${periodNames[period]}`)
            .setDescription(`Performance metrics for ${portfolios.length} portfolio${portfolios.length > 1 ? 's' : ''}`)
            .setColor('#4a90e2')
            .setTimestamp();

        let totalValue = 0;
        let totalInvested = 0;
        let bestPerformer = null;
        let worstPerformer = null;

        portfolios.forEach((portfolio, index) => {
            const value = parseFloat(portfolio.totalValue || 0);
            const invested = parseFloat(portfolio.totalInvested || 0);
            const returns = value - invested;
            const returnPercent = invested > 0 ? ((returns / invested) * 100) : 0;

            totalValue += value;
            totalInvested += invested;

            if (!bestPerformer || returnPercent > bestPerformer.returnPercent) {
                bestPerformer = { name: portfolio.name, returnPercent, returns };
            }
            if (!worstPerformer || returnPercent < worstPerformer.returnPercent) {
                worstPerformer = { name: portfolio.name, returnPercent, returns };
            }

            embed.addFields({
                name: `${index + 1}. ${portfolio.name}`,
                value: `**${portfolio.strategyName}** | ${value.toFixed(2)} Vexium | ${returns >= 0 ? '+' : ''}${returnPercent.toFixed(2)}%`,
                inline: false
            });
        });

        const totalReturn = totalValue - totalInvested;
        const totalReturnPercent = totalInvested > 0 ? ((totalReturn / totalInvested) * 100) : 0;

        embed.addFields(
            { name: '💰 Total Value', value: `${totalValue.toFixed(2)} Vexium`, inline: true },
            { name: '📈 Total Return', value: `${totalReturn >= 0 ? '+' : ''}${totalReturn.toFixed(2)} Vexium (${totalReturnPercent >= 0 ? '+' : ''}${totalReturnPercent.toFixed(2)}%)`, inline: true },
            { name: '📊 Average Return', value: `${(totalReturnPercent / portfolios.length).toFixed(2)}%`, inline: true }
        );

        if (portfolios.length > 1) {
            embed.addFields(
                { name: '🏆 Best Performer', value: `${bestPerformer.name} (+${bestPerformer.returnPercent.toFixed(2)}%)`, inline: true },
                { name: '📉 Needs Attention', value: `${worstPerformer.name} (${worstPerformer.returnPercent.toFixed(2)}%)`, inline: true }
            );
        }

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    },

    async handlePortfolioButton(interaction) {
        const customId = interaction.customId;
        
        try {
            // Get user from database
            let user = await storage.getUserByDiscordId(interaction.user.id);
            if (!user) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    content: '❌ User not found in database.',
                    ephemeral: true
                });
            }

            if (customId === 'portfolio_performance') {
                // Show performance for all portfolios
                const portfolios = await storage.getUserPortfolios(user.id);
                await this.displayPerformanceAnalysis(interaction, portfolios, '30d');
                
            } else if (customId === 'portfolio_rebalance_all') {
                // Rebalance all portfolios
                const portfolios = await storage.getUserPortfolios(user.id);
                let rebalancedCount = 0;
                
                for (const portfolio of portfolios) {
                    const currentAllocation = JSON.parse(portfolio.currentAllocation || '{}');
                    const targetAllocation = JSON.parse(portfolio.targetAllocation || '{}');
                    
                    // Check if rebalancing is needed
                    const needsRebalancing = Object.keys(targetAllocation).some(asset => {
                        const target = targetAllocation[asset] || 0;
                        const current = currentAllocation[asset] || 0;
                        return Math.abs(current - target) > 2;
                    });
                    
                    if (needsRebalancing) {
                        await storage.updatePortfolio(portfolio.id, {
                            currentAllocation: JSON.stringify(targetAllocation),
                            lastRebalance: new Date()
                        });
                        rebalancedCount++;
                    }
                }
                
                const embed = new EmbedBuilder()
                    .setTitle('🔄 Bulk Rebalancing Complete')
                    .setDescription(`Rebalanced ${rebalancedCount} out of ${portfolios.length} portfolios`)
                    .addFields(
                        { name: '✅ Rebalanced', value: `${rebalancedCount} portfolios`, inline: true },
                        { name: '⏭️ Skipped', value: `${portfolios.length - rebalancedCount} portfolios (already balanced)`, inline: true }
                    )
                    .setColor('#00ff88')
                    .setTimestamp();
                
                await interaction.update({ embeds: [embed], components: [] });
                
            } else if (customId === 'portfolio_create_new') {
                // Show create portfolio modal or instructions
                const embed = new EmbedBuilder()
                    .setTitle('➕ Create New Portfolio')
                    .setDescription('Use the `/portfolio create` command to create a new investment portfolio')
                    .addFields(
                        { name: '📋 Command Format', value: '`/portfolio create name:<portfolio_name> strategy:<strategy_type>`', inline: false },
                        { name: '🎯 Available Strategies', value: 'Conservative, Balanced, Aggressive, Growth, Income', inline: false },
                        { name: '📊 Example', value: '`/portfolio create name:MyGrowth strategy:growth`', inline: false }
                    )
                    .setColor('#4a90e2')
                    .setTimestamp();
                
                await interaction.update({ embeds: [embed], components: [] });
                
            } else if (customId.startsWith('portfolio_invest_')) {
                // Handle portfolio investment button
                const portfolioId = customId.split('_')[2];
                const portfolio = await storage.getPortfolio(portfolioId);
                
                if (!portfolio) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Portfolio not found.',
                        ephemeral: true
                    });
                }
                
                const embed = new EmbedBuilder()
                    .setTitle(`💰 Invest in ${portfolio.name}`)
                    .setDescription('Use the `/portfolio invest` command to add investments to this portfolio')
                    .addFields(
                        { name: '📋 Command Format', value: '`/portfolio invest portfolio:<name> asset:<type> amount:<amount>`', inline: false },
                        { name: '🎯 Available Assets', value: 'Stocks, Bonds, Crypto, Commodities, Real Estate', inline: false },
                        { name: '📊 Example', value: '`/portfolio invest portfolio:MyGrowth asset:stocks amount:1000`', inline: false }
                    )
                    .setColor('#4a90e2')
                    .setTimestamp();
                
                await interaction.update({ embeds: [embed], components: [] });
                
            } else if (customId.startsWith('portfolio_rebalance_')) {
                // Handle individual portfolio rebalancing
                const portfolioId = customId.split('_')[2];
                const portfolio = await storage.getPortfolio(portfolioId);
                
                if (!portfolio) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Portfolio not found.',
                        ephemeral: true
                    });
                }
                
                const currentAllocation = JSON.parse(portfolio.currentAllocation || '{}');
                const targetAllocation = JSON.parse(portfolio.targetAllocation || '{}');
                
                // Check if rebalancing is needed
                const needsRebalancing = Object.keys(targetAllocation).some(asset => {
                    const target = targetAllocation[asset] || 0;
                    const current = currentAllocation[asset] || 0;
                    return Math.abs(current - target) > 2;
                });
                
                if (!needsRebalancing) {
                    const embed = new EmbedBuilder()
                        .setTitle('✅ Portfolio Already Balanced')
                        .setDescription(`Your **${portfolio.name}** portfolio is already well-balanced.`)
                        .setColor('#00ff88')
                        .setTimestamp();
                    
                    return await interaction.update({ embeds: [embed], components: [] });
                }
                
                // Perform rebalancing
                await storage.updatePortfolio(portfolioId, {
                    currentAllocation: JSON.stringify(targetAllocation),
                    lastRebalance: new Date()
                });
                
                const embed = new EmbedBuilder()
                    .setTitle('🔄 Portfolio Rebalanced!')
                    .setDescription(`Your **${portfolio.name}** portfolio has been rebalanced to target allocation.`)
                    .setColor('#00ff88')
                    .setTimestamp();
                
                await interaction.update({ embeds: [embed], components: [] });
                
            } else if (customId.startsWith('portfolio_performance_')) {
                // Handle individual portfolio performance
                const portfolioId = customId.split('_')[2];
                const portfolio = await storage.getPortfolio(portfolioId);
                
                if (!portfolio) {
                    return await SafeInteractionHandler.safeReply(interaction, {
                        content: '❌ Portfolio not found.',
                        ephemeral: true
                    });
                }
                
                await this.displayPerformanceAnalysis(interaction, [portfolio], '30d');
            }
            
        } catch (error) {
            console.error('Error handling portfolio button:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your request.',
                ephemeral: true
            });
        }
    }
};