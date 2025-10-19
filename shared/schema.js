"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.insuranceClaimsRelations = exports.twoFactorAuthRelations = exports.securityAlertsRelations = exports.auditLogsRelations = exports.leaderboardEntriesRelations = exports.leaderboardConfigsRelations = exports.userActivitiesRelations = exports.userAchievementBadges = exports.achievementBadges = exports.onboardingProgress = exports.insuranceClaims = exports.fraudDetectionRules = exports.twoFactorAuth = exports.securityAlerts = exports.auditLogs = exports.leaderboardEntries = exports.leaderboardConfigs = exports.userActivities = exports.userBadgesRelations = exports.profileCustomizationsRelations = exports.userBadges = exports.profileBadges = exports.profileThemes = exports.profileCustomizations = exports.portfolioInvestmentsRelations = exports.portfoliosRelations = exports.portfolioInvestments = exports.portfolios = exports.jailRecordsRelations = exports.jailRecords = exports.ticketsRelations = exports.transactionsRelations = exports.investmentsRelations = exports.loansRelations = exports.bankingAccountsRelations = exports.marketplaceListingsRelations = exports.serversRelations = exports.walletsRelations = exports.profilesRelations = exports.usersRelations = exports.tickets = exports.transactions = exports.investments = exports.loans = exports.bankingAccounts = exports.marketplaceListings = exports.wallets = exports.servers = exports.profiles = exports.users = void 0;
exports.confettiPreferencesRelations = exports.xpAuditLogsRelations = exports.carPaymentHistory = exports.userCars = exports.carCatalog = exports.petActivities = exports.userPetInventory = exports.petInventoryCatalog = exports.userPets = exports.petSpecies = exports.roomFurniturePlacements = exports.userFurnitureInventory = exports.furnitureCatalog = exports.userRooms = exports.userHouses = exports.houses = exports.userProgressionRelations = exports.confettiPreferences = exports.xpAuditLogs = exports.userProgression = exports.onboardingProgressRelations = void 0;
const pg_core_1 = require("drizzle-orm/pg-core");
const drizzle_orm_1 = require("drizzle-orm");
// Users table
exports.users = (0, pg_core_1.pgTable)('users', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    discordId: (0, pg_core_1.varchar)('discord_id', { length: 20 }).unique().notNull(),
    username: (0, pg_core_1.varchar)('username', { length: 50 }).notNull(),
    discriminator: (0, pg_core_1.varchar)('discriminator', { length: 10 }),
    avatarUrl: (0, pg_core_1.text)('avatar_url'),
    isVerified: (0, pg_core_1.boolean)('is_verified').default(false),
    // Activity tracking fields
    totalMessages: (0, pg_core_1.integer)('total_messages').default(0),
    totalVoiceTime: (0, pg_core_1.integer)('total_voice_time').default(0), // in minutes
    totalCommands: (0, pg_core_1.integer)('total_commands').default(0),
    totalReactions: (0, pg_core_1.integer)('total_reactions').default(0),
    lastActivity: (0, pg_core_1.timestamp)('last_activity').defaultNow(),
    // Security fields
    lastLogin: (0, pg_core_1.timestamp)('last_login'),
    lastIpAddress: (0, pg_core_1.varchar)('last_ip_address', { length: 45 }),
    failedLoginAttempts: (0, pg_core_1.integer)('failed_login_attempts').default(0),
    isLocked: (0, pg_core_1.boolean)('is_locked').default(false),
    lockedUntil: (0, pg_core_1.timestamp)('locked_until'),
    twoFactorEnabled: (0, pg_core_1.boolean)('two_factor_enabled').default(false),
    // Token tracking for economy
    dailyStreak: (0, pg_core_1.integer)('daily_streak').default(0),
    lastDailyClaim: (0, pg_core_1.timestamp)('last_daily_claim'),
    lastWorkTimes: (0, pg_core_1.jsonb)('last_work_times'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// User profiles
exports.profiles = (0, pg_core_1.pgTable)('profiles', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    firstName: (0, pg_core_1.varchar)('first_name', { length: 50 }),
    lastName: (0, pg_core_1.varchar)('last_name', { length: 50 }),
    age: (0, pg_core_1.integer)('age'),
    gender: (0, pg_core_1.varchar)('gender', { length: 20 }),
    race: (0, pg_core_1.varchar)('race', { length: 50 }),
    location: (0, pg_core_1.varchar)('location', { length: 100 }),
    biography: (0, pg_core_1.text)('biography'),
    profilePicture: (0, pg_core_1.text)('profile_picture'),
    // Enhanced customization fields
    customTitle: (0, pg_core_1.varchar)('custom_title', { length: 100 }),
    favoriteColor: (0, pg_core_1.varchar)('favorite_color', { length: 7 }).default('#9945ff'),
    profileTheme: (0, pg_core_1.varchar)('profile_theme', { length: 20 }).default('default'),
    profileBanner: (0, pg_core_1.text)('profile_banner'),
    customStatus: (0, pg_core_1.varchar)('custom_status', { length: 200 }),
    socialLinks: (0, pg_core_1.jsonb)('social_links'),
    achievements: (0, pg_core_1.jsonb)('achievements'),
    profileBadges: (0, pg_core_1.jsonb)('profile_badges'),
    profileSettings: (0, pg_core_1.jsonb)('profile_settings'),
    profileStats: (0, pg_core_1.jsonb)('profile_stats'),
    privacySettings: (0, pg_core_1.jsonb)('privacy_settings'),
    displayPreferences: (0, pg_core_1.jsonb)('display_preferences'),
    // Jewelry system - equipped item for status/reputation bonuses
    equippedJewelry: (0, pg_core_1.varchar)('equipped_jewelry', { length: 100 }),
    // Player Vitality System - stored as JSON text
    vitals: (0, pg_core_1.text)('vitals'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Server configurations
exports.servers = (0, pg_core_1.pgTable)('servers', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    guildId: (0, pg_core_1.varchar)('guild_id', { length: 20 }).unique().notNull(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    economyEnabled: (0, pg_core_1.boolean)('economy_enabled').default(false),
    ticketCategoryId: (0, pg_core_1.varchar)('ticket_category_id', { length: 20 }),
    verificationRoleId: (0, pg_core_1.varchar)('verification_role_id', { length: 20 }),
    settings: (0, pg_core_1.jsonb)('settings'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Wallets
exports.wallets = (0, pg_core_1.pgTable)('wallets', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    phantomAddress: (0, pg_core_1.varchar)('phantom_address', { length: 50 }),
    vexiumBalance: (0, pg_core_1.decimal)('balance', { precision: 18, scale: 8 }).default('0'),
    isLinked: (0, pg_core_1.boolean)('is_linked').default(false),
    lastDailyClaim: (0, pg_core_1.timestamp)('last_daily_claim'),
    dailyStreak: (0, pg_core_1.integer)('daily_streak').default(0),
    lastWorkTimes: (0, pg_core_1.text)('last_work_times'),
    lastTransactionHash: (0, pg_core_1.varchar)('last_transaction_hash', { length: 100 }),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Marketplace listings
exports.marketplaceListings = (0, pg_core_1.pgTable)('marketplace_listings', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    sellerId: (0, pg_core_1.integer)('seller_id').references(() => exports.users.id).notNull(),
    title: (0, pg_core_1.varchar)('title', { length: 100 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    price: (0, pg_core_1.decimal)('price', { precision: 18, scale: 8 }).notNull(),
    category: (0, pg_core_1.varchar)('category', { length: 50 }),
    isAuction: (0, pg_core_1.boolean)('is_auction').default(false),
    auctionEndTime: (0, pg_core_1.timestamp)('auction_end_time'),
    highestBid: (0, pg_core_1.decimal)('highest_bid', { precision: 18, scale: 8 }),
    highestBidderId: (0, pg_core_1.integer)('highest_bidder_id').references(() => exports.users.id),
    currentBid: (0, pg_core_1.decimal)('current_bid', { precision: 18, scale: 8 }),
    buyerId: (0, pg_core_1.integer)('buyer_id').references(() => exports.users.id),
    status: (0, pg_core_1.varchar)('status', { length: 20 }).default('active'),
    type: (0, pg_core_1.varchar)('type', { length: 20 }).default('buy_now'),
    imageUrl: (0, pg_core_1.text)('image_url'),
    expiresAt: (0, pg_core_1.timestamp)('expires_at'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Banking accounts
exports.bankingAccounts = (0, pg_core_1.pgTable)('banking_accounts', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    accountNumber: (0, pg_core_1.varchar)('account_number', { length: 20 }).unique().notNull(),
    balance: (0, pg_core_1.decimal)('balance', { precision: 18, scale: 8 }).default('0'),
    interestRate: (0, pg_core_1.decimal)('interest_rate', { precision: 5, scale: 4 }).default('0.05'),
    creditScore: (0, pg_core_1.integer)('credit_score').default(600),
    lastInterestCalculation: (0, pg_core_1.timestamp)('last_interest_calculation').defaultNow(),
    isActive: (0, pg_core_1.boolean)('is_active').default(true),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Loans
exports.loans = (0, pg_core_1.pgTable)('loans', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    lenderId: (0, pg_core_1.integer)('lender_id').references(() => exports.users.id),
    amount: (0, pg_core_1.decimal)('amount', { precision: 18, scale: 8 }).notNull(),
    interestRate: (0, pg_core_1.decimal)('interest_rate', { precision: 5, scale: 4 }).notNull(),
    termInDays: (0, pg_core_1.integer)('term_in_days').notNull(), // in days - matches actual DB column
    amountPaid: (0, pg_core_1.decimal)('amount_paid', { precision: 18, scale: 8 }).default('0'),
    status: (0, pg_core_1.varchar)('status', { length: 20 }).default('pending'),
    dueDate: (0, pg_core_1.timestamp)('due_date'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Investments
exports.investments = (0, pg_core_1.pgTable)('investments', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    investorId: (0, pg_core_1.integer)('investor_id').references(() => exports.users.id).notNull(),
    investmentType: (0, pg_core_1.varchar)('investment_type', { length: 50 }).notNull(),
    amount: (0, pg_core_1.decimal)('amount', { precision: 18, scale: 8 }).notNull(),
    currentValue: (0, pg_core_1.decimal)('current_value', { precision: 18, scale: 8 }),
    expectedReturn: (0, pg_core_1.decimal)('expected_return', { precision: 5, scale: 4 }),
    maturityDate: (0, pg_core_1.timestamp)('maturity_date'),
    status: (0, pg_core_1.varchar)('status', { length: 20 }).default('active'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Transactions
exports.transactions = (0, pg_core_1.pgTable)('transactions', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    fromUserId: (0, pg_core_1.integer)('from_user_id').references(() => exports.users.id),
    toUserId: (0, pg_core_1.integer)('to_user_id').references(() => exports.users.id),
    amount: (0, pg_core_1.decimal)('amount', { precision: 18, scale: 8 }).notNull(),
    transactionType: (0, pg_core_1.varchar)('type', { length: 50 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    blockchainHash: (0, pg_core_1.varchar)('blockchain_hash', { length: 100 }),
    status: (0, pg_core_1.varchar)('status', { length: 20 }).default('pending'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// Tickets
exports.tickets = (0, pg_core_1.pgTable)('tickets', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    channelId: (0, pg_core_1.varchar)('channel_id', { length: 20 }).unique().notNull(),
    serverId: (0, pg_core_1.integer)('server_id').references(() => exports.servers.id).notNull(),
    ticketType: (0, pg_core_1.varchar)('ticket_type', { length: 50 }).default('verification'),
    status: (0, pg_core_1.varchar)('status', { length: 20 }).default('open'),
    staffId: (0, pg_core_1.integer)('staff_id').references(() => exports.users.id),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    closedAt: (0, pg_core_1.timestamp)('closed_at')
});
// Relations
exports.usersRelations = (0, drizzle_orm_1.relations)(exports.users, ({ one, many }) => ({
    profile: one(exports.profiles, { fields: [exports.users.id], references: [exports.profiles.userId] }),
    wallet: one(exports.wallets, { fields: [exports.users.id], references: [exports.wallets.userId] }),
    bankingAccount: one(exports.bankingAccounts, { fields: [exports.users.id], references: [exports.bankingAccounts.userId] }),
    marketplaceListings: many(exports.marketplaceListings),
    loans: many(exports.loans),
    investments: many(exports.investments),
    tickets: many(exports.tickets),
    jailRecords: many(exports.jailRecords)
}));
exports.profilesRelations = (0, drizzle_orm_1.relations)(exports.profiles, ({ one }) => ({
    user: one(exports.users, { fields: [exports.profiles.userId], references: [exports.users.id] })
}));
exports.walletsRelations = (0, drizzle_orm_1.relations)(exports.wallets, ({ one }) => ({
    user: one(exports.users, { fields: [exports.wallets.userId], references: [exports.users.id] })
}));
exports.serversRelations = (0, drizzle_orm_1.relations)(exports.servers, ({ many }) => ({
    tickets: many(exports.tickets)
}));
exports.marketplaceListingsRelations = (0, drizzle_orm_1.relations)(exports.marketplaceListings, ({ one }) => ({
    seller: one(exports.users, { fields: [exports.marketplaceListings.sellerId], references: [exports.users.id] }),
    highestBidder: one(exports.users, { fields: [exports.marketplaceListings.highestBidderId], references: [exports.users.id] })
}));
exports.bankingAccountsRelations = (0, drizzle_orm_1.relations)(exports.bankingAccounts, ({ one }) => ({
    user: one(exports.users, { fields: [exports.bankingAccounts.userId], references: [exports.users.id] })
}));
exports.loansRelations = (0, drizzle_orm_1.relations)(exports.loans, ({ one }) => ({
    user: one(exports.users, { fields: [exports.loans.userId], references: [exports.users.id] }),
    lender: one(exports.users, { fields: [exports.loans.lenderId], references: [exports.users.id] })
}));
exports.investmentsRelations = (0, drizzle_orm_1.relations)(exports.investments, ({ one }) => ({
    investor: one(exports.users, { fields: [exports.investments.investorId], references: [exports.users.id] })
}));
exports.transactionsRelations = (0, drizzle_orm_1.relations)(exports.transactions, ({ one }) => ({
    fromUser: one(exports.users, { fields: [exports.transactions.fromUserId], references: [exports.users.id] }),
    toUser: one(exports.users, { fields: [exports.transactions.toUserId], references: [exports.users.id] })
}));
exports.ticketsRelations = (0, drizzle_orm_1.relations)(exports.tickets, ({ one }) => ({
    user: one(exports.users, { fields: [exports.tickets.userId], references: [exports.users.id] }),
    server: one(exports.servers, { fields: [exports.tickets.serverId], references: [exports.servers.id] }),
    staff: one(exports.users, { fields: [exports.tickets.staffId], references: [exports.users.id] })
}));
// Jail records for tracking user arrests and sentences
exports.jailRecords = (0, pg_core_1.pgTable)('jail_records', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    crime: (0, pg_core_1.varchar)('crime', { length: 50 }).notNull(), // rob, heist, launder, slut, steal
    sentence: (0, pg_core_1.integer)('sentence').notNull(), // sentence time in minutes
    fine: (0, pg_core_1.decimal)('fine', { precision: 18, scale: 8 }).default('0'),
    jailedAt: (0, pg_core_1.timestamp)('jailed_at').defaultNow(),
    releaseTime: (0, pg_core_1.timestamp)('release_time').notNull(),
    isReleased: (0, pg_core_1.boolean)('is_released').default(false),
    bailAmount: (0, pg_core_1.decimal)('bail_amount', { precision: 18, scale: 8 }),
    bailPaid: (0, pg_core_1.boolean)('bail_paid').default(false),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
exports.jailRecordsRelations = (0, drizzle_orm_1.relations)(exports.jailRecords, ({ one }) => ({
    user: one(exports.users, { fields: [exports.jailRecords.userId], references: [exports.users.id] })
}));
// Investment Portfolios
exports.portfolios = (0, pg_core_1.pgTable)('portfolios', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    strategy: (0, pg_core_1.varchar)('strategy', { length: 50 }).notNull(),
    strategyName: (0, pg_core_1.varchar)('strategy_name', { length: 100 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    expectedReturn: (0, pg_core_1.real)('expected_return').notNull(),
    riskLevel: (0, pg_core_1.integer)('risk_level').notNull(),
    targetAllocation: (0, pg_core_1.jsonb)('target_allocation').notNull(),
    currentAllocation: (0, pg_core_1.jsonb)('current_allocation').notNull(),
    totalValue: (0, pg_core_1.decimal)('total_value', { precision: 18, scale: 8 }).default('0'),
    totalInvested: (0, pg_core_1.decimal)('total_invested', { precision: 18, scale: 8 }).default('0'),
    performance: (0, pg_core_1.jsonb)('performance'),
    lastRebalance: (0, pg_core_1.timestamp)('last_rebalance').defaultNow(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Portfolio Investments (individual investments within portfolios)
exports.portfolioInvestments = (0, pg_core_1.pgTable)('portfolio_investments', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    portfolioId: (0, pg_core_1.integer)('portfolio_id').references(() => exports.portfolios.id).notNull(),
    assetType: (0, pg_core_1.varchar)('asset_type', { length: 50 }).notNull(),
    amount: (0, pg_core_1.decimal)('amount', { precision: 18, scale: 8 }).notNull(),
    purchasePrice: (0, pg_core_1.decimal)('purchase_price', { precision: 18, scale: 8 }).notNull(),
    currentValue: (0, pg_core_1.decimal)('current_value', { precision: 18, scale: 8 }).notNull(),
    performance: (0, pg_core_1.real)('performance').default(0),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Portfolio relations
exports.portfoliosRelations = (0, drizzle_orm_1.relations)(exports.portfolios, ({ one, many }) => ({
    user: one(exports.users, { fields: [exports.portfolios.userId], references: [exports.users.id] }),
    investments: many(exports.portfolioInvestments)
}));
exports.portfolioInvestmentsRelations = (0, drizzle_orm_1.relations)(exports.portfolioInvestments, ({ one }) => ({
    portfolio: one(exports.portfolios, { fields: [exports.portfolioInvestments.portfolioId], references: [exports.portfolios.id] })
}));
// User Profile Customization
exports.profileCustomizations = (0, pg_core_1.pgTable)('profile_customizations', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    customizationType: (0, pg_core_1.varchar)('customization_type', { length: 50 }).notNull(),
    customizationData: (0, pg_core_1.jsonb)('customization_data').notNull(),
    isActive: (0, pg_core_1.boolean)('is_active').default(true),
    purchasedAt: (0, pg_core_1.timestamp)('purchased_at').defaultNow(),
    expiresAt: (0, pg_core_1.timestamp)('expires_at'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// Profile Themes
exports.profileThemes = (0, pg_core_1.pgTable)('profile_themes', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 50 }).notNull(),
    displayName: (0, pg_core_1.varchar)('display_name', { length: 100 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    colorScheme: (0, pg_core_1.jsonb)('color_scheme').notNull(),
    backgroundImage: (0, pg_core_1.text)('background_image'),
    animations: (0, pg_core_1.jsonb)('animations'),
    price: (0, pg_core_1.decimal)('price', { precision: 18, scale: 8 }).default('0'),
    isUnlockable: (0, pg_core_1.boolean)('is_unlockable').default(false),
    unlockRequirements: (0, pg_core_1.jsonb)('unlock_requirements'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// Profile Badges
exports.profileBadges = (0, pg_core_1.pgTable)('profile_badges', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 50 }).notNull(),
    displayName: (0, pg_core_1.varchar)('display_name', { length: 100 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    iconUrl: (0, pg_core_1.text)('icon_url'),
    rarity: (0, pg_core_1.varchar)('rarity', { length: 20 }).default('common'),
    category: (0, pg_core_1.varchar)('category', { length: 50 }),
    requirements: (0, pg_core_1.jsonb)('requirements'),
    isAutoAwarded: (0, pg_core_1.boolean)('is_auto_awarded').default(false),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// User Badge Achievements
exports.userBadges = (0, pg_core_1.pgTable)('user_badges', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    badgeId: (0, pg_core_1.integer)('badge_id').references(() => exports.profileBadges.id).notNull(),
    awardedAt: (0, pg_core_1.timestamp)('awarded_at').defaultNow(),
    isDisplayed: (0, pg_core_1.boolean)('is_displayed').default(true),
    displayOrder: (0, pg_core_1.integer)('display_order').default(0)
});
// Relations
exports.profileCustomizationsRelations = (0, drizzle_orm_1.relations)(exports.profileCustomizations, ({ one }) => ({
    user: one(exports.users, { fields: [exports.profileCustomizations.userId], references: [exports.users.id] })
}));
exports.userBadgesRelations = (0, drizzle_orm_1.relations)(exports.userBadges, ({ one }) => ({
    user: one(exports.users, { fields: [exports.userBadges.userId], references: [exports.users.id] }),
    badge: one(exports.profileBadges, { fields: [exports.userBadges.badgeId], references: [exports.profileBadges.id] })
}));
// User Activity Tracking for Leaderboards
exports.userActivities = (0, pg_core_1.pgTable)('user_activities', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    guildId: (0, pg_core_1.varchar)('guild_id', { length: 20 }).notNull(),
    activityType: (0, pg_core_1.varchar)('activity_type', { length: 50 }).notNull(), // messages, voice_time, commands, reactions, etc.
    count: (0, pg_core_1.integer)('count').default(1),
    points: (0, pg_core_1.integer)('points').default(0),
    date: (0, pg_core_1.timestamp)('date').defaultNow(),
    metadata: (0, pg_core_1.jsonb)('metadata'), // Additional activity data
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// Leaderboard Configurations
exports.leaderboardConfigs = (0, pg_core_1.pgTable)('leaderboard_configs', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    guildId: (0, pg_core_1.varchar)('guild_id', { length: 20 }).notNull(),
    leaderboardType: (0, pg_core_1.varchar)('leaderboard_type', { length: 50 }).notNull(), // daily, weekly, monthly, all_time
    activityTypes: (0, pg_core_1.jsonb)('activity_types').notNull(), // Array of activity types to track
    pointsConfig: (0, pg_core_1.jsonb)('points_config').notNull(), // Points per activity type
    rewardsConfig: (0, pg_core_1.jsonb)('rewards_config'), // Rewards for top positions
    isActive: (0, pg_core_1.boolean)('is_active').default(true),
    resetFrequency: (0, pg_core_1.varchar)('reset_frequency', { length: 20 }).default('weekly'), // daily, weekly, monthly, never
    lastReset: (0, pg_core_1.timestamp)('last_reset').defaultNow(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Leaderboard Entries (calculated periodically)
exports.leaderboardEntries = (0, pg_core_1.pgTable)('leaderboard_entries', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    guildId: (0, pg_core_1.varchar)('guild_id', { length: 20 }).notNull(),
    leaderboardType: (0, pg_core_1.varchar)('leaderboard_type', { length: 50 }).notNull(),
    totalPoints: (0, pg_core_1.integer)('total_points').default(0),
    rank: (0, pg_core_1.integer)('rank').default(0),
    activityBreakdown: (0, pg_core_1.jsonb)('activity_breakdown'), // Points per activity type
    period: (0, pg_core_1.varchar)('period', { length: 50 }).notNull(), // e.g., "2025-01-13" for daily, "2025-W02" for weekly
    calculatedAt: (0, pg_core_1.timestamp)('calculated_at').defaultNow(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// Security Audit Logs
exports.auditLogs = (0, pg_core_1.pgTable)('audit_logs', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id),
    guildId: (0, pg_core_1.varchar)('guild_id', { length: 20 }),
    action: (0, pg_core_1.varchar)('action', { length: 100 }).notNull(),
    resourceType: (0, pg_core_1.varchar)('resource_type', { length: 50 }).notNull(),
    resourceId: (0, pg_core_1.varchar)('resource_id', { length: 100 }),
    oldValue: (0, pg_core_1.jsonb)('old_value'),
    newValue: (0, pg_core_1.jsonb)('new_value'),
    ipAddress: (0, pg_core_1.varchar)('ip_address', { length: 45 }),
    userAgent: (0, pg_core_1.text)('user_agent'),
    severity: (0, pg_core_1.varchar)('severity', { length: 20 }).default('info'), // info, warning, error, critical
    metadata: (0, pg_core_1.jsonb)('metadata'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// Security Alerts
exports.securityAlerts = (0, pg_core_1.pgTable)('security_alerts', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id),
    guildId: (0, pg_core_1.varchar)('guild_id', { length: 20 }),
    alertType: (0, pg_core_1.varchar)('alert_type', { length: 50 }).notNull(), // suspicious_activity, fraud_attempt, account_compromise
    severity: (0, pg_core_1.varchar)('severity', { length: 20 }).default('medium'), // low, medium, high, critical
    title: (0, pg_core_1.varchar)('title', { length: 200 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    metadata: (0, pg_core_1.jsonb)('metadata'),
    status: (0, pg_core_1.varchar)('status', { length: 20 }).default('active'), // active, investigating, resolved, false_positive
    investigatedBy: (0, pg_core_1.integer)('investigated_by').references(() => exports.users.id),
    investigatedAt: (0, pg_core_1.timestamp)('investigated_at'),
    resolvedAt: (0, pg_core_1.timestamp)('resolved_at'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// Two-Factor Authentication
exports.twoFactorAuth = (0, pg_core_1.pgTable)('two_factor_auth', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    secret: (0, pg_core_1.varchar)('secret', { length: 100 }).notNull(),
    backupCodes: (0, pg_core_1.jsonb)('backup_codes').notNull(),
    isEnabled: (0, pg_core_1.boolean)('is_enabled').default(false),
    lastUsed: (0, pg_core_1.timestamp)('last_used'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Fraud Detection Rules
exports.fraudDetectionRules = (0, pg_core_1.pgTable)('fraud_detection_rules', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    ruleType: (0, pg_core_1.varchar)('rule_type', { length: 50 }).notNull(), // velocity, pattern, threshold, anomaly
    conditions: (0, pg_core_1.jsonb)('conditions').notNull(),
    actions: (0, pg_core_1.jsonb)('actions').notNull(), // alert, block, investigate
    isActive: (0, pg_core_1.boolean)('is_active').default(true),
    severity: (0, pg_core_1.varchar)('severity', { length: 20 }).default('medium'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Insurance Claims
exports.insuranceClaims = (0, pg_core_1.pgTable)('insurance_claims', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    claimType: (0, pg_core_1.varchar)('claim_type', { length: 50 }).notNull(), // bot_exploit, fraud_loss, system_error
    amount: (0, pg_core_1.decimal)('amount', { precision: 18, scale: 8 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    evidence: (0, pg_core_1.jsonb)('evidence'),
    status: (0, pg_core_1.varchar)('status', { length: 20 }).default('pending'), // pending, investigating, approved, denied
    approvedAmount: (0, pg_core_1.decimal)('approved_amount', { precision: 18, scale: 8 }),
    approvedBy: (0, pg_core_1.integer)('approved_by').references(() => exports.users.id),
    processedAt: (0, pg_core_1.timestamp)('processed_at'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Onboarding progress tracking
exports.onboardingProgress = (0, pg_core_1.pgTable)('onboarding_progress', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).unique().notNull(),
    currentStep: (0, pg_core_1.integer)('current_step').notNull().default(0),
    isCompleted: (0, pg_core_1.boolean)('is_completed').default(false),
    stepsCompleted: (0, pg_core_1.text)('steps_completed').notNull().default('[]'), // JSON array
    badgesEarned: (0, pg_core_1.text)('badges_earned').notNull().default('[]'), // JSON array
    startedAt: (0, pg_core_1.timestamp)('started_at').defaultNow(),
    completedAt: (0, pg_core_1.timestamp)('completed_at'),
    skipped: (0, pg_core_1.boolean)('skipped').default(false),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// Achievement badges
exports.achievementBadges = (0, pg_core_1.pgTable)('achievement_badges', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    badgeId: (0, pg_core_1.varchar)('badge_id', { length: 50 }).unique().notNull(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    emoji: (0, pg_core_1.varchar)('emoji', { length: 10 }),
    rarity: (0, pg_core_1.varchar)('rarity', { length: 20 }).default('common'),
    category: (0, pg_core_1.varchar)('category', { length: 50 }),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// User achievement badges (many-to-many relationship)
exports.userAchievementBadges = (0, pg_core_1.pgTable)('user_achievement_badges', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    badgeId: (0, pg_core_1.varchar)('badge_id', { length: 50 }).references(() => exports.achievementBadges.badgeId).notNull(),
    reason: (0, pg_core_1.text)('reason'),
    awardedAt: (0, pg_core_1.timestamp)('awarded_at').defaultNow(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// Activity Relations
exports.userActivitiesRelations = (0, drizzle_orm_1.relations)(exports.userActivities, ({ one }) => ({
    user: one(exports.users, { fields: [exports.userActivities.userId], references: [exports.users.id] })
}));
exports.leaderboardConfigsRelations = (0, drizzle_orm_1.relations)(exports.leaderboardConfigs, ({ many }) => ({
    entries: many(exports.leaderboardEntries)
}));
exports.leaderboardEntriesRelations = (0, drizzle_orm_1.relations)(exports.leaderboardEntries, ({ one }) => ({
    user: one(exports.users, { fields: [exports.leaderboardEntries.userId], references: [exports.users.id] })
}));
exports.auditLogsRelations = (0, drizzle_orm_1.relations)(exports.auditLogs, ({ one }) => ({
    user: one(exports.users, { fields: [exports.auditLogs.userId], references: [exports.users.id] })
}));
exports.securityAlertsRelations = (0, drizzle_orm_1.relations)(exports.securityAlerts, ({ one }) => ({
    user: one(exports.users, { fields: [exports.securityAlerts.userId], references: [exports.users.id] }),
    investigatedBy: one(exports.users, { fields: [exports.securityAlerts.investigatedBy], references: [exports.users.id] })
}));
exports.twoFactorAuthRelations = (0, drizzle_orm_1.relations)(exports.twoFactorAuth, ({ one }) => ({
    user: one(exports.users, { fields: [exports.twoFactorAuth.userId], references: [exports.users.id] })
}));
exports.insuranceClaimsRelations = (0, drizzle_orm_1.relations)(exports.insuranceClaims, ({ one }) => ({
    user: one(exports.users, { fields: [exports.insuranceClaims.userId], references: [exports.users.id] }),
    approvedBy: one(exports.users, { fields: [exports.insuranceClaims.approvedBy], references: [exports.users.id] })
}));
// Note: onboardingProgress table already defined above
exports.onboardingProgressRelations = (0, drizzle_orm_1.relations)(exports.onboardingProgress, ({ one }) => ({
    user: one(exports.users, { fields: [exports.onboardingProgress.userId], references: [exports.users.id] })
}));
// User Progression System - VexiumVerse XP System
exports.userProgression = (0, pg_core_1.pgTable)('user_progression', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull().unique(),
    // Category XP (separate buckets)
    skillXp: (0, pg_core_1.integer)('skill_xp').notNull().default(0),
    financialXp: (0, pg_core_1.integer)('financial_xp').notNull().default(0),
    lifestyleXp: (0, pg_core_1.integer)('lifestyle_xp').notNull().default(0),
    affinityXp: (0, pg_core_1.integer)('affinity_xp').notNull().default(0),
    // Global level and progression
    level: (0, pg_core_1.integer)('level').notNull().default(1),
    lastLevelupAt: (0, pg_core_1.timestamp)('last_levelup_at'),
    activeBoosterUntil: (0, pg_core_1.timestamp)('active_booster_until'),
    // Legacy fields (keeping for compatibility)
    xp: (0, pg_core_1.integer)('xp').notNull().default(0),
    totalXp: (0, pg_core_1.integer)('total_xp').notNull().default(0),
    unlockedFeatures: (0, pg_core_1.text)('unlocked_features').notNull().default('[]'), // JSON array
    achievements: (0, pg_core_1.text)('achievements').notNull().default('[]'), // JSON array
    prestigeLevel: (0, pg_core_1.integer)('prestige_level').notNull().default(0),
    lastLevelUp: (0, pg_core_1.timestamp)('last_level_up').defaultNow(),
    streakDays: (0, pg_core_1.integer)('streak_days').notNull().default(0),
    lastActivity: (0, pg_core_1.timestamp)('last_activity').defaultNow(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
// XP Audit Log - tracks all XP changes for transparency and anti-abuse
exports.xpAuditLogs = (0, pg_core_1.pgTable)('xp_audit_logs', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    source: (0, pg_core_1.varchar)('source', { length: 50 }).notNull(), // work, daily, deposit, loan_payment, interest, vitals_restore, system
    deltaSkill: (0, pg_core_1.integer)('delta_skill').default(0),
    deltaFinancial: (0, pg_core_1.integer)('delta_financial').default(0),
    deltaLifestyle: (0, pg_core_1.integer)('delta_lifestyle').default(0),
    deltaAffinity: (0, pg_core_1.integer)('delta_affinity').default(0),
    globalBefore: (0, pg_core_1.integer)('global_before').notNull(),
    globalAfter: (0, pg_core_1.integer)('global_after').notNull(),
    levelBefore: (0, pg_core_1.integer)('level_before').notNull(),
    levelAfter: (0, pg_core_1.integer)('level_after').notNull(),
    metadata: (0, pg_core_1.jsonb)('metadata'), // streakDay, debuffsApplied, jobType, amounts, etc.
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
// Confetti Preferences for Achievement Celebrations
exports.confettiPreferences = (0, pg_core_1.pgTable)('confetti_preferences', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull().unique(),
    preferredStyle: (0, pg_core_1.varchar)('preferred_style', { length: 20 }).default('celebration'),
    intensity: (0, pg_core_1.real)('intensity').default(1.0),
    includeUserEmoji: (0, pg_core_1.boolean)('include_user_emoji').default(true),
    favoriteEmoji: (0, pg_core_1.varchar)('favorite_emoji', { length: 10 }).default('🎉'),
    soundEnabled: (0, pg_core_1.boolean)('sound_enabled').default(true),
    animationSpeed: (0, pg_core_1.varchar)('animation_speed', { length: 20 }).default('normal'),
    customEmojis: (0, pg_core_1.jsonb)('custom_emojis').default([]),
    stylePreferences: (0, pg_core_1.jsonb)('style_preferences').default({}),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow(),
    updatedAt: (0, pg_core_1.timestamp)('updated_at').defaultNow()
});
exports.userProgressionRelations = (0, drizzle_orm_1.relations)(exports.userProgression, ({ one }) => ({
    user: one(exports.users, { fields: [exports.userProgression.userId], references: [exports.users.id] })
}));
// Housing System Tables
exports.houses = (0, pg_core_1.pgTable)('houses', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    tier: (0, pg_core_1.varchar)('tier', { length: 20 }),
    price: (0, pg_core_1.decimal)('price', { precision: 10, scale: 2 }).notNull(),
    rooms: (0, pg_core_1.integer)('rooms').default(1),
    gridSize: (0, pg_core_1.integer)('grid_size').default(16),
    imageUrl: (0, pg_core_1.text)('image_url'),
    description: (0, pg_core_1.text)('description'),
    requiredLevel: (0, pg_core_1.integer)('required_level').default(1),
    unlockable: (0, pg_core_1.boolean)('unlockable').default(true),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
exports.userHouses = (0, pg_core_1.pgTable)('user_houses', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    houseId: (0, pg_core_1.integer)('house_id').references(() => exports.houses.id).notNull(),
    isActive: (0, pg_core_1.boolean)('is_active').default(true),
    purchasedAt: (0, pg_core_1.timestamp)('purchased_at').defaultNow()
});
exports.userRooms = (0, pg_core_1.pgTable)('user_rooms', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userHouseId: (0, pg_core_1.integer)('user_house_id').references(() => exports.userHouses.id).notNull(),
    roomNumber: (0, pg_core_1.integer)('room_number').notNull(),
    roomType: (0, pg_core_1.varchar)('room_type', { length: 50 }).default('living_room'),
    flooringId: (0, pg_core_1.integer)('flooring_id'),
    wallpaperId: (0, pg_core_1.integer)('wallpaper_id'),
    lightingId: (0, pg_core_1.integer)('lighting_id'),
    theme: (0, pg_core_1.varchar)('theme', { length: 50 }),
    gridWidth: (0, pg_core_1.integer)('grid_width').default(16),
    gridHeight: (0, pg_core_1.integer)('grid_height').default(16)
});
exports.furnitureCatalog = (0, pg_core_1.pgTable)('furniture_catalog', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 200 }).notNull(),
    category: (0, pg_core_1.varchar)('category', { length: 50 }).notNull(),
    subcategory: (0, pg_core_1.varchar)('subcategory', { length: 50 }),
    imageUrl: (0, pg_core_1.text)('image_url').notNull(),
    thumbnailUrl: (0, pg_core_1.text)('thumbnail_url'),
    price: (0, pg_core_1.decimal)('price', { precision: 10, scale: 2 }).notNull(),
    size: (0, pg_core_1.varchar)('size', { length: 20 }),
    canRotate: (0, pg_core_1.boolean)('can_rotate').default(true),
    rarity: (0, pg_core_1.varchar)('rarity', { length: 20 }).default('common'),
    bonuses: (0, pg_core_1.jsonb)('bonuses'),
    description: (0, pg_core_1.text)('description'),
    tradeable: (0, pg_core_1.boolean)('tradeable').default(true),
    craftable: (0, pg_core_1.boolean)('craftable').default(false),
    requiredLevel: (0, pg_core_1.integer)('required_level').default(1),
    stock: (0, pg_core_1.integer)('stock'),
    tags: (0, pg_core_1.jsonb)('tags'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
exports.userFurnitureInventory = (0, pg_core_1.pgTable)('user_furniture_inventory', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    furnitureId: (0, pg_core_1.integer)('furniture_id').references(() => exports.furnitureCatalog.id).notNull(),
    quantity: (0, pg_core_1.integer)('quantity').default(1),
    acquiredAt: (0, pg_core_1.timestamp)('acquired_at').defaultNow(),
    source: (0, pg_core_1.varchar)('source', { length: 50 })
});
exports.roomFurniturePlacements = (0, pg_core_1.pgTable)('room_furniture_placements', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userRoomId: (0, pg_core_1.integer)('user_room_id').references(() => exports.userRooms.id).notNull(),
    inventoryItemId: (0, pg_core_1.integer)('inventory_item_id').references(() => exports.userFurnitureInventory.id).notNull(),
    positionX: (0, pg_core_1.integer)('position_x').notNull(),
    positionY: (0, pg_core_1.integer)('position_y').notNull(),
    rotation: (0, pg_core_1.integer)('rotation').default(0),
    layer: (0, pg_core_1.integer)('layer').default(1),
    placedAt: (0, pg_core_1.timestamp)('placed_at').defaultNow()
});
// Pet System Tables
exports.petSpecies = (0, pg_core_1.pgTable)('pet_species', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    category: (0, pg_core_1.varchar)('category', { length: 50 }).notNull(),
    subcategory: (0, pg_core_1.varchar)('subcategory', { length: 50 }),
    rarity: (0, pg_core_1.varchar)('rarity', { length: 20 }).default('common'),
    basePrice: (0, pg_core_1.decimal)('base_price', { precision: 10, scale: 2 }).notNull(),
    imageUrlMale: (0, pg_core_1.text)('image_url_male'),
    imageUrlFemale: (0, pg_core_1.text)('image_url_female'),
    description: (0, pg_core_1.text)('description'),
    baseBonuses: (0, pg_core_1.jsonb)('base_bonuses'),
    evolvesTo: (0, pg_core_1.integer)('evolves_to'),
    evolvesAtLevel: (0, pg_core_1.integer)('evolves_at_level'),
    breedable: (0, pg_core_1.boolean)('breedable').default(true),
    requiredLevel: (0, pg_core_1.integer)('required_level').default(1),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
exports.userPets = (0, pg_core_1.pgTable)('user_pets', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    speciesId: (0, pg_core_1.integer)('species_id').references(() => exports.petSpecies.id).notNull(),
    name: (0, pg_core_1.varchar)('name', { length: 50 }),
    nickname: (0, pg_core_1.varchar)('nickname', { length: 50 }),
    gender: (0, pg_core_1.varchar)('gender', { length: 10 }),
    level: (0, pg_core_1.integer)('level').default(1),
    experience: (0, pg_core_1.integer)('experience').default(0),
    age: (0, pg_core_1.integer)('age').default(0),
    hunger: (0, pg_core_1.integer)('hunger').default(100),
    happiness: (0, pg_core_1.integer)('happiness').default(100),
    health: (0, pg_core_1.integer)('health').default(100),
    energy: (0, pg_core_1.integer)('energy').default(100),
    cleanliness: (0, pg_core_1.integer)('cleanliness').default(100),
    genetics: (0, pg_core_1.jsonb)('genetics'),
    collarId: (0, pg_core_1.integer)('collar_id'),
    accessoryId: (0, pg_core_1.integer)('accessory_id'),
    outfitId: (0, pg_core_1.integer)('outfit_id'),
    abilities: (0, pg_core_1.jsonb)('abilities'),
    isActive: (0, pg_core_1.boolean)('is_active').default(false),
    isEgg: (0, pg_core_1.boolean)('is_egg').default(false),
    tradeable: (0, pg_core_1.boolean)('tradeable').default(true),
    adoptedAt: (0, pg_core_1.timestamp)('adopted_at').defaultNow(),
    lastFed: (0, pg_core_1.timestamp)('last_fed').defaultNow(),
    lastPlayed: (0, pg_core_1.timestamp)('last_played'),
    lastGroomed: (0, pg_core_1.timestamp)('last_groomed'),
    lastDecay: (0, pg_core_1.timestamp)('last_decay').defaultNow(),
    parent1Id: (0, pg_core_1.integer)('parent1_id'),
    parent2Id: (0, pg_core_1.integer)('parent2_id')
});
exports.petInventoryCatalog = (0, pg_core_1.pgTable)('pet_inventory_catalog', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    category: (0, pg_core_1.varchar)('category', { length: 50 }).notNull(),
    imageUrl: (0, pg_core_1.text)('image_url'),
    effect: (0, pg_core_1.jsonb)('effect'),
    price: (0, pg_core_1.decimal)('price', { precision: 10, scale: 2 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
exports.userPetInventory = (0, pg_core_1.pgTable)('user_pet_inventory', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    itemId: (0, pg_core_1.integer)('item_id').references(() => exports.petInventoryCatalog.id).notNull(),
    quantity: (0, pg_core_1.integer)('quantity').default(1),
    acquiredAt: (0, pg_core_1.timestamp)('acquired_at').defaultNow()
});
exports.petActivities = (0, pg_core_1.pgTable)('pet_activities', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    petId: (0, pg_core_1.integer)('pet_id').references(() => exports.userPets.id).notNull(),
    activityType: (0, pg_core_1.varchar)('activity_type', { length: 50 }).notNull(),
    result: (0, pg_core_1.jsonb)('result'),
    timestamp: (0, pg_core_1.timestamp)('timestamp').defaultNow()
});
exports.carCatalog = (0, pg_core_1.pgTable)('car_catalog', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    name: (0, pg_core_1.varchar)('name', { length: 100 }).notNull(),
    category: (0, pg_core_1.varchar)('category', { length: 50 }).notNull(),
    brand: (0, pg_core_1.varchar)('brand', { length: 50 }).notNull(),
    priceUsd: (0, pg_core_1.decimal)('price_usd', { precision: 10, scale: 2 }).notNull(),
    description: (0, pg_core_1.text)('description'),
    imageUrl: (0, pg_core_1.text)('image_url'),
    mentalDecayReduction: (0, pg_core_1.decimal)('mental_decay_reduction', { precision: 5, scale: 2 }).default('0'),
    hygieneDecayReduction: (0, pg_core_1.decimal)('hygiene_decay_reduction', { precision: 5, scale: 2 }).default('0'),
    xpBonus: (0, pg_core_1.decimal)('xp_bonus', { precision: 5, scale: 2 }).default('0'),
    workPayoutBonus: (0, pg_core_1.decimal)('work_payout_bonus', { precision: 5, scale: 2 }).default('0'),
    rarity: (0, pg_core_1.varchar)('rarity', { length: 20 }).notNull(),
    createdAt: (0, pg_core_1.timestamp)('created_at').defaultNow()
});
exports.userCars = (0, pg_core_1.pgTable)('user_cars', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userId: (0, pg_core_1.integer)('user_id').references(() => exports.users.id).notNull(),
    carId: (0, pg_core_1.integer)('car_id').references(() => exports.carCatalog.id).notNull(),
    purchasePrice: (0, pg_core_1.decimal)('purchase_price', { precision: 10, scale: 2 }).notNull(),
    downPayment: (0, pg_core_1.decimal)('down_payment', { precision: 10, scale: 2 }).notNull(),
    loanAmount: (0, pg_core_1.decimal)('loan_amount', { precision: 10, scale: 2 }).notNull(),
    interestRate: (0, pg_core_1.decimal)('interest_rate', { precision: 5, scale: 2 }).notNull(),
    paymentFrequency: (0, pg_core_1.varchar)('payment_frequency', { length: 20 }).notNull(),
    paymentsRemaining: (0, pg_core_1.integer)('payments_remaining').notNull(),
    paymentAmount: (0, pg_core_1.decimal)('payment_amount', { precision: 10, scale: 2 }).notNull(),
    nextPaymentDue: (0, pg_core_1.timestamp)('next_payment_due').notNull(),
    isPaidOff: (0, pg_core_1.boolean)('is_paid_off').default(false),
    totalPaid: (0, pg_core_1.decimal)('total_paid', { precision: 10, scale: 2 }).default('0'),
    carData: (0, pg_core_1.text)('car_data'),
    purchasedAt: (0, pg_core_1.timestamp)('purchased_at').defaultNow(),
    paidOffAt: (0, pg_core_1.timestamp)('paid_off_at')
});
exports.carPaymentHistory = (0, pg_core_1.pgTable)('car_payment_history', {
    id: (0, pg_core_1.serial)('id').primaryKey(),
    userCarId: (0, pg_core_1.integer)('user_car_id').references(() => exports.userCars.id).notNull(),
    paymentAmount: (0, pg_core_1.decimal)('payment_amount', { precision: 10, scale: 2 }).notNull(),
    principalAmount: (0, pg_core_1.decimal)('principal_amount', { precision: 10, scale: 2 }).notNull(),
    interestAmount: (0, pg_core_1.decimal)('interest_amount', { precision: 10, scale: 2 }).notNull(),
    remainingBalance: (0, pg_core_1.decimal)('remaining_balance', { precision: 10, scale: 2 }).notNull(),
    paymentDate: (0, pg_core_1.timestamp)('payment_date').defaultNow()
});
exports.xpAuditLogsRelations = (0, drizzle_orm_1.relations)(exports.xpAuditLogs, ({ one }) => ({
    user: one(exports.users, { fields: [exports.xpAuditLogs.userId], references: [exports.users.id] })
}));
exports.confettiPreferencesRelations = (0, drizzle_orm_1.relations)(exports.confettiPreferences, ({ one }) => ({
    user: one(exports.users, { fields: [exports.confettiPreferences.userId], references: [exports.users.id] })
}));
