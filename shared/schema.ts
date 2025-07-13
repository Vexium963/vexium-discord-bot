import { pgTable, serial, text, integer, boolean, timestamp, decimal, jsonb, varchar, real } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table
export const users = pgTable('users', {
    id: serial('id').primaryKey(),
    discordId: varchar('discord_id', { length: 20 }).unique().notNull(),
    username: varchar('username', { length: 50 }).notNull(),
    discriminator: varchar('discriminator', { length: 10 }),
    avatarUrl: text('avatar_url'),
    isVerified: boolean('is_verified').default(false),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// User profiles
export const profiles = pgTable('profiles', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    firstName: varchar('first_name', { length: 50 }),
    lastName: varchar('last_name', { length: 50 }),
    age: integer('age'),
    gender: varchar('gender', { length: 20 }),
    race: varchar('race', { length: 50 }),
    location: varchar('location', { length: 100 }),
    biography: text('biography'),
    profilePicture: text('profile_picture'),
    // Enhanced customization fields
    customTitle: varchar('custom_title', { length: 100 }),
    favoriteColor: varchar('favorite_color', { length: 7 }).default('#9945ff'),
    profileTheme: varchar('profile_theme', { length: 20 }).default('default'),
    profileBanner: text('profile_banner'),
    customStatus: varchar('custom_status', { length: 200 }),
    socialLinks: jsonb('social_links'),
    achievements: jsonb('achievements'),
    profileBadges: jsonb('profile_badges'),
    profileSettings: jsonb('profile_settings'),
    profileStats: jsonb('profile_stats'),
    privacySettings: jsonb('privacy_settings'),
    displayPreferences: jsonb('display_preferences'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Server configurations
export const servers = pgTable('servers', {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).unique().notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    economyEnabled: boolean('economy_enabled').default(false),
    ticketCategoryId: varchar('ticket_category_id', { length: 20 }),
    verificationRoleId: varchar('verification_role_id', { length: 20 }),
    settings: jsonb('settings'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Wallets
export const wallets = pgTable('wallets', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    phantomAddress: varchar('phantom_address', { length: 50 }),
    vexiumBalance: decimal('vexium_balance', { precision: 18, scale: 8 }).default('0'),
    isLinked: boolean('is_linked').default(false),
    lastTransactionHash: varchar('last_transaction_hash', { length: 100 }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Marketplace listings
export const marketplaceListings = pgTable('marketplace_listings', {
    id: serial('id').primaryKey(),
    sellerId: integer('seller_id').references(() => users.id).notNull(),
    itemName: varchar('item_name', { length: 100 }).notNull(),
    description: text('description'),
    price: decimal('price', { precision: 18, scale: 8 }).notNull(),
    category: varchar('category', { length: 50 }),
    isAuction: boolean('is_auction').default(false),
    auctionEndTime: timestamp('auction_end_time'),
    highestBid: decimal('highest_bid', { precision: 18, scale: 8 }),
    highestBidderId: integer('highest_bidder_id').references(() => users.id),
    status: varchar('status', { length: 20 }).default('active'),
    imageUrl: text('image_url'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Banking accounts
export const bankingAccounts = pgTable('banking_accounts', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    accountNumber: varchar('account_number', { length: 20 }).unique().notNull(),
    balance: decimal('balance', { precision: 18, scale: 8 }).default('0'),
    interestRate: decimal('interest_rate', { precision: 5, scale: 4 }).default('0.05'),
    creditScore: integer('credit_score').default(600),
    lastInterestCalculation: timestamp('last_interest_calculation').defaultNow(),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Loans
export const loans = pgTable('loans', {
    id: serial('id').primaryKey(),
    borrowerId: integer('borrower_id').references(() => users.id).notNull(),
    lenderId: integer('lender_id').references(() => users.id),
    amount: decimal('amount', { precision: 18, scale: 8 }).notNull(),
    interestRate: decimal('interest_rate', { precision: 5, scale: 4 }).notNull(),
    term: integer('term').notNull(), // in days
    monthlyPayment: decimal('monthly_payment', { precision: 18, scale: 8 }),
    remainingBalance: decimal('remaining_balance', { precision: 18, scale: 8 }),
    status: varchar('status', { length: 20 }).default('pending'),
    dueDate: timestamp('due_date'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Investments
export const investments = pgTable('investments', {
    id: serial('id').primaryKey(),
    investorId: integer('investor_id').references(() => users.id).notNull(),
    investmentType: varchar('investment_type', { length: 50 }).notNull(),
    amount: decimal('amount', { precision: 18, scale: 8 }).notNull(),
    currentValue: decimal('current_value', { precision: 18, scale: 8 }),
    expectedReturn: decimal('expected_return', { precision: 5, scale: 4 }),
    maturityDate: timestamp('maturity_date'),
    status: varchar('status', { length: 20 }).default('active'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Transactions
export const transactions = pgTable('transactions', {
    id: serial('id').primaryKey(),
    fromUserId: integer('from_user_id').references(() => users.id),
    toUserId: integer('to_user_id').references(() => users.id),
    amount: decimal('amount', { precision: 18, scale: 8 }).notNull(),
    transactionType: varchar('transaction_type', { length: 50 }).notNull(),
    description: text('description'),
    blockchainHash: varchar('blockchain_hash', { length: 100 }),
    status: varchar('status', { length: 20 }).default('pending'),
    createdAt: timestamp('created_at').defaultNow()
});

// Tickets
export const tickets = pgTable('tickets', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    channelId: varchar('channel_id', { length: 20 }).unique().notNull(),
    serverId: integer('server_id').references(() => servers.id).notNull(),
    ticketType: varchar('ticket_type', { length: 50 }).default('verification'),
    status: varchar('status', { length: 20 }).default('open'),
    staffId: integer('staff_id').references(() => users.id),
    createdAt: timestamp('created_at').defaultNow(),
    closedAt: timestamp('closed_at')
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
    profile: one(profiles, { fields: [users.id], references: [profiles.userId] }),
    wallet: one(wallets, { fields: [users.id], references: [wallets.userId] }),
    bankingAccount: one(bankingAccounts, { fields: [users.id], references: [bankingAccounts.userId] }),
    marketplaceListings: many(marketplaceListings),
    loans: many(loans),
    investments: many(investments),
    tickets: many(tickets),
    jailRecords: many(jailRecords)
}));

export const profilesRelations = relations(profiles, ({ one }) => ({
    user: one(users, { fields: [profiles.userId], references: [users.id] })
}));

export const walletsRelations = relations(wallets, ({ one }) => ({
    user: one(users, { fields: [wallets.userId], references: [users.id] })
}));

export const serversRelations = relations(servers, ({ many }) => ({
    tickets: many(tickets)
}));

export const marketplaceListingsRelations = relations(marketplaceListings, ({ one }) => ({
    seller: one(users, { fields: [marketplaceListings.sellerId], references: [users.id] }),
    highestBidder: one(users, { fields: [marketplaceListings.highestBidderId], references: [users.id] })
}));

export const bankingAccountsRelations = relations(bankingAccounts, ({ one }) => ({
    user: one(users, { fields: [bankingAccounts.userId], references: [users.id] })
}));

export const loansRelations = relations(loans, ({ one }) => ({
    borrower: one(users, { fields: [loans.borrowerId], references: [users.id] }),
    lender: one(users, { fields: [loans.lenderId], references: [users.id] })
}));

export const investmentsRelations = relations(investments, ({ one }) => ({
    investor: one(users, { fields: [investments.investorId], references: [users.id] })
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
    fromUser: one(users, { fields: [transactions.fromUserId], references: [users.id] }),
    toUser: one(users, { fields: [transactions.toUserId], references: [users.id] })
}));

export const ticketsRelations = relations(tickets, ({ one }) => ({
    user: one(users, { fields: [tickets.userId], references: [users.id] }),
    server: one(servers, { fields: [tickets.serverId], references: [servers.id] }),
    staff: one(users, { fields: [tickets.staffId], references: [users.id] })
}));

export const jailRecordsRelations = relations(jailRecords, ({ one }) => ({
    user: one(users, { fields: [jailRecords.userId], references: [users.id] })
}));

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = typeof profiles.$inferInsert;
export type Server = typeof servers.$inferSelect;
export type InsertServer = typeof servers.$inferInsert;
export type Wallet = typeof wallets.$inferSelect;
export type InsertWallet = typeof wallets.$inferInsert;
export type MarketplaceListing = typeof marketplaceListings.$inferSelect;
export type InsertMarketplaceListing = typeof marketplaceListings.$inferInsert;
export type BankingAccount = typeof bankingAccounts.$inferSelect;
export type InsertBankingAccount = typeof bankingAccounts.$inferInsert;
export type Loan = typeof loans.$inferSelect;
export type InsertLoan = typeof loans.$inferInsert;
export type Investment = typeof investments.$inferSelect;
export type InsertInvestment = typeof investments.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = typeof transactions.$inferInsert;
export type Ticket = typeof tickets.$inferSelect;
export type InsertTicket = typeof tickets.$inferInsert;

// Investment Portfolios
export const portfolios = pgTable('portfolios', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    strategy: varchar('strategy', { length: 50 }).notNull(),
    strategyName: varchar('strategy_name', { length: 100 }).notNull(),
    description: text('description'),
    expectedReturn: real('expected_return').notNull(),
    riskLevel: integer('risk_level').notNull(),
    targetAllocation: jsonb('target_allocation').notNull(),
    currentAllocation: jsonb('current_allocation').notNull(),
    totalValue: decimal('total_value', { precision: 18, scale: 8 }).default('0'),
    totalInvested: decimal('total_invested', { precision: 18, scale: 8 }).default('0'),
    performance: jsonb('performance'),
    lastRebalance: timestamp('last_rebalance').defaultNow(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Portfolio Investments (individual investments within portfolios)
export const portfolioInvestments = pgTable('portfolio_investments', {
    id: serial('id').primaryKey(),
    portfolioId: integer('portfolio_id').references(() => portfolios.id).notNull(),
    assetType: varchar('asset_type', { length: 50 }).notNull(),
    amount: decimal('amount', { precision: 18, scale: 8 }).notNull(),
    purchasePrice: decimal('purchase_price', { precision: 18, scale: 8 }).notNull(),
    currentValue: decimal('current_value', { precision: 18, scale: 8 }).notNull(),
    performance: real('performance').default(0),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Portfolio relations
export const portfoliosRelations = relations(portfolios, ({ one, many }) => ({
    user: one(users, { fields: [portfolios.userId], references: [users.id] }),
    investments: many(portfolioInvestments)
}));

export const portfolioInvestmentsRelations = relations(portfolioInvestments, ({ one }) => ({
    portfolio: one(portfolios, { fields: [portfolioInvestments.portfolioId], references: [portfolios.id] })
}));

// Jail records for tracking user arrests and sentences
export const jailRecords = pgTable('jail_records', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    crime: varchar('crime', { length: 50 }).notNull(), // rob, heist, launder, slut, steal
    sentence: integer('sentence').notNull(), // sentence time in minutes
    fine: decimal('fine', { precision: 18, scale: 8 }).default('0'),
    jailedAt: timestamp('jailed_at').defaultNow(),
    releaseTime: timestamp('release_time').notNull(),
    isReleased: boolean('is_released').default(false),
    bailAmount: decimal('bail_amount', { precision: 18, scale: 8 }),
    bailPaid: boolean('bail_paid').default(false),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// User Profile Customization
export const profileCustomizations = pgTable('profile_customizations', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    customizationType: varchar('customization_type', { length: 50 }).notNull(),
    customizationData: jsonb('customization_data').notNull(),
    isActive: boolean('is_active').default(true),
    purchasedAt: timestamp('purchased_at').defaultNow(),
    expiresAt: timestamp('expires_at'),
    createdAt: timestamp('created_at').defaultNow()
});

// Profile Themes
export const profileThemes = pgTable('profile_themes', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 50 }).notNull(),
    displayName: varchar('display_name', { length: 100 }).notNull(),
    description: text('description'),
    colorScheme: jsonb('color_scheme').notNull(),
    backgroundImage: text('background_image'),
    animations: jsonb('animations'),
    price: decimal('price', { precision: 18, scale: 8 }).default('0'),
    isUnlockable: boolean('is_unlockable').default(false),
    unlockRequirements: jsonb('unlock_requirements'),
    createdAt: timestamp('created_at').defaultNow()
});

// Profile Badges
export const profileBadges = pgTable('profile_badges', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 50 }).notNull(),
    displayName: varchar('display_name', { length: 100 }).notNull(),
    description: text('description'),
    iconUrl: text('icon_url'),
    rarity: varchar('rarity', { length: 20 }).default('common'),
    category: varchar('category', { length: 50 }),
    requirements: jsonb('requirements'),
    isAutoAwarded: boolean('is_auto_awarded').default(false),
    createdAt: timestamp('created_at').defaultNow()
});

// User Badge Achievements
export const userBadges = pgTable('user_badges', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    badgeId: integer('badge_id').references(() => profileBadges.id).notNull(),
    awardedAt: timestamp('awarded_at').defaultNow(),
    isDisplayed: boolean('is_displayed').default(true),
    displayOrder: integer('display_order').default(0)
});

// Relations
export const profileCustomizationsRelations = relations(profileCustomizations, ({ one }) => ({
    user: one(users, { fields: [profileCustomizations.userId], references: [users.id] })
}));

export const userBadgesRelations = relations(userBadges, ({ one }) => ({
    user: one(users, { fields: [userBadges.userId], references: [users.id] }),
    badge: one(profileBadges, { fields: [userBadges.badgeId], references: [profileBadges.id] })
}));

// Portfolio types
export type Portfolio = typeof portfolios.$inferSelect;
export type InsertPortfolio = typeof portfolios.$inferInsert;
export type PortfolioInvestment = typeof portfolioInvestments.$inferSelect;
export type InsertPortfolioInvestment = typeof portfolioInvestments.$inferInsert;
export type ProfileCustomization = typeof profileCustomizations.$inferSelect;
export type InsertProfileCustomization = typeof profileCustomizations.$inferInsert;
export type ProfileTheme = typeof profileThemes.$inferSelect;
export type InsertProfileTheme = typeof profileThemes.$inferInsert;
export type ProfileBadge = typeof profileBadges.$inferSelect;
export type InsertProfileBadge = typeof profileBadges.$inferInsert;
export type UserBadge = typeof userBadges.$inferSelect;
export type InsertUserBadge = typeof userBadges.$inferInsert;
export type JailRecord = typeof jailRecords.$inferSelect;
export type InsertJailRecord = typeof jailRecords.$inferInsert;
