const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { COLORS, EMOJIS, ECONOMY_CONSTANTS } = require('../utils/constants');
const ValidationUtils = require('../utils/validation');
const EconomyUtils = require('../utils/economy');
const SafeInteractionHandler = require('../utils/safeInteraction');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('bank')
        .setDescription('Manage your Vexium bank account and view banking information')
        .addSubcommand(subcommand =>
            subcommand
                .setName('transactions')
                .setDescription('View your transaction history and previous purchases'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('calculate')
                .setDescription('Calculate potential interest earnings')
                .addIntegerOption(option =>
                    option.setName('amount')
                        .setDescription('Amount to calculate interest for')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(10000000))
                .addStringOption(option =>
                    option.setName('term')
                        .setDescription('Deposit term')
                        .setRequired(true)
                        .addChoices(
                            { name: '💫 No Term (5.0% annual)', value: 'none' },
                            { name: '📅 1 Week (5.5% annual)', value: '1week' },
                            { name: '🗓️ 1 Month (6.0% annual)', value: '1month' },
                            { name: '🏆 3 Months (7.0% annual)', value: '3months' },
                            { name: '👑 6 Months (8.0% annual)', value: '6months' }
                        ))
                .addIntegerOption(option =>
                    option.setName('days')
                        .setDescription('Number of days to calculate for (default: term duration)')
                        .setRequired(false)
                        .setMinValue(1)
                        .setMaxValue(365)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('rates')
                .setDescription('View current interest rates and banking terms'))
        .addSubcommand(subcommand =>
            subcommand
                .setName('acc')
                .setDescription('View your full account overview')),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand(false) || 'acc';
        
        try {
            switch (subcommand) {
                case 'transactions':
                    await handleTransactionHistory(interaction);
                    break;
                case 'calculate':
                    await handleCalculateInterest(interaction);
                    break;
                case 'rates':
                    await handleViewRates(interaction);
                    break;
                case 'acc':
                    await handleVexiumBankAccount(interaction);
                    break;
            }
        } catch (error) {
            console.error('Error in bank command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your banking request.',
                flags: 64
            });
        }
    },

    async handleButtonInteraction(interaction) {
        const customId = interaction.customId;
        
        try {
            switch (customId) {
                case 'bank_deposit':
                    await showDepositModal(interaction);
                    break;
                case 'bank_withdraw':
                    await showWithdrawModal(interaction);
                    break;
                case 'bank_get_loan':
                    await showLoanModal(interaction);
                    break;
                case 'bank_calculator':
                    await showCalculatorModal(interaction);
                    break;
                case 'bank_pay_loan':
                    await showPayLoanModal(interaction);
                    break;
                default:
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: `❓ Unknown bank action: ${customId}`,
                        flags: 64
                    });
            }
        } catch (error) {
            console.error('Error in bank button interaction:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your banking request.',
                flags: 64
            });
        }
    },
};

