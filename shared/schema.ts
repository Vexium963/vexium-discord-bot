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
    // Activity tracking fields
    totalMessages: integer('total_messages').default(0),
    totalVoiceTime: integer('total_voice_time').default(0), // in minutes
    totalCommands: integer('total_commands').default(0),
    totalReactions: integer('total_reactions').default(0),
    lastActivity: timestamp('last_activity').defaultNow(),
    // Security fields
    lastLogin: timestamp('last_login'),
    lastIpAddress: varchar('last_ip_address', { length: 45 }),
    failedLoginAttempts: integer('failed_login_attempts').default(0),
    isLocked: boolean('is_locked').default(false),
    lockedUntil: timestamp('locked_until'),
    twoFactorEnabled: boolean('two_factor_enabled').default(false),
    // Token tracking for economy
    dailyStreak: integer('daily_streak').default(0),
    lastDailyClaim: timestamp('last_daily_claim'),
    lastWorkTimes: jsonb('last_work_times'),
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
    // Jewelry system - equipped item for status/reputation bonuses
    equippedJewelry: varchar('equipped_jewelry', { length: 100 }),
    // Player Vitality System - stored as JSON text
    vitals: text('vitals'),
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
    vexiumBalance: decimal('balance', { precision: 18, scale: 8 }).default('0'),
    isLinked: boolean('is_linked').default(false),
    lastDailyClaim: timestamp('last_daily_claim'),
    dailyStreak: integer('daily_streak').default(0),
    lastWorkTimes: text('last_work_times'),
    lastTransactionHash: varchar('last_transaction_hash', { length: 100 }),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Marketplace listings
