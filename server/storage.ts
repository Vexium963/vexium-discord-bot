import { 
    users, profiles, servers, wallets, marketplaceListings, bankingAccounts, 
    loans, investments, transactions, tickets, userBadges, onboardingProgress, userProgression, xpAuditLogs,
    type User, type InsertUser, type Profile, type InsertProfile,
    type Server, type InsertServer, type Wallet, type InsertWallet,
    type MarketplaceListing, type InsertMarketplaceListing,
    type BankingAccount, type InsertBankingAccount,
    type Loan, type InsertLoan, type Investment, type InsertInvestment,
    type Transaction, type InsertTransaction, type Ticket, type InsertTicket
} from "../shared/schema";
import { db } from "./db";
import { eq, and, desc, asc } from "drizzle-orm";

export interface IStorage {
    // User operations
    getUser(id: number): Promise<User | undefined>;
    getUserByDiscordId(discordId: string): Promise<User | undefined>;
    createUser(insertUser: InsertUser): Promise<User>;
    updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined>;
    
    // Profile operations
    getProfile(userId: number): Promise<Profile | undefined>;
    createProfile(insertProfile: InsertProfile): Promise<Profile>;
    updateProfile(userId: number, updates: Partial<InsertProfile>): Promise<Profile | undefined>;
    
    // Server operations
    getServer(guildId: string): Promise<Server | undefined>;
    createServer(insertServer: InsertServer): Promise<Server>;
    updateServer(guildId: string, updates: Partial<InsertServer>): Promise<Server | undefined>;
    
    // Wallet operations
    getWallet(userId: number): Promise<Wallet | undefined>;
    createWallet(insertWallet: InsertWallet): Promise<Wallet>;
    updateWallet(userId: number, updates: Partial<InsertWallet>): Promise<Wallet | undefined>;
    
    // Marketplace operations
    getMarketplaceListing(id: number): Promise<MarketplaceListing | undefined>;
    getMarketplaceListings(limit?: number, offset?: number): Promise<MarketplaceListing[]>;
    createMarketplaceListing(insertListing: InsertMarketplaceListing): Promise<MarketplaceListing>;
    updateMarketplaceListing(id: number, updates: Partial<InsertMarketplaceListing>): Promise<MarketplaceListing | undefined>;
    
    // Banking operations
    getBankingAccount(userId: number): Promise<BankingAccount | undefined>;
    createBankingAccount(insertAccount: InsertBankingAccount): Promise<BankingAccount>;
    updateBankingAccount(userId: number, updates: Partial<InsertBankingAccount>): Promise<BankingAccount | undefined>;
    getCreditScore(userId: number): Promise<number>;
    
    // Loan operations
    getLoan(id: number): Promise<Loan | undefined>;
    getUserLoans(userId: number): Promise<Loan[]>;
    createLoan(insertLoan: InsertLoan): Promise<Loan>;
    updateLoan(id: number, updates: Partial<InsertLoan>): Promise<Loan | undefined>;
    
    // Investment operations
    getInvestment(id: number): Promise<Investment | undefined>;
    getUserInvestments(userId: number): Promise<Investment[]>;
    createInvestment(insertInvestment: InsertInvestment): Promise<Investment>;
    updateInvestment(id: number, updates: Partial<InsertInvestment>): Promise<Investment | undefined>;
    
    // Transaction operations
    getTransaction(id: number): Promise<Transaction | undefined>;
    getUserTransactions(userId: number, limit?: number): Promise<Transaction[]>;
    createTransaction(insertTransaction: InsertTransaction): Promise<Transaction>;
    updateTransaction(id: number, updates: Partial<InsertTransaction>): Promise<Transaction | undefined>;
    
    // Ticket operations
    getTicket(channelId: string): Promise<Ticket | undefined>;
    createTicket(insertTicket: InsertTicket): Promise<Ticket>;
    updateTicket(channelId: string, updates: Partial<InsertTicket>): Promise<Ticket | undefined>;
    
    // Database health operations
    testConnection(): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
    // User operations
    async getUser(id: number): Promise<User | undefined> {
        const [user] = await db.select().from(users).where(eq(users.id, id));
        return user || undefined;
    }

    async getUserByDiscordId(discordId: string): Promise<User | undefined> {
        const [user] = await db.select().from(users).where(eq(users.discordId, discordId));
        return user || undefined;
    }

    async createUser(insertUser: InsertUser): Promise<User> {
        const [user] = await db.insert(users).values(insertUser).returning();
        return user;
    }

