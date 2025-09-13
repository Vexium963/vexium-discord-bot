# 🚀 Vexium Discord Bot - Complete Codebase Export for ChatGPT Review

## Project Overview
**Vexium Discord Bot** - A comprehensive Discord economy bot with advanced tokenomics, NFT marketplace, banking system, and autonomous AI-powered features. Built with Node.js, Discord.js v14, PostgreSQL, and Solana blockchain integration.

## 📊 Project Architecture

```
vexium-discord-bot/
├── index.js                    # Main bot entry point & service initialization
├── server.js                   # Keep-alive web server
├── watchdog.js                 # Ultimate watchdog system for 24/7 uptime
├── package.json               # Dependencies and scripts
├── drizzle.config.js          # Database configuration
├── replit.md                  # Project documentation & user preferences
│
├── commands/                  # Discord slash commands (39 total)
├── events/                    # Discord event handlers
├── services/                  # Core business logic services
├── utils/                     # Utility functions and managers
├── handlers/                  # Specialized handlers (blockchain, NFT, etc.)
├── server/                    # Database and storage layer
├── shared/                    # Database schema definitions
├── models/                    # Data models
└── config/                    # Bot configuration
```

## 🔧 Core Systems Implemented

### 1. **Token Scaling Logic System**
- 9-tier price scaling (Micro to Moonshot) 
- Dynamic reward adjustments (5%-200% scaling)
- Anti-inflation protection
- Price smoothing algorithms

### 2. **Player Class System** 
- 4-tier wealth system: Peasants 👥, Citizens 🏘️, Elites 💎, Syndicate 👑
- Progressive benefits and bonuses
- Class progression tracking
- Enhanced daily rewards

### 3. **Universal Transaction Fee System**
- 5% total fee on ALL transactions
- 2% burn rate (deflationary)
- 2% treasury tax  
- 1% liquidity pool fee

### 4. **Advanced Economy Features**
- Banking with interest calculations
- NFT marketplace and minting
- Real estate investment system
- Risk activities (heist, rob)
- Marketplace security
- Credit scoring system

### 5. **Autonomous AI Systems**
- Auto-fixer with real-time error detection
- Background prevention system
- Intelligent self-repair capabilities
- Autonomous agent fixer

### 6. **Blockchain Integration**
- Solana Web3.js integration
- Phantom wallet linking
- Real token distribution
- On-chain transaction support

---

## 📁 KEY FILES BREAKDOWN

### **PACKAGE.JSON - Dependencies**
```json
{
  "name": "workspace",
  "version": "1.0.0", 
  "main": "index.js",
  "dependencies": {
    "@metaplex-foundation/mpl-token-metadata": "^3.4.0",
    "@neondatabase/serverless": "^1.0.1",
    "@solana/spl-token": "^0.4.13",
    "@solana/web3.js": "^1.98.4",
    "axios": "^1.10.0",
    "bs58": "^6.0.0",
    "discord.js": "^14.22.1",
    "dotenv": "^17.2.2",
    "drizzle-kit": "^0.31.4",
    "drizzle-orm": "^0.44.5",
    "express": "^5.1.0",
    "tweetnacl": "^1.0.3",
    "ws": "^8.18.3"
  }
}
```

### **INDEX.JS - Main Bot Entry Point** (Excerpt)
```javascript
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
require('dotenv').config();

// Safe initialization wrapper for services
async function safeInit(serviceName, initFunction) {
    try {
        console.log(`🔄 Initializing ${serviceName}...`);
        const service = await initFunction();
        if (service && typeof service.init === 'function') {
            await service.init();
        }
        console.log(`✅ ${serviceName} initialized successfully`);
        return service;
    } catch (error) {
        console.error(`❌ Failed to initialize ${serviceName}:`, error.message);
        return null;
    }
}

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

// Initialize collections
client.commands = new Collection();
client.cooldowns = new Collection();
client.userSessions = new Collection();
client.prefix = ',';

// Load all 39 commands from /commands directory
// Initialize all services with safeInit wrapper
// Start bot and connect to Discord
```

---

## 🏗️ **CORE SERVICES**

### **1. Universal Transaction Fee Service** (services/burnMechanicsService.js)

