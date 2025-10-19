const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { COLORS, EMOJIS, ECONOMY_CONSTANTS } = require('../utils/constants');
const ValidationUtils = require('../utils/validation');
const EconomyUtils = require('../utils/economy');
const SafeInteractionHandler = require('../utils/safeInteraction');
const { storage } = require('../server/storage');
const animatedEmojisModule = require('../utils/animatedEmojis');
const { ANIMATED_EMOJIS } = animatedEmojisModule;
const { getCreditScoreIndicator, createProgressBar, formatBalance, getLoadingMessage, getSuccessMessage } = animatedEmojisModule;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('bank')
        .setDescription('Manage your Vexium bank account with animated banking experience'),

    async execute(interaction) {
        // Show loading message with animated emoji
        await SafeInteractionHandler.safeReply(interaction, {
            content: getLoadingMessage('Loading your banking dashboard'),
            flags: 0
        });
        
        // Small delay for immersive loading effect
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        try {
            await showMainBankMenu(interaction);
        } catch (error) {
            console.error('Error in bank command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while loading your banking dashboard.',
                flags: 64
            });
        }
    },

    async handleButtonInteraction(interaction) {
        const customId = interaction.customId;
        
        try {
            // Show loading animation for button interactions
            await interaction.deferUpdate().catch(() => {});
            
            switch (customId) {
                case 'bank_main_menu':
                    await showMainBankMenu(interaction);
                    break;
                case 'bank_account_overview':
                    await showAccountOverview(interaction);
                    break;
                case 'bank_deposits_withdrawals':
                    await showDepositsWithdrawalsMenu(interaction);
                    break;
                case 'bank_loans_menu':
                    await showLoansMenu(interaction);
                    break;
                case 'bank_credit_score':
                    await showCreditScore(interaction);
                    break;
                case 'bank_interest_rates':
                    await showInterestRates(interaction);
                    break;
                case 'bank_transaction_history':
                    await showTransactionHistory(interaction);
                    break;
                case 'bank_deposit_action':
                    await showDepositModal(interaction);
                    break;
                case 'bank_withdraw_action':
                    await showWithdrawModal(interaction);
                    break;
                case 'bank_get_loan':
                    await showLoanModal(interaction);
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

async function showMainBankMenu(interaction) {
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

    // Get user's wallet and bank info
    let wallet = await storage.getWallet(user.id);
    if (!wallet) {
        wallet = await storage.createWallet({
            userId: user.id,
            phantomAddress: null,
            balance: '0',
            isLinked: false
        });
    }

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

    const walletBalance = parseFloat(wallet.balance);
    const bankBalance = parseFloat(bank.balance);
    const totalWealth = walletBalance + bankBalance;
    const creditScore = bank.creditScore || 600;
    const creditIndicator = getCreditScoreIndicator(creditScore);

    const embed = new EmbedBuilder()
        .setTitle(`${ANIMATED_EMOJIS.SAFETY_JIM} Vexium Banking System`)
        .setDescription(getSuccessMessage(`Welcome back, ${interaction.user.username}!`))
        .setColor(COLORS.VEX_BLUE)
        .setThumbnail('https://cdn-icons-png.flaticon.com/512/1995/1995566.png')
        .addFields([
            {
                name: `${ANIMATED_EMOJIS.COIN} Account Summary`,
                value: `${ANIMATED_EMOJIS.GAME_MONEY} **Wallet:** ${walletBalance.toLocaleString()} VEX\n` +
                       `${ANIMATED_EMOJIS.MONEYBAG} **Bank:** ${bankBalance.toLocaleString()} VEX\n` +
                       `${ANIMATED_EMOJIS.DIAMOND} **Total Wealth:** ${totalWealth.toLocaleString()} VEX`,
                inline: true
            },
            {
                name: `${creditIndicator} Credit Score`,
                value: `**Score:** ${creditScore}/850\n` +
                       `**Rating:** ${getCreditRating(creditScore)}\n` +
                       createProgressBar(creditScore, 850, 8),
                inline: true
            },
            {
                name: `${ANIMATED_EMOJIS.INTEREST_ICON} Interest Rate`,
                value: `**Annual:** 5.0%\n**Daily:** 0.0137%\n**Status:** ${ANIMATED_EMOJIS.SPARKLES} Active`,
                inline: false
            }
        ])
        .setFooter({ text: `Account #${bank.accountNumber} • Choose an option below` })
        .setTimestamp();

    // Create navigation buttons
    const row1 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_account_overview')
                .setLabel('Account Overview')
                .setEmoji(ANIMATED_EMOJIS.COIN)
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('bank_deposits_withdrawals')
                .setLabel('Deposits/Withdrawals')
                .setEmoji(ANIMATED_EMOJIS.TRANSFER_ARROW)
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('bank_loans_menu')
                .setLabel('Loans')
                .setEmoji(ANIMATED_EMOJIS.LOAN_ICON)
                .setStyle(ButtonStyle.Primary)
        );

    const row2 = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_credit_score')
                .setLabel('Credit Score')
                .setEmoji(creditIndicator)
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('bank_interest_rates')
                .setLabel('Interest Rates')
                .setEmoji(ANIMATED_EMOJIS.INTEREST_ICON)
                .setStyle(ButtonStyle.Secondary),
            new ButtonBuilder()
                .setCustomId('bank_transaction_history')
                .setLabel('Transaction History')
                .setEmoji(ANIMATED_EMOJIS.HISTORY_ICON)
                .setStyle(ButtonStyle.Secondary)
        );

    await interaction.editReply({
        content: null,
        embeds: [embed],
        components: [row1, row2]
    });
}

async function showAccountOverview(interaction) {
    const userId = interaction.user.id;
    
    let user = await storage.getUserByDiscordId(userId);
    if (!user) {
        user = await storage.createUser({
            discordId: userId,
            username: interaction.user.username,
            discriminator: interaction.user.discriminator,
            isVerified: false
        });
    }

    let wallet = await storage.getWallet(user.id);
    let bank = await storage.getBankingAccount(user.id);
    const loans = await storage.getUserLoans(user.id);
    const activeLoans = loans.filter(l => l.status === 'approved' || l.status === 'active');
    const totalLoanAmount = activeLoans.reduce((sum, loan) => sum + parseFloat(loan.amount), 0);
    const totalPaid = activeLoans.reduce((sum, loan) => sum + parseFloat(loan.amountPaid || 0), 0);

    const embed = new EmbedBuilder()
        .setTitle(`${ANIMATED_EMOJIS.PIXEL_COIN} Detailed Account Overview`)
        .setDescription(`${ANIMATED_EMOJIS.SPARKLES} Complete financial summary for ${interaction.user.username}`)
        .setColor(COLORS.VEX_PURPLE)
        .setThumbnail(interaction.user.displayAvatarURL())
        .addFields([
            {
                name: `${ANIMATED_EMOJIS.COIN_SPIN} Assets`,
                value: `${ANIMATED_EMOJIS.GAME_MONEY} **Wallet Balance:** ${parseFloat(wallet?.balance || 0).toLocaleString()} VEX\n` +
                       `${ANIMATED_EMOJIS.MONEYBAG} **Bank Balance:** ${parseFloat(bank?.balance || 0).toLocaleString()} VEX\n` +
                       `${ANIMATED_EMOJIS.DIAMOND} **Net Worth:** ${(parseFloat(wallet?.balance || 0) + parseFloat(bank?.balance || 0) - totalLoanAmount).toLocaleString()} VEX`,
                inline: false
            },
            {
                name: `${ANIMATED_EMOJIS.LOAN_ICON} Liabilities`,
                value: activeLoans.length > 0 ? 
                    `**Active Loans:** ${activeLoans.length}\n` +
                    `**Total Owed:** ${totalLoanAmount.toLocaleString()} VEX\n` +
                    `**Amount Paid:** ${totalPaid.toLocaleString()} VEX\n` +
                    `**Progress:** ${createProgressBar(totalPaid, totalLoanAmount, 10)}`
                    : '*No active loans*',
                inline: false
            },
            {
                name: `${ANIMATED_EMOJIS.INTEREST_ICON} Daily Earnings`,
                value: `**Bank Interest:** ${Math.floor(parseFloat(bank?.balance || 0) * 0.000137).toLocaleString()} VEX/day\n` +
                       `**Annual Projection:** ${Math.floor(parseFloat(bank?.balance || 0) * 0.05).toLocaleString()} VEX/year`,
                inline: true
            },
            {
                name: `${getCreditScoreIndicator(bank?.creditScore || 600)} Credit Health`,
                value: `**Score:** ${bank?.creditScore || 600}/850\n` +
                       `**Rating:** ${getCreditRating(bank?.creditScore || 600)}\n` +
                       `**Loan Capacity:** ${calculateLoanCapacity(bank?.creditScore || 600).toLocaleString()} VEX`,
                inline: true
            }
        ])
        .setFooter({ text: `Account #${bank?.accountNumber} • Last updated` })
        .setTimestamp();

    const backButton = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_main_menu')
                .setLabel('Back to Main Menu')
                .setEmoji('🔙')
                .setStyle(ButtonStyle.Secondary)
        );

    await interaction.editReply({
        embeds: [embed],
        components: [backButton]
    });
}