export const marketplaceListings = pgTable('marketplace_listings', {
    id: serial('id').primaryKey(),
    sellerId: integer('seller_id').references(() => users.id).notNull(),
    title: varchar('title', { length: 100 }).notNull(),
    description: text('description'),
    price: decimal('price', { precision: 18, scale: 8 }).notNull(),
    category: varchar('category', { length: 50 }),
    isAuction: boolean('is_auction').default(false),
    auctionEndTime: timestamp('auction_end_time'),
    highestBid: decimal('highest_bid', { precision: 18, scale: 8 }),
    highestBidderId: integer('highest_bidder_id').references(() => users.id),
    currentBid: decimal('current_bid', { precision: 18, scale: 8 }),
    buyerId: integer('buyer_id').references(() => users.id),
    status: varchar('status', { length: 20 }).default('active'),
    type: varchar('type', { length: 20 }).default('buy_now'),
    imageUrl: text('image_url'),
    expiresAt: timestamp('expires_at'),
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
    userId: integer('user_id').references(() => users.id).notNull(),
    lenderId: integer('lender_id').references(() => users.id),
    amount: decimal('amount', { precision: 18, scale: 8 }).notNull(),
    interestRate: decimal('interest_rate', { precision: 5, scale: 4 }).notNull(),
    termInDays: integer('term_in_days').notNull(), // in days - matches actual DB column
    amountPaid: decimal('amount_paid', { precision: 18, scale: 8 }).default('0'),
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
    transactionType: varchar('type', { length: 50 }).notNull(),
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
    user: one(users, { fields: [loans.userId], references: [users.id] }),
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

// User Activity Tracking for Leaderboards
export const userActivities = pgTable('user_activities', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    guildId: varchar('guild_id', { length: 20 }).notNull(),
    activityType: varchar('activity_type', { length: 50 }).notNull(), // messages, voice_time, commands, reactions, etc.
    count: integer('count').default(1),
    points: integer('points').default(0),
    date: timestamp('date').defaultNow(),
    metadata: jsonb('metadata'), // Additional activity data
    createdAt: timestamp('created_at').defaultNow()
});

// Leaderboard Configurations
export const leaderboardConfigs = pgTable('leaderboard_configs', {
    id: serial('id').primaryKey(),
    guildId: varchar('guild_id', { length: 20 }).notNull(),
    leaderboardType: varchar('leaderboard_type', { length: 50 }).notNull(), // daily, weekly, monthly, all_time
    activityTypes: jsonb('activity_types').notNull(), // Array of activity types to track
    pointsConfig: jsonb('points_config').notNull(), // Points per activity type
    rewardsConfig: jsonb('rewards_config'), // Rewards for top positions
    isActive: boolean('is_active').default(true),
    resetFrequency: varchar('reset_frequency', { length: 20 }).default('weekly'), // daily, weekly, monthly, never
    lastReset: timestamp('last_reset').defaultNow(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Leaderboard Entries (calculated periodically)
export const leaderboardEntries = pgTable('leaderboard_entries', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    guildId: varchar('guild_id', { length: 20 }).notNull(),
    leaderboardType: varchar('leaderboard_type', { length: 50 }).notNull(),
    totalPoints: integer('total_points').default(0),
    rank: integer('rank').default(0),
    activityBreakdown: jsonb('activity_breakdown'), // Points per activity type
    period: varchar('period', { length: 50 }).notNull(), // e.g., "2025-01-13" for daily, "2025-W02" for weekly
    calculatedAt: timestamp('calculated_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow()
});

// Security Audit Logs
export const auditLogs = pgTable('audit_logs', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id),
    guildId: varchar('guild_id', { length: 20 }),
    action: varchar('action', { length: 100 }).notNull(),
    resourceType: varchar('resource_type', { length: 50 }).notNull(),
    resourceId: varchar('resource_id', { length: 100 }),
    oldValue: jsonb('old_value'),
    newValue: jsonb('new_value'),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    severity: varchar('severity', { length: 20 }).default('info'), // info, warning, error, critical
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow()
});

// Security Alerts
export const securityAlerts = pgTable('security_alerts', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id),
    guildId: varchar('guild_id', { length: 20 }),
    alertType: varchar('alert_type', { length: 50 }).notNull(), // suspicious_activity, fraud_attempt, account_compromise
    severity: varchar('severity', { length: 20 }).default('medium'), // low, medium, high, critical
    title: varchar('title', { length: 200 }).notNull(),
    description: text('description'),
    metadata: jsonb('metadata'),
    status: varchar('status', { length: 20 }).default('active'), // active, investigating, resolved, false_positive
    investigatedBy: integer('investigated_by').references(() => users.id),
    investigatedAt: timestamp('investigated_at'),
    resolvedAt: timestamp('resolved_at'),
    createdAt: timestamp('created_at').defaultNow()
});