async function handleTransactionHistory(interaction) {
    const userId = interaction.user.id;
    
    // Ensure user exists
    let user = await storage.getUserByDiscordId(userId);
    if (!user) {
        user = await storage.createUser({
            discordId: userId,
            username: interaction.user.username,
            discriminator: interaction.user.discriminator,
            isVerified: false
        });
    }

    // Get user's transaction history (last 15 transactions)
    const transactions = await storage.getUserTransactions(user.id, 15);
    
    const embed = new EmbedBuilder()
        .setTitle('📊 Transaction History')
        .setDescription(`Recent transactions and purchases for ${interaction.user.username}`)
        .setColor(COLORS.VEX_BLUE)
        .setThumbnail('https://cdn-icons-png.flaticon.com/512/2697/2697432.png')
        .setTimestamp();
    
    if (!transactions || transactions.length === 0) {
        embed.addFields([{
            name: '📭 No Transactions Yet',
            value: 'You haven\'t made any transactions yet. Start by:\n• Claiming your daily rewards with `/daily`\n• Depositing funds with `/deposit`\n• Making purchases in the marketplace\n• Investing or staking tokens',
            inline: false
        }]);
    } else {
        // Group transactions by type
        const transactionsByType = {
            deposit: [],
            withdrawal: [],
            purchase: [],
            sale: [],
            loan: [],
            investment: [],
            reward: [],
            transfer: [],
            other: []
        };

        transactions.forEach(tx => {
            const type = tx.type?.toLowerCase() || 'other';
            if (transactionsByType[type]) {
                transactionsByType[type].push(tx);
            } else {
                transactionsByType.other.push(tx);
            }
        });

        // Display recent transactions (last 10)
        const recentTransactions = transactions.slice(0, 10);
        let transactionsList = '';
        
        recentTransactions.forEach((tx, index) => {
            const amount = parseFloat(tx.amount || 0);
            const emoji = getTransactionEmoji(tx.type);
            const direction = tx.fromUserId === user.id ? '↗️' : '↘️';
            const amountDisplay = tx.fromUserId === user.id ? `-${amount.toLocaleString()}` : `+${amount.toLocaleString()}`;
            const description = tx.description || tx.type || 'Transaction';
            const date = new Date(tx.timestamp).toLocaleDateString();
            
            transactionsList += `${emoji} ${direction} **${amountDisplay}** VXM - ${description}\n`;
            transactionsList += `   *${date}* • ${tx.status || 'completed'}\n`;
        });

        embed.addFields([{
            name: '📋 Recent Transactions',
            value: transactionsList || 'No recent transactions',
            inline: false
        }]);

        // Transaction summary
        const deposits = transactionsByType.deposit.length;
        const purchases = transactionsByType.purchase.length;
        const investments = transactionsByType.investment.length;
        
        embed.addFields([{
            name: '📊 Transaction Summary',
            value: `**Total Transactions:** ${transactions.length}\n` +
                   `**Deposits:** ${deposits}\n` +
                   `**Purchases:** ${purchases}\n` +
                   `**Investments:** ${investments}`,
            inline: true
        }]);
    }
    
    embed.setFooter({ text: 'Showing last 15 transactions • Use /bank acc for account overview' });
    
    await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
}

function getTransactionEmoji(type) {
    const emojiMap = {
        deposit: '💰',
        withdrawal: '🏦',
        purchase: '🛒',
        sale: '💵',
        loan: '💸',
        investment: '📈',
        reward: '🎁',
        transfer: '↔️',
        daily: '🎁',
        work: '💼',
        heist: '🎯',
        rob: '😈',
        interest: '📊'
    };
    return emojiMap[type?.toLowerCase()] || '💳';
}