async function showDepositsWithdrawalsMenu(interaction) {
    const userId = interaction.user.id;
    
    let user = await storage.getUserByDiscordId(userId);
    let wallet = await storage.getWallet(user.id);
    let bank = await storage.getBankingAccount(user.id);

    const walletBalance = parseFloat(wallet?.balance || 0);
    const bankBalance = parseFloat(bank?.balance || 0);
    const dailyLimit = Math.floor(bankBalance * 0.35);

    const embed = new EmbedBuilder()
        .setTitle(`${ANIMATED_EMOJIS.TRANSFER_ARROW} Deposits & Withdrawals`)
        .setDescription(`${ANIMATED_EMOJIS.LOADING} Manage your funds between wallet and bank`)
        .setColor(COLORS.VEX_GREEN)
        .addFields([
            {
                name: `${ANIMATED_EMOJIS.DEPOSIT_ARROW} Deposit Options`,
                value: `${ANIMATED_EMOJIS.COIN} **Available to Deposit:** ${walletBalance.toLocaleString()} VEX\n` +
                       `📝 **Min Deposit:** 1 VEX\n` +
                       `📊 **Max Bank Balance:** 10,000,000 VEX\n` +
                       `${ANIMATED_EMOJIS.SPARKLES} **Benefit:** Earn 5% annual interest`,
                inline: true
            },
            {
                name: `${ANIMATED_EMOJIS.WITHDRAW_ARROW} Withdrawal Options`,
                value: `${ANIMATED_EMOJIS.MONEYBAG} **Available to Withdraw:** ${bankBalance.toLocaleString()} VEX\n` +
                       `⚠️ **Daily Limit:** ${dailyLimit.toLocaleString()} VEX (35%)\n` +
                       `💸 **Excess Tax:** 3.5% on amounts over limit\n` +
                       `${ANIMATED_EMOJIS.FIREWORKS} **Instant Transfer:** Yes`,
                inline: true
            }
        ])
        .setFooter({ text: 'Choose an action below' });

    const actionButtons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_deposit_action')
                .setLabel('Make Deposit')
                .setEmoji(ANIMATED_EMOJIS.DEPOSIT_ARROW)
                .setStyle(ButtonStyle.Success)
                .setDisabled(walletBalance <= 0),
            new ButtonBuilder()
                .setCustomId('bank_withdraw_action')
                .setLabel('Make Withdrawal')
                .setEmoji(ANIMATED_EMOJIS.WITHDRAW_ARROW)
                .setStyle(ButtonStyle.Danger)
                .setDisabled(bankBalance <= 0)
        );

    const backButton = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_main_menu')
                .setLabel('Back to Main Menu')
                .setEmoji('🔙')
                .setStyle(ButtonStyle.Secondary)
        );

    await interaction.editReply({
        embeds: [embed],
        components: [actionButtons, backButton]
    });
}