    async updateUser(id: number, updates: Partial<InsertUser>): Promise<User | undefined> {
        const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
        return user || undefined;
    }

    // Profile operations
    async getProfile(userId: number): Promise<Profile | undefined> {
        const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
        return profile || undefined;
    }

    async createProfile(insertProfile: InsertProfile): Promise<Profile> {
        const [profile] = await db.insert(profiles).values(insertProfile).returning();
        return profile;
    }

    async updateProfile(userId: number, updates: Partial<InsertProfile>): Promise<Profile | undefined> {
        const [profile] = await db.update(profiles).set(updates).where(eq(profiles.userId, userId)).returning();
        return profile || undefined;
    }

    // Server operations
    async getServer(guildId: string): Promise<Server | undefined> {
        const [server] = await db.select().from(servers).where(eq(servers.guildId, guildId));
        return server || undefined;
    }

    async createServer(insertServer: InsertServer): Promise<Server> {
        const [server] = await db.insert(servers).values(insertServer).returning();
        return server;
    }

    async updateServer(guildId: string, updates: Partial<InsertServer>): Promise<Server | undefined> {
        const [server] = await db.update(servers).set(updates).where(eq(servers.guildId, guildId)).returning();
        return server || undefined;
    }

    // Wallet operations
    async getWallet(userId: number): Promise<Wallet | undefined> {
        const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
        return wallet || undefined;
    }

    async createWallet(insertWallet: InsertWallet): Promise<Wallet> {
        const [wallet] = await db.insert(wallets).values(insertWallet).returning();
        return wallet;
    }

    async updateWallet(userId: number, updates: Partial<InsertWallet>): Promise<Wallet | undefined> {
        const [wallet] = await db.update(wallets).set(updates).where(eq(wallets.userId, userId)).returning();
        return wallet || undefined;
    }

    // Marketplace operations
    async getMarketplaceListing(id: number): Promise<MarketplaceListing | undefined> {
        const [listing] = await db.select().from(marketplaceListings).where(eq(marketplaceListings.id, id));
        return listing || undefined;
    }

    async getMarketplaceListings(limit = 50, offset = 0): Promise<MarketplaceListing[]> {
        return await db.select().from(marketplaceListings)
            .where(eq(marketplaceListings.status, 'active'))
            .orderBy(desc(marketplaceListings.createdAt))
            .limit(limit)
            .offset(offset);
    }

    async createMarketplaceListing(insertListing: InsertMarketplaceListing): Promise<MarketplaceListing> {
        const [listing] = await db.insert(marketplaceListings).values(insertListing).returning();
        return listing;
    }

    async updateMarketplaceListing(id: number, updates: Partial<InsertMarketplaceListing>): Promise<MarketplaceListing | undefined> {
        const [listing] = await db.update(marketplaceListings).set(updates).where(eq(marketplaceListings.id, id)).returning();
        return listing || undefined;
    }

    // Banking operations
    async getBankingAccount(userId: number): Promise<BankingAccount | undefined> {
        const [account] = await db.select().from(bankingAccounts).where(eq(bankingAccounts.userId, userId));
        return account || undefined;
    }

    async createBankingAccount(insertAccount: InsertBankingAccount): Promise<BankingAccount> {
        const [account] = await db.insert(bankingAccounts).values(insertAccount).returning();
        return account;
    }

    async updateBankingAccount(userId: number, updates: Partial<InsertBankingAccount>): Promise<BankingAccount | undefined> {
        const [account] = await db.update(bankingAccounts).set(updates).where(eq(bankingAccounts.userId, userId)).returning();
        return account || undefined;
    }

    async getCreditScore(userId: number): Promise<number> {
        const account = await this.getBankingAccount(userId);
        if (!account) {
            return 300; // Default credit score for new accounts
        }
        return account.creditScore || 300;
    }

    // Loan operations
    async getLoan(id: number): Promise<Loan | undefined> {
        const [loan] = await db.select().from(loans).where(eq(loans.id, id));
        return loan || undefined;
    }

    async getUserLoans(userId: number): Promise<Loan[]> {
        return await db.select().from(loans)
            .where(eq(loans.userId, userId))
            .orderBy(desc(loans.createdAt));
    }

    async createLoan(insertLoan: InsertLoan): Promise<Loan> {
        const [loan] = await db.insert(loans).values(insertLoan).returning();
        return loan;
    }

    async updateLoan(id: number, updates: Partial<InsertLoan>): Promise<Loan | undefined> {
        const [loan] = await db.update(loans).set(updates).where(eq(loans.id, id)).returning();
        return loan || undefined;
    }

