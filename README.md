# 🎮 Vexium Discord Bot

A production-ready Discord bot featuring a comprehensive economy system, blockchain integration, and advanced gaming mechanics.

## 🌟 Features

### 💰 Economy System
- **Virtual Currency (VXM)**: Complete token economy with real Solana blockchain integration
- **Banking System**: Interest calculations, loans, credit scoring, deposits/withdrawals
- **Daily Rewards**: Streak-based daily claim system
- **Work System**: Earn VXM through various jobs with cooldowns

### 🏦 Banking Features
- Multiple account types with interest rates
- Loan system with credit scoring
- Transaction history tracking
- Automated interest payments (semi-annual)
- Deposit terms: No term, 1 week, 1 month, 3 months, 6 months

### 🛒 Marketplace Systems
- **Real Estate**: Property ownership with passive vitality bonuses
- **Pet Store**: 6 categories (Dogs, Cats, Reptiles, Birds, Aquatic, Exotics) with decay modifiers
- **Car Store**: 24 vehicles with biweekly/monthly financing options (5-12% interest)
- **Jewelry Store**: Premium status items with XP and work payout bonuses
- **NFT Marketplace**: Mint, trade, and collect NFTs

### 🎯 Player Vitality System (PVS)
- 5 vital stats: Hunger, Thirst, Sleep, Hygiene, Mental Health
- Time-based decay mechanics
- Status effects affecting rewards and XP
- Hospital revival system (NPC and player-to-player)
- Insurance and coma mechanics

### 🔗 Blockchain Integration
- Solana wallet linking (Phantom)
- Real-time SOL price tracking
- Token configuration and distribution
- Live balance display

### 🎮 Gamification
- XP and leveling system
- Achievement badges
- Leaderboards (multi-category with medal rankings)
- Progression tracking
- Onboarding system for new users

### 🛡️ Advanced Features
- **Autonomous Agent Fixer**: Real-time error detection and self-repair
- **Market Dynamics**: Bull/bear cycles, volatility, market events
- **Social Trading**: Copy trading and trading competitions
- **Marketplace Security**: Escrow transactions and fraud prevention
- **Player Class System**: 4-tier wealth-based progression

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL database (Neon Database recommended)
- Discord Bot Token
- Discord Application with OAuth2 setup

### Installation

1. Clone the repository:
```bash
git clone https://github.com/Vexium963/vexium-discord-bot.git
cd vexium-discord-bot
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file with the following variables:
```env
# Discord Configuration
DISCORD_TOKEN=your_discord_bot_token
DISCORD_CLIENT_ID=your_client_id
DISCORD_CLIENT_SECRET=your_client_secret

# Database
DATABASE_URL=your_postgresql_connection_string

# Optional: Solana Integration
TREASURY_PRIVATE_KEY=your_solana_private_key
```

4. Push database schema:
```bash
npm run db:push
```

5. Start the bot:
```bash
npm start
```

## 📁 Project Structure

```
vexium-discord-bot/
├── commands/           # Discord slash commands
├── events/            # Event handlers (interactionCreate, messageCreate, ready)
├── services/          # Business logic services
├── handlers/          # Specialized handlers (blockchain, wallet, tickets)
├── utils/             # Utility functions and helpers
├── shared/            # Shared schemas and types
├── server/            # Database layer and storage
├── public/            # Static assets
├── logs/              # Error logs and notifications
└── watchdog.js        # Bot monitoring and auto-restart
```

## 🎮 Key Commands

### Economy
- `/bank` - View bank account (subcommands: acc, transactions, rates, calculate)
- `/deposit` - Deposit VXM into your bank account
- `/withdraw` - Withdraw VXM from your bank account
- `/daily` - Claim daily rewards
- `/work` - Work to earn VXM
- `/loan` - Get a loan
- `/repay` - Repay your loan

### Marketplace
- `/carstore` - Browse and purchase vehicles
- `/petstore` - Browse and purchase pets
- `/jewelrystore` - Browse premium jewelry
- `/realestate` - Browse and purchase properties
- `/nftmarketplace` - NFT trading marketplace

### Profile & Stats
- `/profile` - View your profile
- `/vitals` - Check your vitality stats
- `/progression` - View XP and level progress
- `/leaderboard` - View top players

### Blockchain
- `/linkwallet` - Link your Phantom wallet
- `/walletbalance` - Check SOL balance
- `/treasury` - View token treasury (admin)

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Discord.js v14
- **Database**: PostgreSQL with Drizzle ORM
- **Database Provider**: Neon Database (serverless)
- **Blockchain**: Solana web3.js
- **Authentication**: Discord OAuth2
- **Real-time Data**: WebSocket (for blockchain monitoring)

## 📊 Database Schema

The bot uses a comprehensive database schema with tables for:
- Users, Profiles, Wallets
- Banking (accounts, loans, transactions)
- Marketplace (items, listings, auctions)
- Vitality (stats, consumables, insurance)
- NFTs (metadata, ownership, collections)
- Real Estate, Vehicles, Pets, Jewelry
- Onboarding, Achievements, Leaderboards

## 🔧 Configuration

### Interest Rates
```javascript
No Term: 5.0% annual
1 Week: 5.5% annual
1 Month: 6.0% annual
3 Months: 7.0% annual
6 Months: 8.0% annual
```

### Car Financing
- Down Payment: 25% minimum
- Interest Rates: 5-12% based on credit
- Payment Options: Biweekly or Monthly

## 🤝 Contributing

This is a private project. Contact the owner for collaboration opportunities.

## 📝 License

Copyright © 2025 Vexium. All rights reserved.

## 🔗 Links

- [GitHub](https://github.com/Vexium963)
- [Discord Server](https://discord.gg/vexium)

## 💡 Support

For support, open an issue in the GitHub repository or contact the development team.

---

**Built with ❤️ by the Vexium Team**