// Two-Factor Authentication
export const twoFactorAuth = pgTable('two_factor_auth', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    secret: varchar('secret', { length: 100 }).notNull(),
    backupCodes: jsonb('backup_codes').notNull(),
    isEnabled: boolean('is_enabled').default(false),
    lastUsed: timestamp('last_used'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Fraud Detection Rules
export const fraudDetectionRules = pgTable('fraud_detection_rules', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    ruleType: varchar('rule_type', { length: 50 }).notNull(), // velocity, pattern, threshold, anomaly
    conditions: jsonb('conditions').notNull(),
    actions: jsonb('actions').notNull(), // alert, block, investigate
    isActive: boolean('is_active').default(true),
    severity: varchar('severity', { length: 20 }).default('medium'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Insurance Claims
export const insuranceClaims = pgTable('insurance_claims', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    claimType: varchar('claim_type', { length: 50 }).notNull(), // bot_exploit, fraud_loss, system_error
    amount: decimal('amount', { precision: 18, scale: 8 }).notNull(),
    description: text('description'),
    evidence: jsonb('evidence'),
    status: varchar('status', { length: 20 }).default('pending'), // pending, investigating, approved, denied
    approvedAmount: decimal('approved_amount', { precision: 18, scale: 8 }),
    approvedBy: integer('approved_by').references(() => users.id),
    processedAt: timestamp('processed_at'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Onboarding progress tracking
export const onboardingProgress = pgTable('onboarding_progress', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).unique().notNull(),
    currentStep: integer('current_step').notNull().default(0),
    isCompleted: boolean('is_completed').default(false),
    stepsCompleted: text('steps_completed').notNull().default('[]'), // JSON array
    badgesEarned: text('badges_earned').notNull().default('[]'), // JSON array
    startedAt: timestamp('started_at').defaultNow(),
    completedAt: timestamp('completed_at'),
    skipped: boolean('skipped').default(false),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// Achievement badges
export const achievementBadges = pgTable('achievement_badges', {
    id: serial('id').primaryKey(),
    badgeId: varchar('badge_id', { length: 50 }).unique().notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    emoji: varchar('emoji', { length: 10 }),
    rarity: varchar('rarity', { length: 20 }).default('common'),
    category: varchar('category', { length: 50 }),
    createdAt: timestamp('created_at').defaultNow()
});

// User achievement badges (many-to-many relationship)
export const userAchievementBadges = pgTable('user_achievement_badges', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    badgeId: varchar('badge_id', { length: 50 }).references(() => achievementBadges.badgeId).notNull(),
    reason: text('reason'),
    awardedAt: timestamp('awarded_at').defaultNow(),
    createdAt: timestamp('created_at').defaultNow()
});

// Activity Relations
export const userActivitiesRelations = relations(userActivities, ({ one }) => ({
    user: one(users, { fields: [userActivities.userId], references: [users.id] })
}));

export const leaderboardConfigsRelations = relations(leaderboardConfigs, ({ many }) => ({
    entries: many(leaderboardEntries)
}));

export const leaderboardEntriesRelations = relations(leaderboardEntries, ({ one }) => ({
    user: one(users, { fields: [leaderboardEntries.userId], references: [users.id] })
}));

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
    user: one(users, { fields: [auditLogs.userId], references: [users.id] })
}));

export const securityAlertsRelations = relations(securityAlerts, ({ one }) => ({
    user: one(users, { fields: [securityAlerts.userId], references: [users.id] }),
    investigatedBy: one(users, { fields: [securityAlerts.investigatedBy], references: [users.id] })
}));

export const twoFactorAuthRelations = relations(twoFactorAuth, ({ one }) => ({
    user: one(users, { fields: [twoFactorAuth.userId], references: [users.id] })
}));

export const insuranceClaimsRelations = relations(insuranceClaims, ({ one }) => ({
    user: one(users, { fields: [insuranceClaims.userId], references: [users.id] }),
    approvedBy: one(users, { fields: [insuranceClaims.approvedBy], references: [users.id] })
}));

// Note: onboardingProgress table already defined above

export const onboardingProgressRelations = relations(onboardingProgress, ({ one }) => ({
    user: one(users, { fields: [onboardingProgress.userId], references: [users.id] })
}));

// User Progression System - VexiumVerse XP System
export const userProgression = pgTable('user_progression', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull().unique(),
    // Category XP (separate buckets)
    skillXp: integer('skill_xp').notNull().default(0),
    financialXp: integer('financial_xp').notNull().default(0),
    lifestyleXp: integer('lifestyle_xp').notNull().default(0),
    affinityXp: integer('affinity_xp').notNull().default(0),
    // Global level and progression
    level: integer('level').notNull().default(1),
    lastLevelupAt: timestamp('last_levelup_at'),
    activeBoosterUntil: timestamp('active_booster_until'),
    // Legacy fields (keeping for compatibility)
    xp: integer('xp').notNull().default(0),
    totalXp: integer('total_xp').notNull().default(0),
    unlockedFeatures: text('unlocked_features').notNull().default('[]'), // JSON array
    achievements: text('achievements').notNull().default('[]'), // JSON array
    prestigeLevel: integer('prestige_level').notNull().default(0),
    lastLevelUp: timestamp('last_level_up').defaultNow(),
    streakDays: integer('streak_days').notNull().default(0),
    lastActivity: timestamp('last_activity').defaultNow(),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

// XP Audit Log - tracks all XP changes for transparency and anti-abuse
export const xpAuditLogs = pgTable('xp_audit_logs', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    source: varchar('source', { length: 50 }).notNull(), // work, daily, deposit, loan_payment, interest, vitals_restore, system
    deltaSkill: integer('delta_skill').default(0),
    deltaFinancial: integer('delta_financial').default(0),
    deltaLifestyle: integer('delta_lifestyle').default(0),
    deltaAffinity: integer('delta_affinity').default(0),
    globalBefore: integer('global_before').notNull(),
    globalAfter: integer('global_after').notNull(),
    levelBefore: integer('level_before').notNull(),
    levelAfter: integer('level_after').notNull(),
    metadata: jsonb('metadata'), // streakDay, debuffsApplied, jobType, amounts, etc.
    createdAt: timestamp('created_at').defaultNow()
});

// Confetti Preferences for Achievement Celebrations
export const confettiPreferences = pgTable('confetti_preferences', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull().unique(),
    preferredStyle: varchar('preferred_style', { length: 20 }).default('celebration'),
    intensity: real('intensity').default(1.0),
    includeUserEmoji: boolean('include_user_emoji').default(true),
    favoriteEmoji: varchar('favorite_emoji', { length: 10 }).default('🎉'),
    soundEnabled: boolean('sound_enabled').default(true),
    animationSpeed: varchar('animation_speed', { length: 20 }).default('normal'),
    customEmojis: jsonb('custom_emojis').default([]),
    stylePreferences: jsonb('style_preferences').default({}),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow()
});

export const userProgressionRelations = relations(userProgression, ({ one }) => ({
    user: one(users, { fields: [userProgression.userId], references: [users.id] })
}));

// Housing System Tables
export const houses = pgTable('houses', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    tier: varchar('tier', { length: 20 }),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    rooms: integer('rooms').default(1),
    gridSize: integer('grid_size').default(16),
    imageUrl: text('image_url'),
    description: text('description'),
    requiredLevel: integer('required_level').default(1),
    unlockable: boolean('unlockable').default(true),
    createdAt: timestamp('created_at').defaultNow()
});

