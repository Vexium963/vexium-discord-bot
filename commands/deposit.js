const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { COLORS, EMOJIS, ECONOMY_CONSTANTS } = require('../utils/constants');
const ValidationUtils = require('../utils/validation');
const EconomyUtils = require('../utils/economy');
const SafeInteractionHandler = require('../utils/safeInteraction');
const { storage } = require('../server/storage.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('deposit')
        .setDescription('Deposit VXM into your bank account to earn interest')
        .addIntegerOption(option =>
            option.setName('amount')
                .setDescription('Amount to deposit (or use ,dep all for maximum)')
                .setRequired(true)
                .setMinValue(1)
                .setMaxValue(10000000))
        .addStringOption(option =>
            option.setName('term')
                .setDescription('Deposit term (affects interest rate)')
                .setRequired(false)
                .addChoices(
                    { name: '💫 Standard (5.0% annual)', value: 'none' },
                    { name: '📅 1 Week (5.5% annual)', value: '1week' },
                    { name: '🗓️ 1 Month (6.0% annual)', value: '1month' },
                    { name: '🏆 3 Months (7.0% annual)', value: '3months' },
                    { name: '👑 6 Months (8.0% annual)', value: '6months' }
                )),

    async execute(interaction) {
        const userId = interaction.user.id;
        const amount = interaction.options.getInteger('amount');
        const term = interaction.options.getString('term') || 'none';
        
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

            const walletBalance = parseFloat(wallet.balance);
            const bankBalance = parseFloat(bankAccount.balance);
            
            // Validate amount
            ValidationUtils.validateAmount(amount, 1, 10000000);
            
            // Check if user has sufficient funds
            if (walletBalance < amount) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    embeds: [{
                        title: '💸 Insufficient Funds',
                        description: `You need ${EMOJIS.VEX} ${amount.toLocaleString()} VXM but only have ${EMOJIS.VEX} ${walletBalance.toLocaleString()} VXM in your wallet.`,
                        color: COLORS.ERROR
                    }],
                    flags: 64
                });
            }
            
            // Check bank deposit limits
            try {
                ValidationUtils.validateBankDeposit(amount, bankBalance, ECONOMY_CONSTANTS.MAX_BANK_BALANCE);
            } catch (error) {
                return await SafeInteractionHandler.safeReply(interaction, {
                    embeds: [{
                        title: '🏦 Bank Limit Exceeded',
                        description: error.message,
                        fields: [{
                            name: '💰 Current Bank Balance',
                            value: `${EMOJIS.VEX} ${bankBalance.toLocaleString()} VXM`,
                            inline: true
                        }],
                        color: COLORS.ERROR
                    }],
                    flags: 64
                });
            }
            
            // Calculate interest rate and term duration
            const termData = getBankTermData(term);
            const dailyInterestRate = termData.rate;
            
            // Generate deposit ID
            const depositId = generateDepositId();
            
            // Update balances
            const newWalletBalance = walletBalance - amount;
            const newBankBalance = bankBalance + amount;
            
            await storage.updateWallet(user.id, {
                balance: newWalletBalance.toString()
            });
            
            await storage.updateBankingAccount(user.id, {
                balance: newBankBalance.toString()
            });
            
            const embed = new EmbedBuilder()
                .setTitle('🏦 Deposit Successful!')
                .setDescription('Your VXM has been safely deposited into your bank account!')
                .addFields([
                    {
                        name: '💰 Deposit Details',
                        value: `**Amount:** ${EMOJIS.VEX} ${amount.toLocaleString()} VXM\n` +
                               `**Interest Rate:** ${(dailyInterestRate * 100).toFixed(1)}% annual\n` +
                               `**Term:** ${termData.name}\n` +
                               `**Deposit ID:** \`${depositId}\``,
                        inline: true
                    },
                    {
                        name: '📊 Interest Projection',
                        value: getInterestProjection(amount, dailyInterestRate, termData.duration),
                        inline: true
                    },
                    {
                        name: '💳 Updated Balances',
                        value: `**Wallet:** ${EMOJIS.VEX} ${newWalletBalance.toLocaleString()} VXM\n` +
                               `**Bank:** ${EMOJIS.BANK} ${newBankBalance.toLocaleString()} VXM\n` +
                               `**Total Value:** ${EMOJIS.VEX} ${(newWalletBalance + newBankBalance).toLocaleString()} VXM`,
                        inline: false
                    }
                ])
                .setColor(COLORS.SUCCESS)
                .setThumbnail('https://cdn-icons-png.flaticon.com/512/2830/2830284.png')
                .setTimestamp();
                
            // Add maturity information for term deposits
            if (termData.duration) {
                const maturityDate = Date.now() + termData.duration;
                embed.addFields([{
                    name: '⏰ Term Information',
                    value: `**Duration:** ${Math.floor(termData.duration / (24 * 60 * 60 * 1000))} days\n` +
                           `**Matures:** <t:${Math.floor(maturityDate/1000)}:F>\n` +
                           `**Early Withdrawal:** Available with penalty`,
                    inline: false
                }]);
            }
            
            // Add benefits of the chosen term
            embed.addFields([{
                name: '✨ Term Benefits',
                value: termData.benefits,
                inline: false
            }]);
            
            embed.setFooter({ text: 'Interest is calculated and compounded automatically' });
            
            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
            
        } catch (error) {
            console.error('Error in deposit command:', error);
            await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ An error occurred while processing your deposit.',
                flags: 64
            });
        }
    },
};