async function handleCalculateInterest(interaction) {
    const amount = interaction.options.getInteger('amount');
    const term = interaction.options.getString('term');
    const customDays = interaction.options.getInteger('days');
    
    const termData = getBankTermData(term);
    const days = customDays || (termData.duration ? Math.floor(termData.duration / (24 * 60 * 60 * 1000)) : 30);
    
    // Calculate compound interest
    let projectedAmount = amount;
    const dailyBreakdown = [];
    
    for (let day = 1; day <= Math.min(days, 30); day++) {
        const dayInterest = Math.floor(projectedAmount * termData.rate);
        projectedAmount += dayInterest;
        
        if (day <= 7 || day % 7 === 0 || day === days) {
            dailyBreakdown.push({
                day,
                balance: projectedAmount,
                interest: dayInterest
            });
        }
    }
    
    // If more than 30 days, calculate the rest without detailed breakdown
    if (days > 30) {
        for (let day = 31; day <= days; day++) {
            projectedAmount = Math.floor(projectedAmount * (1 + termData.rate));
        }
    }
    
    const totalInterest = projectedAmount - amount;
    const annualizedReturn = Math.pow(1 + termData.rate, 365) - 1;
    
    const embed = new EmbedBuilder()
        .setTitle('🧮 Interest Calculator Results')
        .setDescription(`Projected earnings for ${EMOJIS.VEX} ${amount.toLocaleString()} VXM over ${days} days`)
        .addFields([
            {
                name: '📊 Investment Summary',
                value: `**Principal:** ${EMOJIS.VEX} ${amount.toLocaleString()} VXM\n` +
                       `**Term:** ${termData.name}\n` +
                       `**Daily Rate:** ${(termData.rate * 100).toFixed(2)}% \n` +
                       `**Duration:** ${days} days`,
                inline: true
            },
            {
                name: '💰 Projected Returns',
                value: `**Total Interest:** ${EMOJIS.VEX} ${totalInterest.toLocaleString()} VXM\n` +
                       `**Final Amount:** ${EMOJIS.VEX} ${projectedAmount.toLocaleString()} VXM\n` +
                       `**ROI:** ${((totalInterest / amount) * 100).toFixed(2)}%\n` +
                       `**Annualized:** ${(annualizedReturn * 100).toFixed(2)}%`,
                inline: true
            }
        ])
        .setColor(COLORS.SUCCESS)
        .setThumbnail('https://cdn-icons-png.flaticon.com/512/2921/2921226.png');
    
    // Add daily breakdown
    if (dailyBreakdown.length > 0) {
        const breakdownText = dailyBreakdown.map(d => 
            `**Day ${d.day}:** ${EMOJIS.VEX} ${d.balance.toLocaleString()} VXM (+${d.interest.toLocaleString()})`
        ).join('\n');
        
        embed.addFields([{
            name: '📈 Growth Projection',
            value: breakdownText + (days > 30 ? '\n*...continued growth*' : ''),
            inline: false
        }]);
    }
    
    embed.addFields([{
        name: '💡 Investment Tips',
        value: '• Interest compounds daily for maximum growth\n• Use `,dep all` to deposit your wallet tokens\n• Use `,withdraw amount` to access your funds\n• Consider your liquidity needs before depositing large amounts',
        inline: false
    }]);
    
    embed.setFooter({ text: 'These calculations assume daily compounding based on our 5% annual rate.' });
    
    await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
}

async function handleViewRates(interaction) {
    const embed = new EmbedBuilder()
        .setTitle('🏦 Vexium Banking Rates & Terms')
        .setDescription('Current interest rates and banking terms for all deposit options')
        .setColor(COLORS.VEX_BLUE)
        .setThumbnail('https://cdn-icons-png.flaticon.com/512/2830/2830284.png');
    
    embed.addFields([
        {
            name: '💰 Standard Banking Account',
            value: `**Annual Interest Rate:** 5.0%\n` +
                   `**Daily Compounding:** Yes\n` +
                   `**Minimum Deposit:** 1 VXM\n` +
                   `**Maximum Balance:** 10,000,000 VXM\n` +
                   `**Withdrawal Limits:** 35% daily limit (excess taxed 3.5%)`,
            inline: false
        },
        {
            name: '🏦 Banking Features',
            value: '• **Daily Compounding:** Interest calculated and added daily\n• **Guaranteed Returns:** 5% annual rate guaranteed\n• **Secure Storage:** Your funds are protected and insured\n• **Instant Access:** Withdraw anytime with `,withdraw` command',
            inline: false
        },
        {
            name: '🎯 Maximizing Returns',
            value: '• **Deposit Early:** Use `,dep all` to start earning immediately\n• **Regular Deposits:** Consistent saving builds wealth over time\n• **Let it Compound:** Time is your greatest asset for growth\n• **Monitor Your Credit:** Higher balances improve your credit score',
            inline: false
        },
        {
            name: '⚠️ Important Notes',
            value: '• Daily withdrawal limit: 35% of bank balance\n• Excess withdrawals incur 3.5% tax penalty\n• Credit scores range from 300-850\n• All transactions are logged and secure',
            inline: false
        }
    ]);
    
    embed.setFooter({ text: 'Use /bank calculate to project your potential earnings' });
    
    await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
}