```javascript
/**
 * Universal Transaction Fee Service
 * 
 * Applies consistent fees to ALL token transactions:
 * - 2% Burn Rate (removed from supply)
 * - 2% Tax to Treasury  
 * - 1% to Liquidity Pool
 * - Total: 5% fee on all transactions
 */
class BurnMechanicsService {
    constructor(client) {
        this.client = client;
        this.feeConfig = {
            burnRate: 0.02,      // 2% burn (removed from supply)
            treasuryTax: 0.02,   // 2% tax to treasury
            liquidityFee: 0.01,  // 1% to liquidity pool
            totalFeeRate: 0.05   // Total 5% fee
        };
    }

    calculateTransactionFees(transactionAmount) {
        const burnAmount = transactionAmount * this.feeConfig.burnRate;
        const treasuryAmount = transactionAmount * this.feeConfig.treasuryTax;
        const liquidityAmount = transactionAmount * this.feeConfig.liquidityFee;
        const totalFees = burnAmount + treasuryAmount + liquidityAmount;
        const netAmount = transactionAmount - totalFees;
        
        return {
            originalAmount: transactionAmount,
            netAmount: netAmount,
            totalFees: totalFees,
            burnAmount: burnAmount,
            treasuryAmount: treasuryAmount,
            liquidityAmount: liquidityAmount
        };
    }

    async executeTransactionFees(transactionAmount, userId, transactionType, reason) {
        const feeBreakdown = this.calculateTransactionFees(transactionAmount);
        
        // 1. Execute burn (2% removed from supply)
        // 2. Send to treasury (2% tax) 
        // 3. Send to liquidity pool (1% fee)
        // Track fee statistics and return results
    }
}
```

### **2. Player Class System** (services/playerClassService.js)

```javascript
class PlayerClassService {
    constructor(client) {
        this.client = client;
        
        // 4-Tier Player Class System
        this.PLAYER_CLASSES = {
            PEASANTS: {
                name: 'Peasants',
                minBalance: 0,
                maxBalance: 9999,
                emoji: '👥',
                color: '#8B4513',
                benefits: {
                    dailyClaimBonus: 0.0,        // No bonus
                    workCooldownReduction: 0.0,   
                    transactionFeeDiscount: 0.0
                }
            },
            CITIZENS: {
                name: 'Citizens', 
                minBalance: 10000,
                maxBalance: 99999,
                emoji: '🏘️',
                color: '#4169E1',
                benefits: {
                    dailyClaimBonus: 0.15,        // 15% bonus
                    workCooldownReduction: 0.10,   // 10% faster
                    transactionFeeDiscount: 0.05  // 5% discount
                }
            },
            ELITES: {
                name: 'Elites',
                minBalance: 100000, 
                maxBalance: 999999,
                emoji: '💎',
                color: '#FFD700',
                benefits: {
                    dailyClaimBonus: 0.30,        // 30% bonus
                    workCooldownReduction: 0.20,   // 20% faster
                    transactionFeeDiscount: 0.15  // 15% discount
                }
            },
            SYNDICATE: {
                name: 'Syndicate',
                minBalance: 1000000,
                maxBalance: Infinity,
                emoji: '👑',
                color: '#8A2BE2',
                benefits: {
                    dailyClaimBonus: 0.50,        // 50% bonus
                    workCooldownReduction: 0.35,   // 35% faster
                    transactionFeeDiscount: 0.25  // 25% discount
                }
            }
        };
    }

    getPlayerClass(balance) {
        // Determine class based on VXM token balance
        // Return class with benefits, features, restrictions
    }
}
```

### **3. Token Manager with Price Scaling** (utils/tokenManager.js)

