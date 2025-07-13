const { GatewayIntentBits } = require('discord.js');

module.exports = {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.CLIENT_ID,
    guildId: process.env.GUILD_ID,
    
    // Bot configuration
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildMessageReactions
    ],

    // Database configuration
    database: {
        url: process.env.DATABASE_URL,
        ssl: process.env.NODE_ENV === 'production'
    },

    // Solana/Blockchain configuration
    solana: {
        rpcUrl: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
        network: process.env.SOLANA_NETWORK || 'devnet'
    },

    // Vexium configuration
    vexium: {
        mintAddress: process.env.VEXIUM_MINT_ADDRESS,
        treasuryWallet: process.env.TREASURY_WALLET_ADDRESS
    },

    // Security configuration
    security: {
        encryptionKey: process.env.ENCRYPTION_KEY,
        rateLimiting: {
            enabled: true,
            windowMs: 60000, // 1 minute
            maxRequests: 10
        }
    },

    // Economy configuration
    economy: {
        startingBalance: 100,
        dailyReward: 50,
        interestRate: 0.05,
        maxLoansPerUser: 3,
        minCreditScore: 500
    },

    // Marketplace configuration
    marketplace: {
        feeRate: 0.05, // 5% marketplace fee
        auctionFeeRate: 0.02, // Additional 2% for auctions
        maxListings: 100,
        maxImageSize: 5 * 1024 * 1024 // 5MB
    },

    // Risk command configuration
    risk: {
        cooldownTime: 300000, // 5 minutes
        maxAttempts: 3,
        successRates: {
            rob: 0.4,
            heist: 0.3,
            steal: 0.3,
            slut: 0.6,
            launder: 0.8
        }
    },

    // Banking configuration
    banking: {
        interestCalculationInterval: 24 * 60 * 60 * 1000, // Daily
        maxLoanAmount: 10000,
        minLoanAmount: 10,
        maxLoanTerm: 365, // 1 year
        minLoanTerm: 30   // 1 month
    },

    // Ticket system configuration
    tickets: {
        maxOpenTickets: 1,
        autoCloseTime: 24 * 60 * 60 * 1000, // 24 hours
        verificationRequired: true
    },

    // Logging configuration
    logging: {
        level: process.env.LOG_LEVEL || 'info',
        enableConsole: true,
        enableFile: false
    },

    // Feature flags
    features: {
        phantomWallet: process.env.PHANTOM_WALLET_ENABLED === 'true',
        blockchain: process.env.BLOCKCHAIN_ENABLED === 'true',
        marketplace: process.env.MARKETPLACE_ENABLED === 'true',
        banking: process.env.BANKING_ENABLED === 'true',
        riskCommands: process.env.RISK_COMMANDS_ENABLED === 'true'
    },

    // API endpoints
    api: {
        solscan: 'https://solscan.io',
        phantomWallet: 'https://phantom.app'
    },

    // Colors for embeds
    colors: {
        primary: '#0099ff',
        success: '#00ff00',
        error: '#ff0000',
        warning: '#ffff00',
        info: '#0099ff',
        vexium: '#9945ff'
    },

    // Emojis
    emojis: {
        success: '✅',
        error: '❌',
        warning: '⚠️',
        info: 'ℹ️',
        money: '💰',
        bank: '🏦',
        wallet: '💳',
        marketplace: '🛒',
        auction: '🔨',
        ticket: '🎫',
        security: '🔒',
        risk: '⚡'
    },

    // Default settings for new servers
    defaultServerSettings: {
        economyEnabled: false,
        welcomeMessage: 'Welcome to the server! Please create a verification ticket to get started.',
        verificationRequired: true,
        autoRoleAssignment: true,
        marketplaceEnabled: true,
        bankingEnabled: true,
        riskCommandsEnabled: false
    },

    // Validation limits
    limits: {
        maxUsernameLength: 32,
        maxBiographyLength: 1000,
        maxDescriptionLength: 1000,
        maxTransactionAmount: 100000,
        maxListingPrice: 50000,
        maxLoanAmount: 10000,
        maxInvestmentAmount: 25000
    }
};