async function handleAccountOverview(interaction) {
    const userId = interaction.user.id;
    const UnifiedDesignSystem = require('../utils/unifiedDesign');
    const design = new UnifiedDesignSystem();

    try {
        let user = await storage.getUserByDiscordId(userId);
        if (!user) {
            user = await storage.createUser({
                discordId: userId,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                isVerified: false,
            });
        }

        // Ensure wallet exists
        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            wallet = await storage.createWallet({
                userId: user.id,
                phantomAddress: null,
                balance: '0',
                isLinked: false
            });
        }

        // Ensure banking account exists
        let bank = await storage.getBankingAccount(user.id);
        if (!bank) {
            const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
            bank = await storage.createBankingAccount({
                userId: user.id,
                accountNumber,
                balance: '0',
                interestRate: '0.05',
                creditScore: 600
            });
        }

        const creditScore = await storage.getCreditScore(user.id);
        const totalWealth = parseFloat(wallet?.balance || 0) + parseFloat(bank?.balance || 0);
        const wealth = design.getWealthStatus(totalWealth);

        const embed = new EmbedBuilder()
            .setTitle(`${design.emojis.profile} ${interaction.user.username}'s Account`)
            .setColor(design.colors.primary)
            .setThumbnail('https://cdn-icons-png.flaticon.com/512/1995/1995566.png')
            .addFields(
                { name: `${design.emojis.wallet} Wallet`, value: `${design.formatNumber(wallet?.balance || 0)} VXM`, inline: true },
                { name: `${design.emojis.bank} Bank`, value: `${design.formatNumber(bank?.balance || 0)} VXM`, inline: true },
                { name: `💳 Credit Score`, value: `${creditScore || 450}`, inline: true },
                { name: `💼 Wealth Tier`, value: wealth.tier, inline: true },
                { name: `📊 Tier Progress`, value: wealth.progress, inline: true }
            )
            .setFooter({ text: `Vexium Account System • Tier: ${wealth.tier}` })
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
    } catch (error) {
        console.error('Error in /bank acc:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Failed to load your account. Try again later.',
            flags: 64,
        });
    }
}

// Modal creation functions
async function showDepositModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('bank_deposit_modal')
        .setTitle('💰 Deposit Funds to Bank');

    const amountInput = new TextInputBuilder()
        .setCustomId('deposit_amount')
        .setLabel('Amount to Deposit (VXM)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter amount (e.g., 1000 or "all")')
        .setRequired(true)
        .setMaxLength(50);

    const noteInput = new TextInputBuilder()
        .setCustomId('deposit_note')
        .setLabel('Transaction Note (Optional)')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Add a note for this deposit...')
        .setRequired(false)
        .setMaxLength(200);

    const row1 = new ActionRowBuilder().addComponents(amountInput);
    const row2 = new ActionRowBuilder().addComponents(noteInput);

    modal.addComponents(row1, row2);
    await interaction.showModal(modal);
}

async function showWithdrawModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('bank_withdraw_modal')
        .setTitle('🏦 Withdraw Funds from Bank');

    const amountInput = new TextInputBuilder()
        .setCustomId('withdraw_amount')
        .setLabel('Amount to Withdraw (VXM)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter amount (e.g., 1000)')
        .setRequired(true)
        .setMaxLength(50);

    const noteInput = new TextInputBuilder()
        .setCustomId('withdraw_note')
        .setLabel('Transaction Note (Optional)')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Add a note for this withdrawal...')
        .setRequired(false)
        .setMaxLength(200);

    const row1 = new ActionRowBuilder().addComponents(amountInput);
    const row2 = new ActionRowBuilder().addComponents(noteInput);

    modal.addComponents(row1, row2);
    await interaction.showModal(modal);
}