export const userHouses = pgTable('user_houses', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    houseId: integer('house_id').references(() => houses.id).notNull(),
    isActive: boolean('is_active').default(true),
    purchasedAt: timestamp('purchased_at').defaultNow()
});

export const userRooms = pgTable('user_rooms', {
    id: serial('id').primaryKey(),
    userHouseId: integer('user_house_id').references(() => userHouses.id).notNull(),
    roomNumber: integer('room_number').notNull(),
    roomType: varchar('room_type', { length: 50 }).default('living_room'),
    flooringId: integer('flooring_id'),
    wallpaperId: integer('wallpaper_id'),
    lightingId: integer('lighting_id'),
    theme: varchar('theme', { length: 50 }),
    gridWidth: integer('grid_width').default(16),
    gridHeight: integer('grid_height').default(16)
});

export const furnitureCatalog = pgTable('furniture_catalog', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 200 }).notNull(),
    category: varchar('category', { length: 50 }).notNull(),
    subcategory: varchar('subcategory', { length: 50 }),
    imageUrl: text('image_url').notNull(),
    thumbnailUrl: text('thumbnail_url'),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    size: varchar('size', { length: 20 }),
    canRotate: boolean('can_rotate').default(true),
    rarity: varchar('rarity', { length: 20 }).default('common'),
    bonuses: jsonb('bonuses'),
    description: text('description'),
    tradeable: boolean('tradeable').default(true),
    craftable: boolean('craftable').default(false),
    requiredLevel: integer('required_level').default(1),
    stock: integer('stock'),
    tags: jsonb('tags'),
    createdAt: timestamp('created_at').defaultNow()
});

export const userFurnitureInventory = pgTable('user_furniture_inventory', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    furnitureId: integer('furniture_id').references(() => furnitureCatalog.id).notNull(),
    quantity: integer('quantity').default(1),
    acquiredAt: timestamp('acquired_at').defaultNow(),
    source: varchar('source', { length: 50 })
});