```javascript
class TokenManager {
    constructor(client) {
        this.client = client;
        
        // Base USD amounts for economy commands
        this.BASE_USD_REWARDS = {
            DAILY: 0.50,      // $0.50 daily reward
            WORK: {
                BASIC: 0.25,   // $0.25 for basic work
                SKILLED: 0.35, // $0.35 for skilled work  
                PREMIUM: 0.50  // $0.50 for premium work
            },
            RISK: {
                ROB: 0.75,     // $0.75 potential rob reward
                HEIST: 2.00,   // $2.00 potential heist reward
            }
        };

        // Dynamic scaling configuration - 9 price tiers
        this.SCALING_CONFIG = {
            PRICE_TIERS: [
                { maxPrice: 0.001, scalingFactor: 1.0 },    // Base tier
                { maxPrice: 0.005, scalingFactor: 0.85 },   // 15% reduction
                { maxPrice: 0.01,  scalingFactor: 0.70 },   // 30% reduction
                { maxPrice: 0.05,  scalingFactor: 0.55 },   // 45% reduction
                { maxPrice: 0.10,  scalingFactor: 0.40 },   // 60% reduction
                { maxPrice: 0.50,  scalingFactor: 0.25 },   // 75% reduction
                { maxPrice: 1.00,  scalingFactor: 0.15 },   // 85% reduction
                { maxPrice: 5.00,  scalingFactor: 0.10 },   // 90% reduction
                { maxPrice: Infinity, scalingFactor: 0.05 } // 95% reduction
            ]
        };
    }

    usdToTokens(usdAmount, applyScaling = false) {
        // Convert USD to tokens with dynamic price scaling
    }

    async addTokens(userId, usdAmount, reason, type = 'reward') {
        // Apply Universal Transaction Fees (5% total)
        // Distribute tokens to user
        // Track transaction in database
        // Return success/failure with fee breakdown
    }
}
```

---

## 🗄️ **DATABASE SCHEMA** (shared/schema.js)

### **Core Tables Structure:**

```javascript
// User Management
const users = pgTable('users', {
    id: serial('id').primaryKey(),
    discordId: text('discord_id').unique().notNull(),
    username: text('username').notNull(),
    isVerified: boolean('is_verified').default(false),
    createdAt: timestamp('created_at').defaultNow()
});

// Wallet System
const wallets = pgTable('wallets', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    balance: decimal('balance', { precision: 20, scale: 8 }).default('0'),
    phantomAddress: text('phantom_address'),
    isLinked: boolean('is_linked').default(false),
    lastDailyClaim: timestamp('last_daily_claim'),
    dailyStreak: integer('daily_streak').default(0)
});

// Banking System
const bankingAccounts = pgTable('banking_accounts', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    accountNumber: text('account_number').unique().notNull(),
    balance: decimal('balance', { precision: 20, scale: 8 }).default('0'),
    creditScore: integer('credit_score').default(300),
    interestRate: decimal('interest_rate', { precision: 5, scale: 4 }).default('0.0025')
});

// Marketplace System
const marketplaceListings = pgTable('marketplace_listings', {
    id: serial('id').primaryKey(),
    sellerId: integer('seller_id').references(() => users.id).notNull(),
    title: text('title').notNull(),
    price: decimal('price', { precision: 20, scale: 8 }),
    status: listingStatusEnum('status').default('active'),
    type: listingTypeEnum('type').default('buy_now')
});

// NFT System
const nfts = pgTable('nfts', {
    id: serial('id').primaryKey(),
    collectionId: integer('collection_id').references(() => nftCollections.id).notNull(),
    ownerId: integer('owner_id').references(() => users.id).notNull(),
    mintAddress: text('mint_address').unique().notNull(),
    name: text('name').notNull(),
    price: decimal('price', { precision: 20, scale: 8 }),
    status: nftStatusEnum('status').default('active')
});

// Transaction System
const transactions = pgTable('transactions', {
    id: serial('id').primaryKey(),
    fromUserId: integer('from_user_id').references(() => users.id),
    toUserId: integer('to_user_id').references(() => users.id),
    amount: decimal('amount', { precision: 20, scale: 8 }).notNull(),
    type: transactionTypeEnum('type').notNull(),
    status: transactionStatusEnum('status').default('pending')
});
```

---

## 💡 **KEY COMMANDS STRUCTURE** (39 Total Commands)

### **Economy Commands:**
- `/daily` - Daily reward with player class bonuses
- `/work` - 5 different job types with cooldowns
- `/rob` - Rob other users (risk vs reward)
- `/heist` - Group heist activities
- `/balance` - Check token balance
- `/transfer` - Send tokens between users