async function showLoanModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('bank_loan_modal')
        .setTitle('💸 Request Bank Loan');

    const amountInput = new TextInputBuilder()
        .setCustomId('loan_amount')
        .setLabel('Loan Amount (VXM)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter loan amount (e.g., 5000)')
        .setRequired(true)
        .setMaxLength(50);

    const termInput = new TextInputBuilder()
        .setCustomId('loan_term')
        .setLabel('Loan Term (Days)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter loan term: 7, 14, 30, or 60 days')
        .setRequired(true)
        .setMaxLength(10);

    const purposeInput = new TextInputBuilder()
        .setCustomId('loan_purpose')
        .setLabel('Loan Purpose')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Describe what you need this loan for...')
        .setRequired(true)
        .setMaxLength(500);

    const row1 = new ActionRowBuilder().addComponents(amountInput);
    const row2 = new ActionRowBuilder().addComponents(termInput);
    const row3 = new ActionRowBuilder().addComponents(purposeInput);

    modal.addComponents(row1, row2, row3);
    await interaction.showModal(modal);
}

async function showCalculatorModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('bank_calculator_modal')
        .setTitle('🧮 Interest Calculator');

    const amountInput = new TextInputBuilder()
        .setCustomId('calc_amount')
        .setLabel('Principal Amount (VXM)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter amount to calculate interest for')
        .setRequired(true)
        .setMaxLength(50);

    const daysInput = new TextInputBuilder()
        .setCustomId('calc_days')
        .setLabel('Number of Days')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter number of days (default: 30)')
        .setRequired(false)
        .setMaxLength(10);

    const row1 = new ActionRowBuilder().addComponents(amountInput);
    const row2 = new ActionRowBuilder().addComponents(daysInput);

    modal.addComponents(row1, row2);
    await interaction.showModal(modal);
}

async function showPayLoanModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('bank_pay_loan_modal')
        .setTitle('💳 Pay Loan');

    const amountInput = new TextInputBuilder()
        .setCustomId('payment_amount')
        .setLabel('Payment Amount (VXM)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter payment amount or "all" for full payment')
        .setRequired(true)
        .setMaxLength(50);

    const noteInput = new TextInputBuilder()
        .setCustomId('payment_note')
        .setLabel('Payment Note (Optional)')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Add a note for this payment...')
        .setRequired(false)
        .setMaxLength(200);

    const row1 = new ActionRowBuilder().addComponents(amountInput);
    const row2 = new ActionRowBuilder().addComponents(noteInput);

    modal.addComponents(row1, row2);
    await interaction.showModal(modal);
}

// Helper functions
function getBankTermData(term) {
    const terms = {
        none: { name: 'Standard Account', rate: 0.000137, duration: null }, // ~5% annually
        '1week': { name: '1 Week Term', rate: 0.000171, duration: 7 * 24 * 60 * 60 * 1000 },
        '1month': { name: '1 Month Term', rate: 0.000240, duration: 30 * 24 * 60 * 60 * 1000 },
        '3months': { name: '3 Month Term', rate: 0.000342, duration: 90 * 24 * 60 * 60 * 1000 },
        '6months': { name: '6 Month Term', rate: 0.000411, duration: 180 * 24 * 60 * 60 * 1000 }
    };
    return terms[term] || terms.none;
}

function getAccountStatus(balance) {
    if (balance >= 10000000) return '👑 VIP Elite';
    if (balance >= 5000000) return '💎 Premium';
    if (balance >= 1000000) return '🥇 Gold';
    if (balance >= 100000) return '🥈 Silver';
    if (balance >= 10000) return '🥉 Bronze';
    return '⭐ Standard';
}