export const roomFurniturePlacements = pgTable('room_furniture_placements', {
    id: serial('id').primaryKey(),
    userRoomId: integer('user_room_id').references(() => userRooms.id).notNull(),
    inventoryItemId: integer('inventory_item_id').references(() => userFurnitureInventory.id).notNull(),
    positionX: integer('position_x').notNull(),
    positionY: integer('position_y').notNull(),
    rotation: integer('rotation').default(0),
    layer: integer('layer').default(1),
    placedAt: timestamp('placed_at').defaultNow()
});

// Pet System Tables
export const petSpecies = pgTable('pet_species', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    category: varchar('category', { length: 50 }).notNull(),
    subcategory: varchar('subcategory', { length: 50 }),
    rarity: varchar('rarity', { length: 20 }).default('common'),
    basePrice: decimal('base_price', { precision: 10, scale: 2 }).notNull(),
    imageUrlMale: text('image_url_male'),
    imageUrlFemale: text('image_url_female'),
    description: text('description'),
    baseBonuses: jsonb('base_bonuses'),
    evolvesTo: integer('evolves_to'),
    evolvesAtLevel: integer('evolves_at_level'),
    breedable: boolean('breedable').default(true),
    requiredLevel: integer('required_level').default(1),
    createdAt: timestamp('created_at').defaultNow()
});

export const userPets = pgTable('user_pets', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    speciesId: integer('species_id').references(() => petSpecies.id).notNull(),
    name: varchar('name', { length: 50 }),
    nickname: varchar('nickname', { length: 50 }),
    gender: varchar('gender', { length: 10 }),
    level: integer('level').default(1),
    experience: integer('experience').default(0),
    age: integer('age').default(0),
    hunger: integer('hunger').default(100),
    happiness: integer('happiness').default(100),
    health: integer('health').default(100),
    energy: integer('energy').default(100),
    cleanliness: integer('cleanliness').default(100),
    genetics: jsonb('genetics'),
    collarId: integer('collar_id'),
    accessoryId: integer('accessory_id'),
    outfitId: integer('outfit_id'),
    abilities: jsonb('abilities'),
    isActive: boolean('is_active').default(false),
    isEgg: boolean('is_egg').default(false),
    tradeable: boolean('tradeable').default(true),
    adoptedAt: timestamp('adopted_at').defaultNow(),
    lastFed: timestamp('last_fed').defaultNow(),
    lastPlayed: timestamp('last_played'),
    lastGroomed: timestamp('last_groomed'),
    lastDecay: timestamp('last_decay').defaultNow(),
    parent1Id: integer('parent1_id'),
    parent2Id: integer('parent2_id')
});

export const petInventoryCatalog = pgTable('pet_inventory_catalog', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    category: varchar('category', { length: 50 }).notNull(),
    imageUrl: text('image_url'),
    effect: jsonb('effect'),
    price: decimal('price', { precision: 10, scale: 2 }).notNull(),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow()
});

export const userPetInventory = pgTable('user_pet_inventory', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    itemId: integer('item_id').references(() => petInventoryCatalog.id).notNull(),
    quantity: integer('quantity').default(1),
    acquiredAt: timestamp('acquired_at').defaultNow()
});

export const petActivities = pgTable('pet_activities', {
    id: serial('id').primaryKey(),
    petId: integer('pet_id').references(() => userPets.id).notNull(),
    activityType: varchar('activity_type', { length: 50 }).notNull(),
    result: jsonb('result'),
    timestamp: timestamp('timestamp').defaultNow()
});

export const carCatalog = pgTable('car_catalog', {
    id: serial('id').primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    category: varchar('category', { length: 50 }).notNull(),
    brand: varchar('brand', { length: 50 }).notNull(),
    priceUsd: decimal('price_usd', { precision: 10, scale: 2 }).notNull(),
    description: text('description'),
    imageUrl: text('image_url'),
    mentalDecayReduction: decimal('mental_decay_reduction', { precision: 5, scale: 2 }).default('0'),
    hygieneDecayReduction: decimal('hygiene_decay_reduction', { precision: 5, scale: 2 }).default('0'),
    xpBonus: decimal('xp_bonus', { precision: 5, scale: 2 }).default('0'),
    workPayoutBonus: decimal('work_payout_bonus', { precision: 5, scale: 2 }).default('0'),
    rarity: varchar('rarity', { length: 20 }).notNull(),
    createdAt: timestamp('created_at').defaultNow()
});