async function showLoansMenu(interaction) {
    const userId = interaction.user.id;
    
    let user = await storage.getUserByDiscordId(userId);
    let bank = await storage.getBankingAccount(user.id);
    const loans = await storage.getUserLoans(user.id);
    const activeLoans = loans.filter(l => l.status === 'approved' || l.status === 'active');
    
    const creditScore = bank?.creditScore || 600;
    const loanCapacity = calculateLoanCapacity(creditScore);
    const canGetLoan = creditScore >= 500 && activeLoans.length < 3;

    const embed = new EmbedBuilder()
        .setTitle(`${ANIMATED_EMOJIS.LOAN_ICON} Loan Management Center`)
        .setDescription(`${ANIMATED_EMOJIS.COIN_SPIN} Access loans based on your credit score`)
        .setColor(COLORS.VEX_YELLOW);

    if (activeLoans.length > 0) {
        const loanDetails = activeLoans.map(loan => {
            const remaining = parseFloat(loan.amount) - parseFloat(loan.amountPaid || 0);
            const progress = createProgressBar(parseFloat(loan.amountPaid || 0), parseFloat(loan.amount), 8);
            const dueDate = loan.dueDate ? new Date(loan.dueDate) : null;
            const daysLeft = dueDate ? Math.floor((dueDate - Date.now()) / (1000 * 60 * 60 * 24)) : 'N/A';
            
            return `**Loan #${loan.id}**\n` +
                   `${ANIMATED_EMOJIS.GAME_MONEY} Amount: ${parseFloat(loan.amount).toLocaleString()} VEX\n` +
                   `💳 Remaining: ${remaining.toLocaleString()} VEX\n` +
                   `📊 Progress: ${progress}\n` +
                   `⏰ Due in: ${daysLeft} days\n`;
        }).join('\n');

        embed.addFields([{
            name: `${ANIMATED_EMOJIS.SPARKLES} Active Loans`,
            value: loanDetails,
            inline: false
        }]);
    } else {
        embed.addFields([{
            name: `${ANIMATED_EMOJIS.SPARKLES} No Active Loans`,
            value: 'You currently have no outstanding loans.',
            inline: false
        }]);
    }

    embed.addFields([
        {
            name: `${getCreditScoreIndicator(creditScore)} Loan Eligibility`,
            value: `**Credit Score:** ${creditScore}/850\n` +
                   `**Max Loan Amount:** ${loanCapacity.toLocaleString()} VEX\n` +
                   `**Interest Rate:** ${calculateLoanInterestRate(creditScore)}% APR\n` +
                   `**Status:** ${canGetLoan ? '✅ Eligible' : '❌ Not Eligible'}`,
            inline: true
        },
        {
            name: `${ANIMATED_EMOJIS.CALCULATOR_ICON} Loan Terms`,
            value: `**Min Amount:** 100 VEX\n` +
                   `**Max Term:** 60 days\n` +
                   `**Early Repayment:** No penalty\n` +
                   `**Max Active Loans:** 3`,
            inline: true
        }
    ]);

    const actionButtons = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_get_loan')
                .setLabel('Apply for Loan')
                .setEmoji(ANIMATED_EMOJIS.LOAN_ICON)
                .setStyle(ButtonStyle.Success)
                .setDisabled(!canGetLoan),
            new ButtonBuilder()
                .setCustomId('bank_pay_loan')
                .setLabel('Make Payment')
                .setEmoji('💳')
                .setStyle(ButtonStyle.Primary)
                .setDisabled(activeLoans.length === 0)
        );

    const backButton = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_main_menu')
                .setLabel('Back to Main Menu')
                .setEmoji('🔙')
                .setStyle(ButtonStyle.Secondary)
        );

    await interaction.editReply({
        embeds: [embed],
        components: [actionButtons, backButton]
    });
}

