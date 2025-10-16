const { pgTable, serial, text, timestamp, boolean, integer, decimal, pgEnum } = require('drizzle-orm/pg-core');
const { relations } = require('drizzle-orm');

// Enums
const genderEnum = pgEnum('gender', ['male', 'female', 'other', 'prefer_not_to_say']);
const raceEnum = pgEnum('race', ['white', 'black', 'asian', 'hispanic', 'native_american', 'pacific_islander', 'mixed', 'other', 'prefer_not_to_say']);
const listingStatusEnum = pgEnum('listing_status', ['active', 'sold', 'expired', 'removed']);
const listingTypeEnum = pgEnum('listing_type', ['buy_now', 'auction']);
const transactionTypeEnum = pgEnum('transaction_type', ['transfer', 'deposit', 'withdrawal', 'purchase', 'sale', 'loan', 'loan_payment', 'interest', 'fee', 'reward', 'penalty', 'mint', 'burn']);
const transactionStatusEnum = pgEnum('transaction_status', ['pending', 'completed', 'failed', 'cancelled']);
const loanStatusEnum = pgEnum('loan_status', ['active', 'paid', 'defaulted', 'cancelled']);
const investmentTypeEnum = pgEnum('investment_type', ['stocks', 'bonds', 'crypto', 'real_estate', 'savings', 'staking']);
const investmentStatusEnum = pgEnum('investment_status', ['active', 'matured', 'cancelled']);
const ticketStatusEnum = pgEnum('ticket_status', ['open', 'closed', 'pending']);
const nftStatusEnum = pgEnum('nft_status', ['active', 'sold', 'burned', 'transferred']);
const collectionStatusEnum = pgEnum('collection_status', ['active', 'paused', 'completed']);

