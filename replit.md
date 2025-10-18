# Vexium Discord Bot

## Overview

This is a Discord bot built with Discord.js that implements a comprehensive economy system called "Vexium". The bot features banking, marketplace, risk-based activities, user profiles, and blockchain integration with Solana. It uses a modular architecture with separate services for different functionalities and includes wallet linking capabilities with Phantom wallet. The project's vision is to create a scalable and maintainable bot with clear separation of concerns, comprehensive error handling, and modular architecture, allowing for easy feature additions and modifications.

## User Preferences

Preferred communication style: Simple, everyday language.
Command format: Both slash commands (/) and prefix commands (,) supported for accessibility.
Wallet linking: Users prefer seamless wallet address input functionality.
Token configuration: Only bot owner can configure global token settings (not server admins).
Token creation understanding: User understands that token creation involves FREE minting to chosen wallets during creation (not buying tokens after creation).

## System Architecture

### Backend Architecture
- **Framework**: Node.js with Discord.js v14
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Database Provider**: Neon Database (@neondatabase/serverless)
- **Authentication**: Discord OAuth through bot tokens
- **File Structure**: Command-based architecture with separate handlers for different functionalities

### Key Components

1.  **Command System**
    -   Dual command support: Slash commands (/) and prefix commands (,)
    -   Commands organized by functionality: admin, banking, economy, marketplace, profile, risk, help
    -   Automatic command loading from the commands directory
    -   Comprehensive help system with categorized command listings
    -   Cooldown and rate limiting system

2.  **Event System**
    -   Event-driven architecture with separate event handlers
    -   Handles interactions, messages, and bot ready events
    -   Supports button interactions, modals, and select menus

3.  **Service Layer**
    -   VexiumService: Handles virtual currency transactions
    -   BankingService: Manages banking operations, loans, and interest calculations
    -   MarketplaceService: Handles item listings, auctions, and marketplace transactions
    -   CreditService: Calculates and manages user credit scores
    -   StatsTrackingService: Monitors user activity for progression, economy, social, and achievements.
    -   AdvancedLeaderboardService: Manages multi-category leaderboards with medal rankings.

4.  **Handler Layer**
    -   BlockchainHandler: Integrates with Solana blockchain for wallet operations
    -   TicketHandler: Manages support ticket system
    -   WalletHandler: Handles Phantom wallet linking and verification
    -   SafeInteractionHandler: Manages Discord interaction responses to prevent errors.

5.  **Data Models**
    -   User, Profile, Banking, Marketplace models with full CRUD operations
    -   TypeScript schemas with Drizzle ORM for type safety
    -   Comprehensive database schema covering all bot functionalities including NFTs, real estate, and portfolio investments.

### UI/UX Decisions
-   **Design System**: Tatsu-inspired professional card-based layouts with consistent branding and modern UI elements.
-   **Color Palette**: Discord-inspired color scheme (primary, success, warning, error colors) with rich visual indicators like ASCII art banners.
-   **Visual Elements**: Consistent emoji usage, number formatting, progress bars, wealth tier indicators, and interactive button components.
-   **Interactive Elements**: Button-based navigation, dropdown menus, visual feedback with confetti animations, and interactive charts.
-   **Loading States**: Dynamic loading skeletons for smooth UI transitions.

### Key Features
-   **Economy System**: Complete virtual currency system with VXM (Vexium) tokens, including real token distribution and a deflationary mechanism (burn rate).
-   **Banking**: Interest calculations, loans, credit scoring system, daily withdrawal limits, and semi-annual interest payments.
-   **Marketplace**: Item listings, auctions, bidding system, with advanced security features like escrow transactions and fraud prevention. Includes an NFT system for collections, minting, and trading.
-   **Real Estate System**: Advanced real estate marketplace with monthly returns, property filtering, purchase confirmation (full or financing), and selling functionality. **PVS Integration**: Real estate properties provide passive vitality regeneration bonuses when offline - apartments offer sleep regeneration (3-10%/hour), while houses provide multi-stat bonuses including sleep (8-20%), mental health (2-12%), and hygiene (2-8%) based on property tier.
-   **Risk Activities**: Rob, heist, money laundering features.
-   **Profile System**: User profiles with verification, customizable themes, badges, and social links.
-   **Wallet Integration**: Phantom wallet linking with Solana blockchain, including live balance display and token configuration.
-   **Admin Tools**: Server setup, user management, economy controls, and a purge command.
-   **Ticket System**: Support ticket creation and management.
-   **Market Dynamics & Social Trading**: Real-time market volatility, bull/bear cycles, market events, copy trading, and trading competitions.
-   **Gamified Progression**: XP rewards, user levels, unlockable features, achievement badges, and a comprehensive onboarding system.
-   **Player Vitality System (PVS)**: Comprehensive survival mechanics with 5 vital stats (Hunger, Thirst, Sleep, Hygiene, Mental), time-based decay, status effects affecting rewards/XP, consumable shop, hospital revival system (NPC and player-to-player), insurance, and coma mechanics. Fully integrated with Universal Transaction Fees (5% routing). Feature-flagged for staged rollout.
-   **Pet Store System**: Premium pet marketplace with 6 categories (Dogs, Cats, Reptiles, Birds, Aquatic, Exotics). Each pet provides passive vitality decay modifiers - Dogs reduce mental decay (10-18%) with slight hygiene tradeoffs, Cats improve sleep/mental health (4-12%), Reptiles reduce hygiene decay (5-10%), Birds boost mental health (8-20%), Fish provide calming sleep/mental benefits (2-12%), and Exotics offer balanced multi-stat support (4-15%). Premium catalog-style UI matching real estate marketplace design.
-   **Jewelry Store System**: Ultra-luxurious jewelry boutique with 6 prestige categories (Rings, Necklaces, Watches, Bracelets, Earrings, Brooches). Primary status/reputation flex feature with equipable items providing passive bonuses - XP boosts (3-35%) and work payout bonuses (2-25%). Single equipment slot system with equip/unequip functionality. Tiered pricing from 45 USD to 5000 USD with 70% sell refund. Bonuses integrated into ProgressionService (XP gains) and work command (payout multipliers). Premium catalog-style UI with luxury branding.
-   **Autonomous Agent Fixer**: Real-time error detection, proactive problem-solving, and intelligent self-repair capabilities for continuous bot operation. This includes automatic resolution of interaction timeouts, database errors, and session system failures.
-   **Background Prevention System**: Operates continuously to fix problems before commands or buttons are used, including proactive memory management, command optimization, and predictive analytics.

## External Dependencies

-   **discord.js**: Discord API interaction.
-   **drizzle-orm & drizzle-kit**: Database ORM and migration tools.
-   **@neondatabase/serverless**: Serverless PostgreSQL database.
-   **dotenv**: Environment variable management.
-   **@solana/web3.js**: Solana blockchain integration.
-   **tweetnacl**: Cryptographic operations for wallet verification.
-   **ws**: WebSocket support for real-time blockchain monitoring.
-   **CoinGecko API**: For real-time SOL price data and USD conversion.
-   **Jupiter, DexScreener, BirdEye**: For real-time Vexium token price tracking.