    // Investment operations
    async getInvestment(id: number): Promise<Investment | undefined> {
        const [investment] = await db.select().from(investments).where(eq(investments.id, id));
        return investment || undefined;
    }

    async getUserInvestments(userId: number): Promise<Investment[]> {
        return await db.select().from(investments)
            .where(eq(investments.investorId, userId))
            .orderBy(desc(investments.createdAt));
    }

    async createInvestment(insertInvestment: InsertInvestment): Promise<Investment> {
        const [investment] = await db.insert(investments).values(insertInvestment).returning();
        return investment;
    }

    async updateInvestment(id: number, updates: Partial<InsertInvestment>): Promise<Investment | undefined> {
        const [investment] = await db.update(investments).set(updates).where(eq(investments.id, id)).returning();
        return investment || undefined;
    }

    // Transaction operations
    async getTransaction(id: number): Promise<Transaction | undefined> {
        const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id));
        return transaction || undefined;
    }

    async getUserTransactions(userId: number, limit = 50): Promise<Transaction[]> {
        return await db.select().from(transactions)
            .where(eq(transactions.fromUserId, userId))
            .orderBy(desc(transactions.createdAt))
            .limit(limit);
    }

    async createTransaction(insertTransaction: InsertTransaction): Promise<Transaction> {
        const [transaction] = await db.insert(transactions).values(insertTransaction).returning();
        return transaction;
    }

    async updateTransaction(id: number, updates: Partial<InsertTransaction>): Promise<Transaction | undefined> {
        const [transaction] = await db.update(transactions).set(updates).where(eq(transactions.id, id)).returning();
        return transaction || undefined;
    }

    // Ticket operations
    async getTicket(channelId: string): Promise<Ticket | undefined> {
        const [ticket] = await db.select().from(tickets).where(eq(tickets.channelId, channelId));
        return ticket || undefined;
    }

    async createTicket(insertTicket: InsertTicket): Promise<Ticket> {
        const [ticket] = await db.insert(tickets).values(insertTicket).returning();
        return ticket;
    }

    async updateTicket(channelId: string, updates: Partial<InsertTicket>): Promise<Ticket | undefined> {
        const [ticket] = await db.update(tickets).set(updates).where(eq(tickets.channelId, channelId)).returning();
        return ticket || undefined;
    }

    // Onboarding Progress Operations
    async getOnboardingProgress(userId: string): Promise<any> {
        const user = await this.getUserByDiscordId(userId);
        if (!user) return null;

        const [progress] = await db
            .select()
            .from(onboardingProgress)
            .where(eq(onboardingProgress.userId, user.id))
            .limit(1);

        if (!progress) return null;

        return {
            ...progress,
            stepsCompleted: JSON.parse(progress.stepsCompleted),
            badgesEarned: JSON.parse(progress.badgesEarned)
        };
    }

    async createOrUpdateOnboardingProgress(userId: string, progressData: any): Promise<any> {
        const user = await this.getUserByDiscordId(userId);
        if (!user) throw new Error('User not found');

        const existingProgress = await db
            .select()
            .from(onboardingProgress)
            .where(eq(onboardingProgress.userId, user.id))
            .limit(1);

        const dataToStore = {
            userId: user.id,
            currentStep: progressData.currentStep,
            stepsCompleted: JSON.stringify(progressData.stepsCompleted || []),
            badgesEarned: JSON.stringify(progressData.badgesEarned || []),
            completed: progressData.completed || false,
            skipped: progressData.skipped || false,
            startedAt: progressData.startedAt || new Date(),
            completedAt: progressData.completedAt || null,
            updatedAt: new Date()
        };

        if (existingProgress.length > 0) {
            await db
                .update(onboardingProgress)
                .set(dataToStore)
                .where(eq(onboardingProgress.userId, user.id));
        } else {
            await db
                .insert(onboardingProgress)
                .values(dataToStore);
        }

        return dataToStore;
    }

    async awardUserBadge(userId: string, badgeId: string): Promise<any> {
        const user = await this.getUserByDiscordId(userId);
        if (!user) throw new Error('User not found');

        // Check if badge already exists
        const existingBadge = await db
            .select()
            .from(userBadges)
            .where(
                and(
                    eq(userBadges.userId, user.id),
                    eq(userBadges.badgeId, parseInt(badgeId))
                )
            )
            .limit(1);

        if (existingBadge.length > 0) {
            return existingBadge[0];
        }

        const badgeData = {
            userId: user.id,
            badgeId: parseInt(badgeId),
            awardedAt: new Date()
        };

        await db
            .insert(userBadges)
            .values(badgeData);

        return badgeData;
    }

    async getUserBadges(userId: string): Promise<any[]> {
        const user = await this.getUserByDiscordId(userId);
        if (!user) return [];

        return await db
            .select()
            .from(userBadges)
            .where(eq(userBadges.userId, user.id))
            .orderBy(desc(userBadges.awardedAt));
    }

    // User Balance Operations
    async getUserBalance(userId: number): Promise<{ vexiumBalance: number; bankBalance: number }> {
        // Input validation
        if (typeof userId !== 'number' || isNaN(userId) || userId <= 0) {
            throw new Error('Invalid user ID');
        }

        try {
            const wallet = await this.getWallet(userId);
            const bankAccount = await this.getBankingAccount(userId);
            
            return {
                vexiumBalance: parseFloat(wallet?.vexiumBalance || '0'),
                bankBalance: parseFloat(bankAccount?.balance || '0')
            };
        } catch (error) {
            console.error(`Error getting balance for user ${userId}:`, error);
            throw new Error(`Failed to get user balance: ${error.message}`);
        }
    }

    async updateUserBalance(userId: number, newBalance: number): Promise<void> {
        // Input validation
        if (typeof userId !== 'number' || isNaN(userId) || userId <= 0) {
            throw new Error('Invalid user ID');
        }
        if (typeof newBalance !== 'number' || isNaN(newBalance) || newBalance < 0) {
            throw new Error('Invalid balance amount');
        }

        try {
            // Format balance with proper decimal precision (8 decimal places to match schema)
            const formattedBalance = parseFloat(newBalance.toFixed(8)).toString();
            
            // Update the wallet balance for Vexium tokens
            const walletResult = await db
                .update(wallets)
                .set({ 
                    vexiumBalance: formattedBalance,
                    updatedAt: new Date() 
                })
                .where(eq(wallets.userId, userId))
                .returning();

            // If wallet doesn't exist, create it
            if (walletResult.length === 0) {
                await db.insert(wallets).values({
                    userId: userId,
                    vexiumBalance: formattedBalance,
                    isLinked: false,
                    createdAt: new Date(),
                    updatedAt: new Date()
                });
            }
            
            // Also update user's last activity timestamp
            await db
                .update(users)
                .set({ updatedAt: new Date() })
                .where(eq(users.id, userId));
        } catch (error) {
            console.error(`Error updating balance for user ${userId}:`, error);
            throw new Error(`Failed to update user balance: ${error.message}`);
        }
    }

    // Progression System Operations
    async getUserProgression(userId: string): Promise<any> {
        const user = await this.getUserByDiscordId(userId);
        if (!user) return null;

        const [progression] = await db
            .select()
            .from(userProgression)
            .where(eq(userProgression.userId, user.id))
            .limit(1);

        if (!progression) return null;

        return {
            ...progression,
            unlockedFeatures: JSON.parse(progression.unlockedFeatures || '[]'),
            achievements: JSON.parse(progression.achievements || '[]')
        };
    }

    async getGuildProgressionLeaderboard(guildId: string, field: string, limit: number = 50): Promise<any[]> {
        try {
            // Get all users in the guild with their progression data
            const result = await db
                .select({
                    userId: userProgression.userId,
                    level: userProgression.level,
                    totalXp: userProgression.totalXp,
                    streakDays: userProgression.streakDays,
                    prestigeLevel: userProgression.prestigeLevel,
                    achievements: userProgression.achievements,
                    unlockedFeatures: userProgression.unlockedFeatures
                })
                .from(userProgression)
                .orderBy(desc(userProgression.level)) // Default to level ordering
                .limit(limit);

            return result.map(row => ({
                ...row,
                level: row.level || 1,
                totalXp: row.totalXp || 0,
                streakDays: row.streakDays || 0,
                prestigeLevel: row.prestigeLevel || 0,
                achievements: JSON.parse(row.achievements || '[]'),
                unlockedFeatures: JSON.parse(row.unlockedFeatures || '[]')
            }));
        } catch (error) {
            console.error('Error getting guild progression leaderboard:', error);
            return [];
        }
    }

    async createUserProgression(userId: string, progressionData: any): Promise<any> {
        const user = await this.getUserByDiscordId(userId);
        if (!user) throw new Error('User not found');

        const dataToStore = {
            userId: user.id,
            level: progressionData.level,
            xp: progressionData.xp,
            totalXp: progressionData.totalXp,
            unlockedFeatures: JSON.stringify(progressionData.unlockedFeatures || []),
            achievements: JSON.stringify(progressionData.achievements || []),
            prestigeLevel: progressionData.prestigeLevel || 0,
            lastLevelUp: progressionData.lastLevelUp || new Date(),
            streakDays: progressionData.streakDays || 0,
            lastActivity: progressionData.lastActivity || new Date(),
            createdAt: new Date(),
            updatedAt: new Date()
        };

        await db
            .insert(userProgression)
            .values(dataToStore);

        return dataToStore;
    }

    async updateUserProgression(userId: string, updates: any): Promise<any> {
        const user = await this.getUserByDiscordId(userId);
        if (!user) throw new Error('User not found');

        const dataToUpdate = {
            ...updates,
            updatedAt: new Date()
        };

        if (updates.unlockedFeatures) {
            dataToUpdate.unlockedFeatures = JSON.stringify(updates.unlockedFeatures);
        }
        if (updates.achievements) {
            dataToUpdate.achievements = JSON.stringify(updates.achievements);
        }

        await db
            .update(userProgression)
            .set(dataToUpdate)
            .where(eq(userProgression.userId, user.id));

        return dataToUpdate;
    }

    async createXpAuditLog(logData: any): Promise<any> {
        const user = await this.getUserByDiscordId(logData.userId);
        if (!user) throw new Error('User not found');

        const dataToStore = {
            userId: user.id,
            source: logData.source,
            deltaSkill: logData.deltaSkill || 0,
            deltaFinancial: logData.deltaFinancial || 0,
            deltaLifestyle: logData.deltaLifestyle || 0,
            deltaAffinity: logData.deltaAffinity || 0,
            globalBefore: logData.globalBefore,
            globalAfter: logData.globalAfter,
            levelBefore: logData.levelBefore,
            levelAfter: logData.levelAfter,
            metadata: logData.metadata || {},
            createdAt: new Date()
        };

        await db
            .insert(xpAuditLogs)
            .values(dataToStore);

        return dataToStore;
    }




    // Milestone tracking methods
    async getUserMilestone(userId: string, milestoneType: string) {
        try {
            const user = await this.getUserByDiscordId(userId);
            if (!user) return null;
            
            // Check if milestone exists in user progression
            const userProg = await db.select().from(userProgression)
                .where(eq(userProgression.userId, user.id));
            
            if (!userProg || userProg.length === 0) return null;
            
            // Parse achievements from JSON field to check for milestones
            let achievements = [];
            if (userProg[0].achievements) {
                try {
                    achievements = JSON.parse(userProg[0].achievements);
                } catch {
                    achievements = [];
                }
            }
            
            return achievements.find((a: any) => a.type === milestoneType);
        } catch (error) {
            console.error('Error getting user milestone:', error);
            return null;
        }
    }

    async recordMilestone(userId: string, milestoneType: string, data = {}) {
        try {
            const user = await this.getUserByDiscordId(userId);
            if (!user) throw new Error('User not found');
            
            // Get or create user progression
            let userProg = await db.select().from(userProgression)
                .where(eq(userProgression.userId, user.id));
            
            if (!userProg || userProg.length === 0) {
                await db.insert(userProgression).values({
                    userId: user.id,
                    level: 1,
                    xp: 0,
                    totalXp: 0,
                    achievements: JSON.stringify([]),
                    unlockedFeatures: JSON.stringify([]),
                    prestigeLevel: 0,
                    streakDays: 0
                });
                
                userProg = await db.select().from(userProgression)
                    .where(eq(userProgression.userId, user.id));
            }
            
            // Parse existing achievements
            let achievements = [];
            if (userProg[0].achievements) {
                try {
                    achievements = JSON.parse(userProg[0].achievements);
                } catch {
                    achievements = [];
                }
            }
            
            // Add new milestone as achievement
            const newAchievement = {
                type: milestoneType,
                completedAt: new Date().toISOString(),
                data: data
            };
            
            (achievements as any[]).push(newAchievement);
            
            // Update user progression
            await db.update(userProgression)
                .set({
                    achievements: JSON.stringify(achievements),
                    updatedAt: new Date()
                })
                .where(eq(userProgression.userId, user.id));
            
            return { success: true, milestone: newAchievement };
        } catch (error) {
            console.error('Error recording milestone:', error);
            return { success: false, error: error.message };
        }
    }

    // Database health operations
    async testConnection(): Promise<boolean> {
        try {
            await db.select().from(users).limit(1);
            return true;
        } catch (error) {
            console.error('Database connection test failed:', error);
            return false;
        }
    }
}

export const storage = new DatabaseStorage();