// Tables
const users = pgTable('users', {
  id: serial('id').primaryKey(),
  discordId: text('discord_id').unique().notNull(),
  username: text('username').notNull(),
  discriminator: text('discriminator'),
  avatarUrl: text('avatar_url'),
  isVerified: boolean('is_verified').default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  firstName: text('first_name'),
  lastName: text('last_name'),
  age: integer('age'),
  gender: genderEnum('gender'),
  race: raceEnum('race'),
  location: text('location'),
  biography: text('biography'),
  profilePicture: text('profile_picture'),
  // Player Vitality System (PVS) - stored as JSONB for flexibility
  vitals: text('vitals'), // JSON string storing vitality data
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const servers = pgTable('servers', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').unique().notNull(),
  name: text('name').notNull(),
  economyEnabled: boolean('economy_enabled').default(false),
  ticketCategoryId: text('ticket_category_id'),
  verifiedRoleId: text('verified_role_id'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const wallets = pgTable('wallets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  balance: decimal('balance', { precision: 20, scale: 8 }).default('0'),
  phantomAddress: text('phantom_address'),
  isLinked: boolean('is_linked').default(false),
  lastDailyClaim: timestamp('last_daily_claim'),
  dailyStreak: integer('daily_streak').default(0),
  lastWorkTimes: text('last_work_times'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const marketplaceListings = pgTable('marketplace_listings', {
  id: serial('id').primaryKey(),
  sellerId: integer('seller_id').references(() => users.id).notNull(),
  title: text('title').notNull(),
  description: text('description'),
  category: text('category').notNull(),
  price: decimal('price', { precision: 20, scale: 8 }),
  currentBid: decimal('current_bid', { precision: 20, scale: 8 }),
  buyerId: integer('buyer_id').references(() => users.id),
  highestBidderId: integer('highest_bidder_id').references(() => users.id),
  status: listingStatusEnum('status').default('active'),
  type: listingTypeEnum('type').default('buy_now'),
  imageUrl: text('image_url'),
  expiresAt: timestamp('expires_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const bankingAccounts = pgTable('banking_accounts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  accountNumber: text('account_number').unique().notNull(),
  balance: decimal('balance', { precision: 20, scale: 8 }).default('0'),
  creditScore: integer('credit_score').default(300),
  interestRate: decimal('interest_rate', { precision: 5, scale: 4 }).default('0.0025'),
  lastInterestDate: timestamp('last_interest_date'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const loans = pgTable('loans', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  amount: decimal('amount', { precision: 20, scale: 8 }).notNull(),
  interestRate: decimal('interest_rate', { precision: 5, scale: 4 }).notNull(),
  termInDays: integer('term_in_days').notNull(),
  amountPaid: decimal('amount_paid', { precision: 20, scale: 8 }).default('0'),
  status: loanStatusEnum('status').default('active'),
  dueDate: timestamp('due_date').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const investments = pgTable('investments', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  type: investmentTypeEnum('type').notNull(),
  amount: decimal('amount', { precision: 20, scale: 8 }).notNull(),
  currentValue: decimal('current_value', { precision: 20, scale: 8 }).notNull(),
  expectedReturn: decimal('expected_return', { precision: 5, scale: 4 }),
  maturityDate: timestamp('maturity_date'),
  status: investmentStatusEnum('status').default('active'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  fromUserId: integer('from_user_id').references(() => users.id),
  toUserId: integer('to_user_id').references(() => users.id),
  amount: decimal('amount', { precision: 20, scale: 8 }).notNull(),
  type: transactionTypeEnum('type').notNull(),
  status: transactionStatusEnum('status').default('pending'),
  description: text('description'),
  reference: text('reference'),
  fee: decimal('fee', { precision: 20, scale: 8 }).default('0'),
  timestamp: timestamp('timestamp').defaultNow(),
});

const tickets = pgTable('tickets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  channelId: text('channel_id').unique().notNull(),
  guildId: text('guild_id').notNull(),
  subject: text('subject').notNull(),
  type: text('type').default('general'),
  status: ticketStatusEnum('status').default('open'),
  staffId: text('staff_id'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const nftCollections = pgTable('nft_collections', {
  id: serial('id').primaryKey(),
  creatorId: integer('creator_id').references(() => users.id).notNull(),
  name: text('name').notNull(),
  symbol: text('symbol').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  mintAddress: text('mint_address').unique(),
  maxSupply: integer('max_supply'),
  currentSupply: integer('current_supply').default(0),
  royaltyPercentage: decimal('royalty_percentage', { precision: 5, scale: 2 }).default('0'),
  status: collectionStatusEnum('status').default('active'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const nfts = pgTable('nfts', {
  id: serial('id').primaryKey(),
  collectionId: integer('collection_id').references(() => nftCollections.id).notNull(),
  ownerId: integer('owner_id').references(() => users.id).notNull(),
  mintAddress: text('mint_address').unique().notNull(),
  tokenId: text('token_id'),
  name: text('name').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  metadataUri: text('metadata_uri'),
  attributes: text('attributes'), // JSON string of attributes
  rarity: text('rarity'),
  price: decimal('price', { precision: 20, scale: 8 }),
  status: nftStatusEnum('status').default('active'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const nftTransfers = pgTable('nft_transfers', {
  id: serial('id').primaryKey(),
  nftId: integer('nft_id').references(() => nfts.id).notNull(),
  fromUserId: integer('from_user_id').references(() => users.id),
  toUserId: integer('to_user_id').references(() => users.id).notNull(),
  transactionHash: text('transaction_hash'),
  price: decimal('price', { precision: 20, scale: 8 }),
  transferType: text('transfer_type').notNull(), // 'mint', 'sale', 'transfer', 'burn'
  createdAt: timestamp('created_at').defaultNow(),
});

const nftMarketplaceListings = pgTable('nft_marketplace_listings', {
  id: serial('id').primaryKey(),
  nftId: integer('nft_id').references(() => nfts.id).notNull(),
  sellerId: integer('seller_id').references(() => users.id).notNull(),
  price: decimal('price', { precision: 20, scale: 8 }).notNull(),
  currency: text('currency').default('VXM'), // VXM or SOL
  isAuction: boolean('is_auction').default(false),
  auctionEndTime: timestamp('auction_end_time'),
  highestBid: decimal('highest_bid', { precision: 20, scale: 8 }),
  highestBidderId: integer('highest_bidder_id').references(() => users.id),
  status: listingStatusEnum('status').default('active'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const vitalityInventory = pgTable('vitality_inventory', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  itemKey: text('item_key').notNull(), // FOOD_MEAL, WATER, etc.
  quantity: integer('quantity').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Relations
const usersRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles),
  wallet: one(wallets),
  bankingAccount: one(bankingAccounts),
  marketplaceListings: many(marketplaceListings),
  loans: many(loans),
  investments: many(investments),
  sentTransactions: many(transactions, { relationName: 'sentTransactions' }),
  receivedTransactions: many(transactions, { relationName: 'receivedTransactions' }),
  tickets: many(tickets),
  nftCollections: many(nftCollections),
  ownedNfts: many(nfts),
  nftTransfersFrom: many(nftTransfers, { relationName: 'fromUser' }),
  nftTransfersTo: many(nftTransfers, { relationName: 'toUser' }),
  nftMarketplaceListings: many(nftMarketplaceListings),
  vitalityInventory: many(vitalityInventory),
}));

const profilesRelations = relations(profiles, ({ one }) => ({
  user: one(users, { fields: [profiles.userId], references: [users.id] }),
}));

const walletsRelations = relations(wallets, ({ one }) => ({
  user: one(users, { fields: [wallets.userId], references: [users.id] }),
}));

const marketplaceListingsRelations = relations(marketplaceListings, ({ one }) => ({
  seller: one(users, { fields: [marketplaceListings.sellerId], references: [users.id] }),
  buyer: one(users, { fields: [marketplaceListings.buyerId], references: [users.id] }),
  highestBidder: one(users, { fields: [marketplaceListings.highestBidderId], references: [users.id] }),
}));

const bankingAccountsRelations = relations(bankingAccounts, ({ one, many }) => ({
  user: one(users, { fields: [bankingAccounts.userId], references: [users.id] }),
  loans: many(loans),
  investments: many(investments),
}));

const loansRelations = relations(loans, ({ one }) => ({
  user: one(users, { fields: [loans.userId], references: [users.id] }),
}));

const investmentsRelations = relations(investments, ({ one }) => ({
  user: one(users, { fields: [investments.userId], references: [users.id] }),
}));

const transactionsRelations = relations(transactions, ({ one }) => ({
  fromUser: one(users, { fields: [transactions.fromUserId], references: [users.id], relationName: 'sentTransactions' }),
  toUser: one(users, { fields: [transactions.toUserId], references: [users.id], relationName: 'receivedTransactions' }),
}));

const ticketsRelations = relations(tickets, ({ one }) => ({
  user: one(users, { fields: [tickets.userId], references: [users.id] }),
}));

const nftCollectionsRelations = relations(nftCollections, ({ one, many }) => ({
  creator: one(users, { fields: [nftCollections.creatorId], references: [users.id] }),
  nfts: many(nfts),
}));

const nftsRelations = relations(nfts, ({ one, many }) => ({
  collection: one(nftCollections, { fields: [nfts.collectionId], references: [nftCollections.id] }),
  owner: one(users, { fields: [nfts.ownerId], references: [users.id] }),
  transfers: many(nftTransfers),
  marketplaceListings: many(nftMarketplaceListings),
}));

const nftTransfersRelations = relations(nftTransfers, ({ one }) => ({
  nft: one(nfts, { fields: [nftTransfers.nftId], references: [nfts.id] }),
  fromUser: one(users, { fields: [nftTransfers.fromUserId], references: [users.id] }),
  toUser: one(users, { fields: [nftTransfers.toUserId], references: [users.id] }),
}));

const nftMarketplaceListingsRelations = relations(nftMarketplaceListings, ({ one }) => ({
  nft: one(nfts, { fields: [nftMarketplaceListings.nftId], references: [nfts.id] }),
  seller: one(users, { fields: [nftMarketplaceListings.sellerId], references: [users.id] }),
  highestBidder: one(users, { fields: [nftMarketplaceListings.highestBidderId], references: [users.id] }),
}));

const vitalityInventoryRelations = relations(vitalityInventory, ({ one }) => ({
  user: one(users, { fields: [vitalityInventory.userId], references: [users.id] }),
}));

// Onboarding and Achievement Tables
const onboardingProgress = pgTable('onboarding_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  currentStep: integer('current_step').default(0),
  isCompleted: boolean('is_completed').default(false),
  stepsCompleted: text('steps_completed').default('[]'),
  badgesEarned: text('badges_earned').default('[]'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const achievementBadges = pgTable('achievement_badges', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  icon: text('icon').notNull(),
  rarity: text('rarity').notNull(),
  category: text('category').notNull(),
  requirements: text('requirements').default('{}'),
  createdAt: timestamp('created_at').defaultNow(),
});

const userAchievementBadges = pgTable('user_achievement_badges', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  badgeId: integer('badge_id').references(() => achievementBadges.id).notNull(),
  earnedAt: timestamp('earned_at').defaultNow(),
});

// Leaderboard Tables
const userActivities = pgTable('user_activities', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  guildId: text('guild_id').notNull(),
  activityType: text('activity_type').notNull(),
  count: integer('count').default(1),
  points: integer('points').default(0),
  date: timestamp('date').defaultNow(),
  metadata: text('metadata'),
  createdAt: timestamp('created_at').defaultNow(),
});

const leaderboardConfigs = pgTable('leaderboard_configs', {
  id: serial('id').primaryKey(),
  guildId: text('guild_id').notNull(),
  leaderboardType: text('leaderboard_type').notNull(),
  activityTypes: text('activity_types').notNull(),
  pointsConfig: text('points_config').notNull(),
  rewardsConfig: text('rewards_config'),
  isActive: boolean('is_active').default(true),
  resetFrequency: text('reset_frequency').default('weekly'),
  lastReset: timestamp('last_reset').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

const leaderboardEntries = pgTable('leaderboard_entries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  guildId: text('guild_id').notNull(),
  leaderboardType: text('leaderboard_type').notNull(),
  totalPoints: integer('total_points').default(0),
  rank: integer('rank').default(0),
  activityBreakdown: text('activity_breakdown'),
  period: text('period').notNull(),
  calculatedAt: timestamp('calculated_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

const confettiPreferences = pgTable('confetti_preferences', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  preferredStyle: text('preferred_style').default('celebration'),
  intensity: decimal('intensity', { precision: 3, scale: 1 }).default('1.0'),
  includeUserEmoji: boolean('include_user_emoji').default(true),
  favoriteEmoji: text('favorite_emoji').default('🎉'),
  soundEnabled: boolean('sound_enabled').default(true),
  animationSpeed: text('animation_speed').default('normal'),
  customEmojis: text('custom_emojis').default('[]'),
  stylePreferences: text('style_preferences').default('{}'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

module.exports = {
  users,
  profiles,
  servers,
  wallets,
  marketplaceListings,
  bankingAccounts,
  loans,
  investments,
  transactions,
  tickets,
  nftCollections,
  nfts,
  nftTransfers,
  nftMarketplaceListings,
  vitalityInventory,
  onboardingProgress,
  achievementBadges,
  userAchievementBadges,
  userActivities,
  leaderboardConfigs,
  leaderboardEntries,
  confettiPreferences,
  usersRelations,
  profilesRelations,
  walletsRelations,
  marketplaceListingsRelations,
  bankingAccountsRelations,
  loansRelations,
  investmentsRelations,
  transactionsRelations,
  ticketsRelations,
  nftCollectionsRelations,
  nftsRelations,
  nftTransfersRelations,
  nftMarketplaceListingsRelations,
  vitalityInventoryRelations,
};