async function showCreditScore(interaction) {
    const userId = interaction.user.id;
    
    let user = await storage.getUserByDiscordId(userId);
    let bank = await storage.getBankingAccount(user.id);
    const creditScore = bank?.creditScore || 600;
    const creditIndicator = getCreditScoreIndicator(creditScore);
    const creditRating = getCreditRating(creditScore);

    const embed = new EmbedBuilder()
        .setTitle(`${creditIndicator} Your Credit Score`)
        .setDescription(`${ANIMATED_EMOJIS.SPARKLES} Detailed credit analysis and improvement tips`)
        .setColor(getCreditColor(creditScore))
        .addFields([
            {
                name: `${ANIMATED_EMOJIS.COIN_SPIN} Credit Score Breakdown`,
                value: `**Current Score:** ${creditScore}/850\n` +
                       `**Rating:** ${creditRating}\n` +
                       `**Percentile:** Top ${calculatePercentile(creditScore)}%\n` +
                       `**Progress:** ${createProgressBar(creditScore, 850, 15)}`,
                inline: false
            },
            {
                name: `${ANIMATED_EMOJIS.DIAMOND} Benefits at Your Score`,
                value: getCreditBenefits(creditScore),
                inline: true
            },
            {
                name: `${ANIMATED_EMOJIS.LOADING} How to Improve`,
                value: `• Maintain higher bank balances\n` +
                       `• Make timely loan payments\n` +
                       `• Use banking features regularly\n` +
                       `• Avoid overdrafts and defaults\n` +
                       `• Build transaction history`,
                inline: true
            },
            {
                name: `${ANIMATED_EMOJIS.INTEREST_ICON} Score Impact`,
                value: `**Loan Capacity:** ${calculateLoanCapacity(creditScore).toLocaleString()} VEX\n` +
                       `**Interest Rate:** ${calculateLoanInterestRate(creditScore)}% APR\n` +
                       `**Next Tier:** ${850 - creditScore} points needed`,
                inline: false
            }
        ])
        .setFooter({ text: 'Credit scores update daily based on your banking activity' });

    const backButton = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_main_menu')
                .setLabel('Back to Main Menu')
                .setEmoji('🔙')
                .setStyle(ButtonStyle.Secondary)
        );

    await interaction.editReply({
        embeds: [embed],
        components: [backButton]
    });
}