function getBankTermData(term) {
    const terms = {
        none: {
            name: 'Standard Account',
            rate: 0.05, // 5% annual
            duration: null,
            benefits: '• Withdraw anytime without penalty\n• Standard 5% annual interest\n• Full liquidity and flexibility'
        },
        '1week': {
            name: '1 Week Term',
            rate: 0.055, // 5.5% annual
            duration: 7 * 24 * 60 * 60 * 1000,
            benefits: '• 5.5% annual interest (10% higher)\n• Early withdrawal available with 2% penalty\n• Short-term commitment bonus'
        },
        '1month': {
            name: '1 Month Term',
            rate: 0.06, // 6% annual
            duration: 30 * 24 * 60 * 60 * 1000,
            benefits: '• 6.0% annual interest (20% higher)\n• Early withdrawal available with 3% penalty\n• Medium-term investment returns'
        },
        '3months': {
            name: '3 Month Term',
            rate: 0.07, // 7% annual
            duration: 90 * 24 * 60 * 60 * 1000,
            benefits: '• 7.0% annual interest (40% higher)\n• Early withdrawal available with 5% penalty\n• Serious investment commitment'
        },
        '6months': {
            name: '6 Month Term',
            rate: 0.08, // 8% annual
            duration: 180 * 24 * 60 * 60 * 1000,
            benefits: '• 8.0% annual interest (60% higher)\n• Early withdrawal available with 8% penalty\n• Maximum returns for long-term savers'
        }
    };
    
    return terms[term] || terms.none;
}

function getInterestProjection(amount, annualRate, duration) {
    const days = duration ? Math.floor(duration / (24 * 60 * 60 * 1000)) : 365;
    const dailyRate = annualRate / 365;
    
    let projectedAmount = amount;
    for (let i = 0; i < days; i++) {
        projectedAmount *= (1 + dailyRate);
    }
    
    const totalInterest = projectedAmount - amount;
    const projectionLabel = duration ? `At maturity (${days} days)` : `After 1 year`;
    
    return `**${projectionLabel}:**\n` +
           `Principal: ${EMOJIS.VEX} ${amount.toLocaleString()} VXM\n` +
           `Interest: ${EMOJIS.VEX} ${Math.floor(totalInterest).toLocaleString()} VXM\n` +
           `Total: ${EMOJIS.VEX} ${Math.floor(projectedAmount).toLocaleString()} VXM`;
}

function generateDepositId() {
    return 'DEP' + Math.random().toString(36).substr(2, 8).toUpperCase();
}