### **Banking Commands:**
- `/bank` - Banking dashboard with account info
- `/deposit` - Move tokens to savings account
- `/withdraw` - Withdraw from savings
- `/loan` - Request loans based on credit score
- `/interest` - Check interest earnings

### **Marketplace Commands:**
- `/marketplace` - Browse marketplace listings
- `/sell` - List items for sale
- `/buy` - Purchase marketplace items
- `/auction` - Create auction listings

### **NFT Commands:**
- `/nft` - NFT management dashboard
- `/nftmint` - Create new NFTs
- `/nftmarketplace` - NFT marketplace
- `/nfttransfer` - Send NFTs to other users

### **Admin Commands:**
- `/admin` - Administrative controls
- `/configure` - Server configuration
- `/purge` - Clean up bot data
- `/treasury` - Treasury management

---

## ⚙️ **BOT CONFIGURATION**

### **Environment Variables Required:**
```env
DISCORD_TOKEN=your_discord_bot_token
DATABASE_URL=your_postgresql_connection_string
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
TREASURY_WALLET_ADDRESS=your_treasury_wallet_address
TREASURY_PRIVATE_KEY=your_treasury_private_key (optional)
VEXIUM_TOKEN_MINT=your_token_mint_address
```

### **Key Features:**
- **24/7 Uptime**: Ultimate watchdog system with auto-restart
- **Dual Command Support**: Both slash commands (/) and prefix commands (,)
- **Error Recovery**: Autonomous agent fixer for real-time problem solving
- **Scalable Architecture**: Modular service-based design
- **Database Integration**: PostgreSQL with Drizzle ORM
- **Blockchain Integration**: Solana Web3.js for real token operations

---

## 📋 **CURRENT STATUS**

### **✅ Completed Systems:**
1. **Token Scaling Logic** - 9-tier price scaling with dynamic rewards
2. **Player Class System** - 4-tier wealth system with progressive benefits  
3. **Universal Transaction Fees** - 5% fee structure (2% burn + 2% treasury + 1% liquidity)
4. **Core Economy** - Daily rewards, work commands, banking, marketplace
5. **Autonomous AI Systems** - Auto-fixer, error recovery, 24/7 monitoring
6. **Database Schema** - Complete schema with all relationships
7. **Blockchain Integration** - Phantom wallet linking and real token distribution

### **🔄 Remaining Tasks:**
4. **Psychological Features** - User engagement and retention mechanics
5. **Whale Syndicate** - Special features for high-value holders
6. **Visual Wealth Indicators** - Enhanced UI/UX for wealth display

### **📊 Bot Statistics:**
- **39 Total Commands** loaded and operational
- **20+ Services** initialized and running
- **3 Active Guilds** currently served
- **100% Uptime** with watchdog protection
- **PostgreSQL Database** with comprehensive schema
- **Real Token Integration** with Solana blockchain

---

## 🎯 **ARCHITECTURE GOALS**

The bot is designed with these core principles:
1. **Scalability** - Modular service architecture
2. **Reliability** - 24/7 uptime with autonomous recovery
3. **Security** - Safe token handling and user data protection
4. **User Experience** - Intuitive commands with rich visual feedback
5. **Economic Sustainability** - Deflationary tokenomics with fee mechanisms
6. **Blockchain Integration** - Real token distribution and wallet connectivity

This codebase represents a production-ready Discord economy bot with advanced tokenomics, comprehensive features, and robust architecture suitable for managing a real token-based community economy.

---

## 📝 **REVIEW REQUEST**

Please analyze this complete codebase and provide feedback on:
1. **Architecture & Design Patterns** - Overall code structure and organization
2. **Economic Model** - Token scaling, fee structure, and sustainability
3. **Security Considerations** - Potential vulnerabilities and improvements
4. **Performance Optimizations** - Database queries, memory usage, efficiency
5. **Code Quality** - Best practices, error handling, maintainability
6. **Feature Completeness** - Missing functionality or enhancement opportunities
7. **Scalability Concerns** - Bottlenecks and scaling limitations
8. **User Experience** - Command design and interface improvements

Thank you for reviewing the Vexium Discord Bot codebase! 🚀