async function showInterestRates(interaction) {
    const embed = new EmbedBuilder()
        .setTitle(`${ANIMATED_EMOJIS.INTEREST_ICON} Interest Rates & Terms`)
        .setDescription(`${ANIMATED_EMOJIS.FIREWORKS} Current banking rates and compound interest details`)
        .setColor(COLORS.VEX_GOLD)
        .addFields([
            {
                name: `${ANIMATED_EMOJIS.MONEYBAG} Savings Interest Rates`,
                value: `${ANIMATED_EMOJIS.COIN} **Base Rate:** 5.0% Annual (0.0137% Daily)\n` +
                       `${ANIMATED_EMOJIS.PIXEL_COIN} **Compounding:** Daily at 00:00 UTC\n` +
                       `${ANIMATED_EMOJIS.DIAMOND} **VIP Rate (10M+ Balance):** 6.0% Annual\n` +
                       `${ANIMATED_EMOJIS.SPARKLES} **Calculation:** Balance × Daily Rate`,
                inline: false
            },
            {
                name: `${ANIMATED_EMOJIS.LOAN_ICON} Loan Interest Rates`,
                value: `${ANIMATED_EMOJIS.CREDIT_EXCELLENT} **Excellent (750+):** 8% APR\n` +
                       `${ANIMATED_EMOJIS.CREDIT_GOOD} **Good (650-749):** 12% APR\n` +
                       `${ANIMATED_EMOJIS.CREDIT_FAIR} **Fair (550-649):** 16% APR\n` +
                       `${ANIMATED_EMOJIS.CREDIT_POOR} **Poor (Below 550):** 20% APR`,
                inline: true
            },
            {
                name: `${ANIMATED_EMOJIS.CALCULATOR_ICON} Interest Calculator`,
                value: `Example with 10,000 VEX:\n` +
                       `• Daily: +137 VEX\n` +
                       `• Weekly: +966 VEX\n` +
                       `• Monthly: +4,219 VEX\n` +
                       `• Yearly: +51,161 VEX`,
                inline: true
            },
            {
                name: `${ANIMATED_EMOJIS.GAME_MONEY} Maximizing Returns`,
                value: `• ${ANIMATED_EMOJIS.SPARKLES} Deposit early in the day for full daily interest\n` +
                       `• ${ANIMATED_EMOJIS.COIN_SPIN} Compound interest grows exponentially over time\n` +
                       `• ${ANIMATED_EMOJIS.DIAMOND} Higher balances unlock better rates\n` +
                       `• ${ANIMATED_EMOJIS.FIREWORKS} Regular deposits boost credit score`,
                inline: false
            }
        ])
        .setFooter({ text: 'Interest is calculated and credited automatically every day' });

    const backButton = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_main_menu')
                .setLabel('Back to Main Menu')
                .setEmoji('🔙')
                .setStyle(ButtonStyle.Secondary)
        );

    await interaction.editReply({
        embeds: [embed],
        components: [backButton]
    });
}