async function handleVexiumBankAccount(interaction) {
    const userId = interaction.user.id;
    
    try {
        // Ensure user exists
        let user = await storage.getUserByDiscordId(userId);
        if (!user) {
            user = await storage.createUser({
                discordId: userId,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                isVerified: false
            });
        }

        // Ensure wallet exists
        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            wallet = await storage.createWallet({
                userId: user.id,
                phantomAddress: null,
                balance: '0',
                isLinked: false
            });
        }

        // Ensure banking account exists
        let bankAccount = await storage.getBankingAccount(user.id);
        if (!bankAccount) {
            const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
            bankAccount = await storage.createBankingAccount({
                userId: user.id,
                accountNumber,
                balance: '0',
                interestRate: '0.05',
                creditScore: 600
            });
        }

        const bankBalance = parseFloat(bankAccount.balance);
        const activeDeposits = 1; // Will be dynamic when we track deposits
        const memberSince = user.createdAt || new Date();
        const formattedJoinDate = new Intl.DateTimeFormat('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        }).format(new Date(memberSince));

        // Calculate realistic projections (5% annual rate)
        const dailyInterest = Math.floor(bankBalance * 0.000137); // 0.0137% daily (5% annual)
        const monthlyProjection = Math.floor(bankBalance * 0.0041); // ~0.41% monthly
        const annualProjection = Math.floor(bankBalance * 0.05); // 5% annual

        const embed = new EmbedBuilder()
            .setTitle('🏦 VexiumVerse Banking System')
            .setDescription(`**Welcome to the Future of Digital Banking**\n*Experience revolutionary financial services in the VexiumVerse ecosystem*`)
            .setThumbnail('https://cdn-icons-png.flaticon.com/512/1995/1995566.png')
            .addFields([
                {
                    name: '💎 Premium Banking Features',
                    value: `🚀 **High-Yield Interest Rates**\n` +
                           `• Standard Account: 5.0% annual interest\n` +
                           `• Term Deposits: Up to 8.0% annual returns\n` +
                           `• Compound interest calculated daily\n` +
                           `• No minimum balance requirements`,
                    inline: true
                },
                {
                    name: '🔒 Advanced Security & Benefits',
                    value: `⭐ **Multi-Tier Account System**\n` +
                           `• Bronze, Silver, Gold, Premium & VIP Elite\n` +
                           `• Credit scoring & loan eligibility\n` +
                           `• FDIC-style deposit insurance\n` +
                           `• Instant transfers & withdrawals`,
                    inline: true
                },
                {
                    name: '📈 Investment Opportunities',
                    value: `💰 **Flexible Term Options**\n` +
                           `• 1 Week Terms: 5.5% annual\n` +
                           `• 1 Month Terms: 6.0% annual\n` +
                           `• 3 Month Terms: 7.0% annual\n` +
                           `• 6 Month Terms: 8.0% annual`,
                    inline: false
                },
                {
                    name: '🎯 Why Choose VexiumVerse Banking?',
                    value: `✅ **Guaranteed Returns** - Your deposits are protected\n` +
                           `✅ **24/7 Access** - Bank anytime, anywhere in Discord\n` +
                           `✅ **Smart Contracts** - Blockchain-powered security\n` +
                           `✅ **Real Token Value** - Connect your Phantom wallet for real VXM rewards`,
                    inline: false
                }
            ])
            .setColor(COLORS.PRIMARY)
            .setTimestamp()
            .setFooter({ text: '🌟 VexiumVerse Banking - Where Digital Wealth Grows • Est. 2024' });

        // Create button rows
        const row1 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('bank_account_details')
                    .setLabel('View My Account')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('👤'),
                new ButtonBuilder()
                    .setCustomId('bank_start_deposit')
                    .setLabel('Start Banking')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('💰'),
                new ButtonBuilder()
                    .setCustomId('bank_calculate_interest')
                    .setLabel('Calculate Returns')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📊')
                    .setEmoji('🟢'),
                new ButtonBuilder()
                    .setCustomId('bank_deposit')
                    .setLabel('Deposit')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🟩'),
                new ButtonBuilder()
                    .setCustomId('bank_withdraw')
                    .setLabel('Withdraw')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('🟦')
            );

        const row2 = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('bank_get_loan')
                    .setLabel('Get Loan')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('💸'),
                new ButtonBuilder()
                    .setCustomId('bank_pay_loan')
                    .setLabel('Pay Loan')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('💳'),
                new ButtonBuilder()
                    .setCustomId('bank_transactions')
                    .setLabel('Transactions')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('📜')
            );

        await SafeInteractionHandler.safeReply(interaction, {
            embeds: [embed],
            components: [row1, row2]
        });
        
        // Track onboarding progress for opening first bank account
        if (interaction.client.onboardingService) {
            try {
                const onboardingResult = await interaction.client.onboardingService.trackTaskCompletion(
                    interaction.user.id, 
                    'bank_opened'
                );
                if (onboardingResult.success) {
                    console.log(`🎯 Onboarding bank account step completed for user ${interaction.user.id}`);
                }
            } catch (error) {
                console.error('Error tracking bank account onboarding completion:', error);
            }
        }

    } catch (error) {
        console.error('Error in handleVexiumBankAccount:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ An error occurred while loading your bank account.',
            flags: 64
        });
    }
}

