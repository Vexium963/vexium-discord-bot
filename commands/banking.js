const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const { calculateInterest, calculateMonthlyPayment, calculateCreditScore } = require('../utils/calculations');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('banking')
        .setDescription('Banking system commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('account')
                .setDescription('View your banking account information')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('deposit')
                .setDescription('Deposit Vexium into your bank account')
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Amount to deposit')
                        .setRequired(true)
                        .setMinValue(0.01)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('withdraw')
                .setDescription('Withdraw Vexium from your bank account')
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Amount to withdraw')
                        .setRequired(true)
                        .setMinValue(0.01)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('loan')
                .setDescription('Apply for a loan')
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Loan amount')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option.setName('term')
                        .setDescription('Loan term in days')
                        .setRequired(true)
                        .setMinValue(30)
                        .setMaxValue(365)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('repay')
                .setDescription('Repay a loan')
                .addIntegerOption(option =>
                    option.setName('loan_id')
                        .setDescription('Loan ID')
                        .setRequired(true)
                )
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Amount to repay')
                        .setRequired(true)
                        .setMinValue(0.01)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('invest')
                .setDescription('Make an investment')
                .addStringOption(option =>
                    option.setName('type')
                        .setDescription('Investment type')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Savings Bond', value: 'savings_bond' },
                            { name: 'Stock Fund', value: 'stock_fund' },
                            { name: 'Crypto Fund', value: 'crypto_fund' },
                            { name: 'Real Estate', value: 'real_estate' },
                            { name: 'High Risk', value: 'high_risk' }
                        )
                )
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Investment amount')
                        .setRequired(true)
                        .setMinValue(10)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('investments')
                .setDescription('View your active investments')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('loans')
                .setDescription('View your active loans')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('stake')
                .setDescription('Stake Vexium for rewards')
                .addNumberOption(option =>
                    option.setName('amount')
                        .setDescription('Amount to stake')
                        .setRequired(true)
                        .setMinValue(1)
                )
                .addIntegerOption(option =>
                    option.setName('duration')
                        .setDescription('Staking duration in days')
                        .setRequired(true)
                        .addChoices(
                            { name: '30 days (5% APY)', value: 30 },
                            { name: '90 days (7% APY)', value: 90 },
                            { name: '180 days (10% APY)', value: 180 },
                            { name: '365 days (15% APY)', value: 365 }
                        )
                )
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();

        // Check if user exists, create if not
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }

        // Check if economy is enabled
        const server = await storage.getServer(interaction.guild.id);
        if (!server?.economyEnabled) {
            return await interaction.reply({
                content: '❌ Economy system is not enabled on this server.',
                ephemeral: true
            });
        }

        // Check if user has a wallet
        const wallet = await storage.getWallet(user.id);
        if (!wallet) {
            return await interaction.reply({
                content: '❌ You need to create a wallet first. Please create a verification ticket.',
                ephemeral: true
            });
        }

        // Check if user has linked wallet for real token operations
        if (!wallet.isLinked && (subcommand === 'deposit' || subcommand === 'withdraw' || subcommand === 'loan' || subcommand === 'repay' || subcommand === 'invest' || subcommand === 'stake')) {
            return await interaction.reply({
                content: '❌ You need to link your Phantom wallet first to use banking services. Use `,linkwallet` to get started.',
                ephemeral: true
            });
        }

        const tokenManager = interaction.client.tokenManager;

        switch (subcommand) {
            case 'account':
                let bankAccount = await storage.getBankingAccount(user.id);
                
                if (!bankAccount) {
                    // Create banking account
                    const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
                    bankAccount = await storage.createBankingAccount({
                        userId: user.id,
                        accountNumber,
                        balance: '0',
                        interestRate: '0.05',
                        creditScore: 600
                    });
                }

                // Get real token balance
                const tokenBalance = await tokenManager.getBalance(interaction.user.id);
                const walletBalance = tokenBalance.success ? tokenBalance.balance : 0;

                const accountEmbed = new EmbedBuilder()
                    .setTitle('🏦 Banking Account')
                    .setDescription(`Account holder: ${interaction.user.username}`)
                    .addFields(
                        { name: 'Account Number', value: bankAccount.accountNumber, inline: true },
                        { name: 'Bank Balance', value: `${bankAccount.balance} Vexium`, inline: true },
                        { name: 'Wallet Balance', value: `${walletBalance.toFixed(2)} Vexium`, inline: true },
                        { name: 'Interest Rate', value: `${(parseFloat(bankAccount.interestRate) * 100).toFixed(2)}%`, inline: true },
                        { name: 'Credit Score', value: bankAccount.creditScore.toString(), inline: true },
                        { name: 'Account Status', value: bankAccount.isActive ? '✅ Active' : '❌ Inactive', inline: true }
                    )
                    .setColor('#0099ff')
                    .setThumbnail(interaction.user.displayAvatarURL())
                    .setTimestamp();

                await interaction.reply({ embeds: [accountEmbed], ephemeral: true });
                break;

            case 'deposit':
                const depositAmount = interaction.options.getNumber('amount');
                
                // Check if user has enough balance
                const balanceCheck = await tokenManager.hasBalance(interaction.user.id, depositAmount);
                if (!balanceCheck.success || !balanceCheck.hasBalance) {
                    return await interaction.reply({
                        content: `❌ Insufficient balance. You need ${depositAmount} Vexium but only have ${balanceCheck.currentBalance?.toFixed(2) || 0} Vexium.`,
                        ephemeral: true
                    });
                }

                let depositAccount = await storage.getBankingAccount(user.id);
                if (!depositAccount) {
                    const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
                    depositAccount = await storage.createBankingAccount({
                        userId: user.id,
                        accountNumber,
                        balance: '0',
                        interestRate: '0.05',
                        creditScore: 600
                    });
                }

                // Remove tokens from wallet (bank deposit)
                const removal = await tokenManager.removeTokens(
                    interaction.user.id,
                    depositAmount,
                    'Bank deposit',
                    'bank_deposit'
                );

                if (!removal.success) {
                    return await interaction.reply({
                        content: `❌ Deposit failed: ${removal.error}`,
                        ephemeral: true
                    });
                }

                // Update bank account balance
                const newBankBalanceDeposit = parseFloat(depositAccount.balance) + depositAmount;
                await storage.updateBankingAccount(user.id, {
                    balance: newBankBalanceDeposit.toString()
                });

                const depositEmbed = new EmbedBuilder()
                    .setTitle('💰 Deposit Successful')
                    .setDescription(`You have deposited ${depositAmount} Vexium into your bank account.`)
                    .addFields(
                        { name: 'Wallet Balance', value: `${removal.newBalance.toFixed(2)} Vexium`, inline: true },
                        { name: 'Bank Balance', value: `${newBankBalanceDeposit.toFixed(2)} Vexium`, inline: true }
                    )
                    .setColor('#00ff00')
                    .setTimestamp();

                await interaction.reply({ embeds: [depositEmbed] });
                break;

            case 'withdraw':
                const withdrawAmount = interaction.options.getNumber('amount');
                
                let withdrawAccount = await storage.getBankingAccount(user.id);
                if (!withdrawAccount) {
                    return await interaction.reply({
                        content: '❌ You don\'t have a bank account yet.',
                        ephemeral: true
                    });
                }

                if (parseFloat(withdrawAccount.balance) < withdrawAmount) {
                    return await interaction.reply({
                        content: '❌ Insufficient funds in your bank account.',
                        ephemeral: true
                    });
                }

                // Update bank account balance
                const newBankBalanceWithdraw = parseFloat(withdrawAccount.balance) - withdrawAmount;
                await storage.updateBankingAccount(user.id, {
                    balance: newBankBalanceWithdraw.toString()
                });

                // Add real tokens to wallet (bank withdrawal)
                const addition = await tokenManager.addTokens(
                    interaction.user.id,
                    withdrawAmount,
                    'Bank withdrawal',
                    'bank_withdrawal'
                );

                if (!addition.success) {
                    // Rollback bank balance
                    await storage.updateBankingAccount(user.id, {
                        balance: withdrawAccount.balance
                    });
                    return await interaction.reply({
                        content: `❌ Withdrawal failed: ${addition.error}`,
                        ephemeral: true
                    });
                }

                const withdrawEmbed = new EmbedBuilder()
                    .setTitle('💸 Withdrawal Successful')
                    .setDescription(`You have withdrawn ${withdrawAmount} Vexium from your bank account.`)
                    .addFields(
                        { name: 'Wallet Balance', value: `${addition.newBalance.toFixed(2)} Vexium`, inline: true },
                        { name: 'Bank Balance', value: `${newBankBalanceWithdraw.toFixed(2)} Vexium`, inline: true }
                    )
                    .setColor('#ff9900')
                    .setTimestamp();

                if (addition.txHash && !addition.txHash.startsWith('simulated_')) {
                    withdrawEmbed.addFields({
                        name: '🔗 Transaction', 
                        value: `[View on Solscan](${addition.explorerUrl})`,
                        inline: false
                    });
                }

                await interaction.reply({ embeds: [withdrawEmbed] });
                break;

            case 'loan':
                const loanAmount = interaction.options.getNumber('amount');
                const loanTerm = interaction.options.getInteger('term');

                let loanAccount = await storage.getBankingAccount(user.id);
                if (!loanAccount) {
                    return await interaction.reply({
                        content: '❌ You need to create a bank account first.',
                        ephemeral: true
                    });
                }

                // Check credit score
                if (loanAccount.creditScore < 500) {
                    return await interaction.reply({
                        content: '❌ Your credit score is too low for a loan. Minimum required: 500',
                        ephemeral: true
                    });
                }

                // Calculate interest rate based on credit score
                const interestRate = calculateInterest(loanAccount.creditScore, loanTerm);
                const monthlyPayment = calculateMonthlyPayment(loanAmount, interestRate, loanTerm);

                const loan = await storage.createLoan({
                    borrowerId: user.id,
                    amount: loanAmount.toString(),
                    interestRate: interestRate.toString(),
                    term: loanTerm,
                    monthlyPayment: monthlyPayment.toString(),
                    remainingBalance: loanAmount.toString(),
                    status: 'approved',
                    dueDate: new Date(Date.now() + loanTerm * 24 * 60 * 60 * 1000)
                });

                // Add loan amount as real tokens to wallet
                const loanAddition = await tokenManager.addTokens(
                    interaction.user.id,
                    loanAmount,
                    `Loan disbursement - ${loanTerm} days`,
                    'loan_disbursement'
                );

                if (!loanAddition.success) {
                    // Remove the loan record if token distribution fails
                    await storage.updateLoan(loan.id, { status: 'failed' });
                    return await interaction.reply({
                        content: `❌ Loan disbursement failed: ${loanAddition.error}`,
                        ephemeral: true
                    });
                }

                const loanEmbed = new EmbedBuilder()
                    .setTitle('📋 Loan Approved')
                    .setDescription(`Your loan application has been approved!`)
                    .addFields(
                        { name: 'Loan ID', value: loan.id.toString(), inline: true },
                        { name: 'Amount', value: `${loanAmount} Vexium`, inline: true },
                        { name: 'Interest Rate', value: `${(interestRate * 100).toFixed(2)}%`, inline: true },
                        { name: 'Term', value: `${loanTerm} days`, inline: true },
                        { name: 'New Wallet Balance', value: `${loanAddition.newBalance.toFixed(2)} Vexium`, inline: true },
                        { name: 'Monthly Payment', value: `${monthlyPayment.toFixed(2)} Vexium`, inline: true },
                        { name: 'Due Date', value: `<t:${Math.floor(loan.dueDate.getTime() / 1000)}:F>`, inline: true }
                    )
                    .setColor('#00ff00')
                    .setTimestamp();

                await interaction.reply({ embeds: [loanEmbed] });
                break;

            case 'repay':
                const loanId = interaction.options.getInteger('loan_id');
                const repayAmount = interaction.options.getNumber('amount');

                const repayLoan = await storage.getLoan(loanId);
                if (!repayLoan) {
                    return await interaction.reply({
                        content: '❌ Loan not found.',
                        ephemeral: true
                    });
                }

                if (repayLoan.borrowerId !== user.id) {
                    return await interaction.reply({
                        content: '❌ This is not your loan.',
                        ephemeral: true
                    });
                }

                if (repayLoan.status !== 'approved') {
                    return await interaction.reply({
                        content: '❌ This loan is not active.',
                        ephemeral: true
                    });
                }

                if (parseFloat(wallet.vexiumBalance) < repayAmount) {
                    return await interaction.reply({
                        content: '❌ Insufficient funds in your wallet.',
                        ephemeral: true
                    });
                }

                const remainingBalance = parseFloat(repayLoan.remainingBalance);
                const actualPayment = Math.min(repayAmount, remainingBalance);

                // Update wallet balance
                const newWalletBalanceRepay = parseFloat(wallet.vexiumBalance) - actualPayment;
                await storage.updateWallet(user.id, {
                    vexiumBalance: newWalletBalanceRepay.toString()
                });

                // Update loan
                const newRemainingBalance = remainingBalance - actualPayment;
                const loanStatus = newRemainingBalance <= 0 ? 'paid' : 'approved';
                
                await storage.updateLoan(loanId, {
                    remainingBalance: newRemainingBalance.toString(),
                    status: loanStatus
                });

                // Update credit score
                if (loanStatus === 'paid') {
                    const newCreditScore = Math.min(850, loanAccount.creditScore + 25);
                    await storage.updateBankingAccount(user.id, {
                        creditScore: newCreditScore
                    });
                }

                // Create transaction record
                await storage.createTransaction({
                    fromUserId: user.id,
                    toUserId: null,
                    amount: actualPayment.toString(),
                    transactionType: 'loan_repayment',
                    description: `Loan repayment - Loan ID: ${loanId}`,
                    status: 'completed'
                });

                const repayEmbed = new EmbedBuilder()
                    .setTitle('💳 Loan Repayment')
                    .setDescription(`You have made a payment of ${actualPayment} Vexium`)
                    .addFields(
                        { name: 'Remaining Balance', value: `${newRemainingBalance} Vexium`, inline: true },
                        { name: 'Loan Status', value: loanStatus === 'paid' ? '✅ Paid Off' : '📋 Active', inline: true }
                    )
                    .setColor(loanStatus === 'paid' ? '#00ff00' : '#ffff00')
                    .setTimestamp();

                await interaction.reply({ embeds: [repayEmbed] });
                break;

            case 'invest':
                const investmentType = interaction.options.getString('type');
                const investmentAmount = interaction.options.getNumber('amount');

                if (parseFloat(wallet.vexiumBalance) < investmentAmount) {
                    return await interaction.reply({
                        content: '❌ Insufficient funds in your wallet.',
                        ephemeral: true
                    });
                }

                // Investment parameters
                const investmentTypes = {
                    'savings_bond': { returnRate: 0.03, risk: 'Low', duration: 365 },
                    'stock_fund': { returnRate: 0.08, risk: 'Medium', duration: 180 },
                    'crypto_fund': { returnRate: 0.15, risk: 'High', duration: 90 },
                    'real_estate': { returnRate: 0.06, risk: 'Low', duration: 720 },
                    'high_risk': { returnRate: 0.25, risk: 'Very High', duration: 30 }
                };

                const investmentDetails = investmentTypes[investmentType];
                const maturityDate = new Date(Date.now() + investmentDetails.duration * 24 * 60 * 60 * 1000);

                // Create investment
                const investment = await storage.createInvestment({
                    investorId: user.id,
                    investmentType,
                    amount: investmentAmount.toString(),
                    currentValue: investmentAmount.toString(),
                    expectedReturn: investmentDetails.returnRate.toString(),
                    maturityDate,
                    status: 'active'
                });

                // Update wallet balance
                const newWalletBalanceInvest = parseFloat(wallet.vexiumBalance) - investmentAmount;
                await storage.updateWallet(user.id, {
                    vexiumBalance: newWalletBalanceInvest.toString()
                });

                // Create transaction record
                await storage.createTransaction({
                    fromUserId: user.id,
                    toUserId: null,
                    amount: investmentAmount.toString(),
                    transactionType: 'investment',
                    description: `Investment in ${investmentType}`,
                    status: 'completed'
                });

                const investEmbed = new EmbedBuilder()
                    .setTitle('📈 Investment Created')
                    .setDescription(`You have invested ${investmentAmount} Vexium in ${investmentType}`)
                    .addFields(
                        { name: 'Investment ID', value: investment.id.toString(), inline: true },
                        { name: 'Expected Return', value: `${(investmentDetails.returnRate * 100).toFixed(2)}%`, inline: true },
                        { name: 'Risk Level', value: investmentDetails.risk, inline: true },
                        { name: 'Duration', value: `${investmentDetails.duration} days`, inline: true },
                        { name: 'Maturity Date', value: `<t:${Math.floor(maturityDate.getTime() / 1000)}:F>`, inline: true }
                    )
                    .setColor('#9945ff')
                    .setTimestamp();

                await interaction.reply({ embeds: [investEmbed] });
                break;

            case 'investments':
                const investments = await storage.getUserInvestments(user.id);
                
                if (investments.length === 0) {
                    return await interaction.reply({
                        content: '📈 You have no active investments.',
                        ephemeral: true
                    });
                }

                const investmentsEmbed = new EmbedBuilder()
                    .setTitle('📈 Your Investments')
                    .setDescription('Your active investment portfolio')
                    .setColor('#9945ff')
                    .setTimestamp();

                for (const investment of investments.slice(0, 10)) {
                    const expectedReturn = (parseFloat(investment.expectedReturn) * 100).toFixed(2);
                    const currentValue = parseFloat(investment.currentValue);
                    const profit = currentValue - parseFloat(investment.amount);
                    
                    investmentsEmbed.addFields({
                        name: `${investment.investmentType} (ID: ${investment.id})`,
                        value: `**Amount:** ${investment.amount} Vexium\n**Current Value:** ${currentValue} Vexium\n**Profit/Loss:** ${profit >= 0 ? '+' : ''}${profit.toFixed(2)} Vexium\n**Expected Return:** ${expectedReturn}%`,
                        inline: true
                    });
                }

                await interaction.reply({ embeds: [investmentsEmbed], ephemeral: true });
                break;

            case 'loans':
                const loans = await storage.getUserLoans(user.id);
                
                if (loans.length === 0) {
                    return await interaction.reply({
                        content: '📋 You have no active loans.',
                        ephemeral: true
                    });
                }

                const loansEmbed = new EmbedBuilder()
                    .setTitle('📋 Your Loans')
                    .setDescription('Your active loan portfolio')
                    .setColor('#ff9900')
                    .setTimestamp();

                for (const loan of loans.slice(0, 10)) {
                    const interestRate = (parseFloat(loan.interestRate) * 100).toFixed(2);
                    
                    loansEmbed.addFields({
                        name: `Loan ID: ${loan.id}`,
                        value: `**Amount:** ${loan.amount} Vexium\n**Remaining:** ${loan.remainingBalance} Vexium\n**Interest Rate:** ${interestRate}%\n**Status:** ${loan.status}\n**Due Date:** <t:${Math.floor(loan.dueDate.getTime() / 1000)}:F>`,
                        inline: true
                    });
                }

                await interaction.reply({ embeds: [loansEmbed], ephemeral: true });
                break;

            case 'stake':
                const stakeAmount = interaction.options.getNumber('amount');
                const stakeDuration = interaction.options.getInteger('duration');

                if (parseFloat(wallet.vexiumBalance) < stakeAmount) {
                    return await interaction.reply({
                        content: '❌ Insufficient funds in your wallet.',
                        ephemeral: true
                    });
                }

                // Staking APY based on duration
                const stakingRates = {
                    30: 0.05,
                    90: 0.07,
                    180: 0.10,
                    365: 0.15
                };

                const stakingAPY = stakingRates[stakeDuration];
                const maturityDateStake = new Date(Date.now() + stakeDuration * 24 * 60 * 60 * 1000);
                const expectedReward = stakeAmount * stakingAPY * (stakeDuration / 365);

                // Create staking investment
                const stakingInvestment = await storage.createInvestment({
                    investorId: user.id,
                    investmentType: 'staking',
                    amount: stakeAmount.toString(),
                    currentValue: stakeAmount.toString(),
                    expectedReturn: stakingAPY.toString(),
                    maturityDate: maturityDateStake,
                    status: 'active'
                });

                // Update wallet balance
                const newWalletBalanceStake = parseFloat(wallet.vexiumBalance) - stakeAmount;
                await storage.updateWallet(user.id, {
                    vexiumBalance: newWalletBalanceStake.toString()
                });

                // Create transaction record
                await storage.createTransaction({
                    fromUserId: user.id,
                    toUserId: null,
                    amount: stakeAmount.toString(),
                    transactionType: 'staking',
                    description: `Vexium staking - ${stakeDuration} days`,
                    status: 'completed'
                });

                const stakeEmbed = new EmbedBuilder()
                    .setTitle('🔒 Staking Successful')
                    .setDescription(`You have staked ${stakeAmount} Vexium for ${stakeDuration} days`)
                    .addFields(
                        { name: 'Staking ID', value: stakingInvestment.id.toString(), inline: true },
                        { name: 'APY', value: `${(stakingAPY * 100).toFixed(2)}%`, inline: true },
                        { name: 'Expected Reward', value: `${expectedReward.toFixed(2)} Vexium`, inline: true },
                        { name: 'Maturity Date', value: `<t:${Math.floor(maturityDateStake.getTime() / 1000)}:F>`, inline: true }
                    )
                    .setColor('#9945ff')
                    .setTimestamp();

                await interaction.reply({ embeds: [stakeEmbed] });
                break;
        }
    }
};