async function showTransactionHistory(interaction) {
    const userId = interaction.user.id;
    
    let user = await storage.getUserByDiscordId(userId);
    const transactions = await storage.getUserTransactions(user.id, 10);

    const embed = new EmbedBuilder()
        .setTitle(`${ANIMATED_EMOJIS.HISTORY_ICON} Transaction History`)
        .setDescription(`${ANIMATED_EMOJIS.SPARKLES} Your recent banking activity`)
        .setColor(COLORS.VEX_PURPLE);

    if (transactions && transactions.length > 0) {
        const transactionList = transactions.map(tx => {
            const amount = parseFloat(tx.amount || 0);
            const type = tx.type || tx.transactionType || 'transfer';
            const emoji = getTransactionEmoji(type);
            const direction = tx.fromUserId === user.id ? '⬆️' : '⬇️';
            const amountDisplay = tx.fromUserId === user.id ? 
                `-${amount.toLocaleString()}` : `+${amount.toLocaleString()}`;
            const date = new Date(tx.createdAt || tx.timestamp).toLocaleDateString();
            
            return `${emoji} ${direction} **${amountDisplay} VEX** - ${type}\n` +
                   `   ${ANIMATED_EMOJIS.LOADING} *${date}*`;
        }).join('\n\n');

        embed.addFields([{
            name: `${ANIMATED_EMOJIS.COIN_SPIN} Recent Transactions`,
            value: transactionList.substring(0, 1024),
            inline: false
        }]);
    } else {
        embed.addFields([{
            name: `${ANIMATED_EMOJIS.COIN_SPIN} No Transactions Yet`,
            value: `Start your banking journey:\n` +
                   `• Use \`/daily\` to claim daily rewards\n` +
                   `• Use \`/deposit\` to add funds to your bank\n` +
                   `• Use \`/work\` to earn VEX`,
            inline: false
        }]);
    }

    const backButton = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('bank_main_menu')
                .setLabel('Back to Main Menu')
                .setEmoji('🔙')
                .setStyle(ButtonStyle.Secondary)
        );

    await interaction.editReply({
        embeds: [embed],
        components: [backButton]
    });
}

// Helper functions
function getCreditRating(score) {
    if (score >= 800) return 'Exceptional';
    if (score >= 750) return 'Excellent';
    if (score >= 700) return 'Very Good';
    if (score >= 650) return 'Good';
    if (score >= 600) return 'Fair';
    if (score >= 550) return 'Poor';
    return 'Very Poor';
}

function getCreditColor(score) {
    if (score >= 750) return COLORS.VEX_GREEN;
    if (score >= 650) return COLORS.VEX_YELLOW;
    if (score >= 550) return COLORS.VEX_ORANGE;
    return COLORS.ERROR;
}

function calculateLoanCapacity(creditScore) {
    if (creditScore >= 800) return 1000000;
    if (creditScore >= 750) return 500000;
    if (creditScore >= 700) return 250000;
    if (creditScore >= 650) return 100000;
    if (creditScore >= 600) return 50000;
    if (creditScore >= 550) return 25000;
    if (creditScore >= 500) return 10000;
    return 0;
}

function calculateLoanInterestRate(creditScore) {
    if (creditScore >= 750) return 8;
    if (creditScore >= 650) return 12;
    if (creditScore >= 550) return 16;
    return 20;
}

function calculatePercentile(creditScore) {
    if (creditScore >= 800) return 1;
    if (creditScore >= 750) return 5;
    if (creditScore >= 700) return 15;
    if (creditScore >= 650) return 30;
    if (creditScore >= 600) return 50;
    if (creditScore >= 550) return 70;
    return 90;
}