export const userCars = pgTable('user_cars', {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id).notNull(),
    carId: integer('car_id').references(() => carCatalog.id).notNull(),
    purchasePrice: decimal('purchase_price', { precision: 10, scale: 2 }).notNull(),
    downPayment: decimal('down_payment', { precision: 10, scale: 2 }).notNull(),
    loanAmount: decimal('loan_amount', { precision: 10, scale: 2 }).notNull(),
    interestRate: decimal('interest_rate', { precision: 5, scale: 2 }).notNull(),
    paymentFrequency: varchar('payment_frequency', { length: 20 }).notNull(),
    paymentsRemaining: integer('payments_remaining').notNull(),
    paymentAmount: decimal('payment_amount', { precision: 10, scale: 2 }).notNull(),
    nextPaymentDue: timestamp('next_payment_due').notNull(),
    isPaidOff: boolean('is_paid_off').default(false),
    totalPaid: decimal('total_paid', { precision: 10, scale: 2 }).default('0'),
    carData: text('car_data'),
    purchasedAt: timestamp('purchased_at').defaultNow(),
    paidOffAt: timestamp('paid_off_at')
});

export const carPaymentHistory = pgTable('car_payment_history', {
    id: serial('id').primaryKey(),
    userCarId: integer('user_car_id').references(() => userCars.id).notNull(),
    paymentAmount: decimal('payment_amount', { precision: 10, scale: 2 }).notNull(),
    principalAmount: decimal('principal_amount', { precision: 10, scale: 2 }).notNull(),
    interestAmount: decimal('interest_amount', { precision: 10, scale: 2 }).notNull(),
    remainingBalance: decimal('remaining_balance', { precision: 10, scale: 2 }).notNull(),
    paymentDate: timestamp('payment_date').defaultNow()
});

export const xpAuditLogsRelations = relations(xpAuditLogs, ({ one }) => ({
    user: one(users, { fields: [xpAuditLogs.userId], references: [users.id] })
}));

export const confettiPreferencesRelations = relations(confettiPreferences, ({ one }) => ({
    user: one(users, { fields: [confettiPreferences.userId], references: [users.id] })
}));

// Types
export type UserActivity = typeof userActivities.$inferSelect;
export type InsertUserActivity = typeof userActivities.$inferInsert;
export type LeaderboardConfig = typeof leaderboardConfigs.$inferSelect;
export type InsertLeaderboardConfig = typeof leaderboardConfigs.$inferInsert;
export type LeaderboardEntry = typeof leaderboardEntries.$inferSelect;
export type InsertLeaderboardEntry = typeof leaderboardEntries.$inferInsert;
export type OnboardingProgress = typeof onboardingProgress.$inferSelect;
export type InsertOnboardingProgress = typeof onboardingProgress.$inferInsert;
export type UserProgression = typeof userProgression.$inferSelect;
export type InsertUserProgression = typeof userProgression.$inferInsert;
export type XpAuditLog = typeof xpAuditLogs.$inferSelect;
export type InsertXpAuditLog = typeof xpAuditLogs.$inferInsert;
export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;
export type SecurityAlert = typeof securityAlerts.$inferSelect;
export type InsertSecurityAlert = typeof securityAlerts.$inferInsert;
export type TwoFactorAuth = typeof twoFactorAuth.$inferSelect;
export type InsertTwoFactorAuth = typeof twoFactorAuth.$inferInsert;
export type FraudDetectionRule = typeof fraudDetectionRules.$inferSelect;
export type InsertFraudDetectionRule = typeof fraudDetectionRules.$inferInsert;
export type InsuranceClaim = typeof insuranceClaims.$inferSelect;
export type InsertInsuranceClaim = typeof insuranceClaims.$inferInsert;