async function handlePersonalAccountDetails(interaction) {
    const userId = interaction.user.id;
    
    try {
        await interaction.deferUpdate();
        
        // Get user data
        let user = await storage.getUserByDiscordId(userId);
        if (!user) {
            user = await storage.createUser({
                discordId: userId,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                isVerified: false
            });
        }

        // Get banking account
        let bankAccount = await storage.getBankingAccount(user.id);
        if (!bankAccount) {
            const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
            bankAccount = await storage.createBankingAccount({
                userId: user.id,
                accountNumber,
                balance: '0',
                interestRate: '0.05',
                creditScore: 600
            });
        }

        // Get wallet data
        let wallet = await storage.getWallet(user.id);
        if (!wallet) {
            wallet = await storage.createWallet({
                userId: user.id,
                phantomAddress: null,
                balance: '0',
                isLinked: false
            });
        }

        const bankBalance = parseFloat(bankAccount.balance || 0);
        const walletBalance = parseFloat(wallet.balance || 0);
        const creditScore = bankAccount.creditScore || 600;
        const memberSince = user.createdAt || new Date();
        const formattedJoinDate = new Intl.DateTimeFormat('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        }).format(new Date(memberSince));

        // Calculate realistic projections (5% annual rate)
        const dailyInterest = Math.floor(bankBalance * 0.000137);
        const monthlyProjection = Math.floor(bankBalance * 0.0041);
        const annualProjection = Math.floor(bankBalance * 0.05);

        const embed = new EmbedBuilder()
            .setTitle(`👤 ${interaction.user.username}'s VexiumVerse Account`)
            .setDescription(`**Personal Banking Dashboard**\n*Your complete financial overview in the VexiumVerse ecosystem*`)
            .setThumbnail('https://cdn-icons-png.flaticon.com/512/1995/1995566.png')
            .addFields([
                {
                    name: '💰 Account Summary',
                    value: `**Bank Balance:** ${EMOJIS.VEX} ${bankBalance.toLocaleString()} VXM\n` +
                           `**Wallet Balance:** ${EMOJIS.VEX} ${walletBalance.toLocaleString()} VXM\n` +
                           `**Account Number:** ${bankAccount.accountNumber}\n` +
                           `**Account Status:** ${getAccountStatus(bankBalance)}`,
                    inline: true
                },
                {
                    name: '📊 Performance Metrics',
                    value: `**Credit Score:** ${creditScore}/850\n` +
                           `**Daily Interest:** ~${EMOJIS.VEX} ${dailyInterest.toLocaleString()} VXM\n` +
                           `**Monthly Projection:** ~${EMOJIS.VEX} ${monthlyProjection.toLocaleString()} VXM\n` +
                           `**Annual Projection:** ~${EMOJIS.VEX} ${annualProjection.toLocaleString()} VXM`,
                    inline: true
                },
                {
                    name: '📋 Account Information',
                    value: `**Member Since:** ${formattedJoinDate}\n` +
                           `**Wallet Status:** ${wallet.isLinked ? '🔗 Connected' : '❌ Not Connected'}\n` +
                           `**Banking Tier:** ${getAccountStatus(bankBalance)}\n` +
                           `**Total Assets:** ${EMOJIS.VEX} ${(bankBalance + walletBalance).toLocaleString()} VXM`,
                    inline: false
                },
                {
                    name: '🎯 Quick Actions',
                    value: `• Use \`/deposit\` to grow your bank balance\n` +
                           `• Use \`/withdraw\` to access your funds\n` +
                           `• Use \`/loan request\` to apply for credit\n` +
                           `• Link your Phantom wallet for real token rewards`,
                    inline: false
                }
            ])
            .setColor(COLORS.SUCCESS)
            .setTimestamp()
            .setFooter({ text: 'VexiumVerse Personal Banking • Secure • Protected • Growing' });

        // Personal account action buttons
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('bank_deposit')
                    .setLabel('Deposit Funds')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('💰'),
                new ButtonBuilder()
                    .setCustomId('bank_withdraw')
                    .setLabel('Withdraw')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🏦'),
                new ButtonBuilder()
                    .setCustomId('bank_get_loan')
                    .setLabel('Apply for Loan')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('💸')
            );

        await interaction.editReply({
            embeds: [embed],
            components: [row]
        });

    } catch (error) {
        console.error('Error in handlePersonalAccountDetails:', error);
        await interaction.editReply({
            content: '❌ An error occurred while loading your personal account details.',
            components: []
        });
    }
}