function getCreditBenefits(creditScore) {
    if (creditScore >= 750) {
        return `✅ Maximum loan amounts\n✅ Lowest interest rates\n✅ Priority support\n✅ VIP status`;
    } else if (creditScore >= 650) {
        return `✅ Good loan amounts\n✅ Competitive rates\n✅ Standard features\n⏳ Working towards VIP`;
    } else if (creditScore >= 550) {
        return `✅ Basic loan access\n⚠️ Higher interest rates\n⏳ Limited loan amounts\n📈 Room to improve`;
    } else {
        return `❌ Limited loan access\n❌ High interest rates\n⚠️ Low loan amounts\n📈 Focus on building credit`;
    }
}

function getTransactionEmoji(type) {
    const emojiMap = {
        deposit: ANIMATED_EMOJIS.DEPOSIT_ARROW,
        withdrawal: ANIMATED_EMOJIS.WITHDRAW_ARROW,
        transfer: ANIMATED_EMOJIS.TRANSFER_ARROW,
        loan: ANIMATED_EMOJIS.LOAN_ICON,
        interest: ANIMATED_EMOJIS.INTEREST_ICON,
        purchase: '🛒',
        sale: '💵',
        reward: '🎁',
        daily: '🎁',
        work: '💼'
    };
    return emojiMap[type?.toLowerCase()] || '💳';
}

// Modal functions (same as before but with animated emojis in titles)
async function showDepositModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('bank_deposit_modal')
        .setTitle(`${ANIMATED_EMOJIS.DEPOSIT_ARROW} Deposit Funds`);

    const amountInput = new TextInputBuilder()
        .setCustomId('deposit_amount')
        .setLabel('Amount to Deposit (VEX)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter amount (e.g., 1000 or "all")')
        .setRequired(true)
        .setMaxLength(50);

    const row = new ActionRowBuilder().addComponents(amountInput);
    modal.addComponents(row);
    await interaction.showModal(modal);
}

async function showWithdrawModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('bank_withdraw_modal')
        .setTitle(`${ANIMATED_EMOJIS.WITHDRAW_ARROW} Withdraw Funds`);

    const amountInput = new TextInputBuilder()
        .setCustomId('withdraw_amount')
        .setLabel('Amount to Withdraw (VEX)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter amount (e.g., 1000 or "all")')
        .setRequired(true)
        .setMaxLength(50);

    const row = new ActionRowBuilder().addComponents(amountInput);
    modal.addComponents(row);
    await interaction.showModal(modal);
}

async function showLoanModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('bank_loan_modal')
        .setTitle(`${ANIMATED_EMOJIS.LOAN_ICON} Apply for Loan`);

    const amountInput = new TextInputBuilder()
        .setCustomId('loan_amount')
        .setLabel('Loan Amount (VEX)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter loan amount (e.g., 5000)')
        .setRequired(true)
        .setMaxLength(50);

    const termInput = new TextInputBuilder()
        .setCustomId('loan_term')
        .setLabel('Loan Term (Days)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter term: 7, 14, 30, or 60 days')
        .setRequired(true)
        .setMaxLength(10);

    const row1 = new ActionRowBuilder().addComponents(amountInput);
    const row2 = new ActionRowBuilder().addComponents(termInput);
    modal.addComponents(row1, row2);
    await interaction.showModal(modal);
}

async function showPayLoanModal(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('bank_pay_loan_modal')
        .setTitle('💳 Pay Loan');

    const loanIdInput = new TextInputBuilder()
        .setCustomId('loan_id')
        .setLabel('Loan ID')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter loan ID to pay')
        .setRequired(true)
        .setMaxLength(10);

    const amountInput = new TextInputBuilder()
        .setCustomId('payment_amount')
        .setLabel('Payment Amount (VEX)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter payment amount or "all"')
        .setRequired(true)
        .setMaxLength(50);

    const row1 = new ActionRowBuilder().addComponents(loanIdInput);
    const row2 = new ActionRowBuilder().addComponents(amountInput);
    modal.addComponents(row1, row2);
    await interaction.showModal(modal);
}