module.exports.handleButtonInteraction = async function(interaction) {
    try {
        const customId = interaction.customId;
        console.log(`Bank button interaction: ${customId}`);
        
        if (customId.startsWith('bank_')) {
            const [, subaction, subnoun] = customId.split('_');
            
            switch (subaction) {
                case 'account':
                    if (subnoun === 'reload') {
                        // Reload the bank account display
                        await handleVexiumBankAccount(interaction);
                        return;
                    } else if (subnoun === 'details') {
                        await handlePersonalAccountDetails(interaction);
                        return;
                    }
                    break;
                case 'deposit':
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '💰 **Quick Deposit:** Use `/deposit amount` to deposit into your bank account and start earning 5% annual interest with secure banking!',
                        flags: 64
                    });
                    break;
                case 'withdraw':
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '🏦 **Quick Withdrawal:** Use `/withdraw amount` or `/withdraw all` to access your funds. Daily limits apply based on your account status.',
                        flags: 64
                    });
                    break;
                case 'get':
                    if (subnoun === 'loan') {
                        await SafeInteractionHandler.safeReply(interaction, {
                            content: '💸 **Get Loan:** Use `/loan request amount` to apply for a loan. Your credit score and bank balance affect approval and rates.',
                            flags: 64
                        });
                    }
                    break;
                case 'pay':
                    if (subnoun === 'loan') {
                        await SafeInteractionHandler.safeReply(interaction, {
                            content: '💳 **Pay Loan:** Use `/repay amount` to pay down your existing loans and improve your credit score.',
                            flags: 64
                        });
                    }
                    break;
                case 'transactions':
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '📜 **Transactions:** Full transaction history feature coming soon. Use `/bank status` to view recent activity.',
                        flags: 64
                    });
                    break;
                case 'calculator':
                    // Create a mock interaction for calculator
                    const mockInteraction = {
                        ...interaction,
                        options: {
                            getInteger: (name) => {
                                if (name === 'amount') return 1000;
                                if (name === 'days') return null;
                                return null;
                            },
                            getString: (name) => {
                                if (name === 'term') return 'none';
                                return null;
                            }
                        }
                    };
                    await handleCalculateInterest(mockInteraction);
                    break;
                default:
                    await SafeInteractionHandler.safeReply(interaction, {
                        content: '❓ Unknown banking action. Try using the banking commands directly.',
                        flags: 64
                    });
            }
        }
    } catch (error) {
        console.error('Error in bank button interaction:', error);
        await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Button interaction failed. Please try again.',
            flags: 64
        });
    }
};