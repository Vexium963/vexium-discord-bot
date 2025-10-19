const { users, profiles, servers, wallets, marketplaceListings, bankingAccounts, loans, investments, transactions, tickets, profileThemes, profileBadges, profileCustomizations, userBadges, onboardingProgress, achievementBadges, userAchievementBadges, portfolios, portfolioInvestments, userProgression, xpAuditLogs, userActivities, securityLogs, tradingRelationships, escrowTransactions, confettiPreferences, vitalityInventory } = require('../shared/schema');
const { db, pool } = require('./db');
const { eq, desc, and, or, gte, lte, sql } = require('drizzle-orm');

class DatabaseStorage {
    // User operations
    async getUser(id) {
        const [user] = await db.select().from(users).where(eq(users.id, id));
        return user || undefined;
    }

    async getUserByDiscordId(discordId) {
        const [user] = await db.select().from(users).where(eq(users.discordId, discordId));
        return user || undefined;
    }

    async createUser(insertUser) {
        const [user] = await db.insert(users).values(insertUser).returning();
        
        // Auto-create wallet and banking account for new users
        try {
            // Create wallet first
            await this.createWallet({
                userId: user.id,
                phantomAddress: null,
                balance: '0',
                isLinked: false
            });

            // Create banking account
            const accountNumber = `VXM${Date.now().toString().slice(-8)}`;
            await this.createBankingAccount({
                userId: user.id,
                accountNumber,
                balance: '0',
                interestRate: '0.05',
                creditScore: 600
            });
        } catch (error) {
            console.error('Error auto-creating user accounts:', error);
        }
        
        return user;
    }

    async updateUser(id, updates) {
        // Check if updates object is empty or null
        if (!updates || Object.keys(updates).length === 0) {
            throw new Error('No updates provided for user');
        }
        
        const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
        return user || undefined;
    }

    async updateUserBalance(userId, newBalance) {
        try {
            // First, ensure the user has a wallet
            let wallet = await this.getWallet(userId);
            if (!wallet) {
                wallet = await this.createWallet({
                    userId: userId,
                    balance: newBalance.toString()
                });
            } else {
                // Update existing wallet balance
                const [updatedWallet] = await db.update(wallets)
                    .set({ 
                        balance: newBalance.toString(),
                        updatedAt: new Date()
                    })
                    .where(eq(wallets.userId, userId))
                    .returning();
                wallet = updatedWallet;
            }
            return wallet;
        } catch (error) {
            console.error('Error updating user balance:', error);
            throw error;
        }
    }

    // Auto deposit operations
    async getUserAutoDepositSettings(userId) {
        const { sql } = require('drizzle-orm');
        const result = await db.execute(sql`
            SELECT * FROM auto_deposits WHERE user_id = ${userId}
        `);
        return result.rows[0] || undefined;
    }

    async createUserAutoDepositSettings(userId, percentage, isActive) {
        const { sql } = require('drizzle-orm');
        const result = await db.execute(sql`
            INSERT INTO auto_deposits (user_id, percentage, is_active, created_at, updated_at)
            VALUES (${userId}, ${percentage}, ${isActive}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            RETURNING *
        `);
        return result.rows[0];
    }

    async updateUserAutoDepositSettings(userId, percentage, isActive) {
        const { sql } = require('drizzle-orm');
        const result = await db.execute(sql`
            UPDATE auto_deposits 
            SET percentage = ${percentage}, is_active = ${isActive}, updated_at = CURRENT_TIMESTAMP
            WHERE user_id = ${userId}
            RETURNING *
        `);
        return result.rows[0];
    }

    // Profile operations
    async getProfile(userId) {
        const { sql } = require('drizzle-orm');
        const result = await db.execute(sql`
            SELECT * FROM profiles WHERE user_id = ${userId}
        `);
        return result.rows[0] || undefined;
    }

    async createProfile(insertProfile) {
        const [profile] = await db.insert(profiles).values(insertProfile).returning();
        return profile;
    }

    async updateProfile(userId, updates) {
        const [profile] = await db.update(profiles).set(updates).where(eq(profiles.userId, userId)).returning();
        return profile || undefined;
    }

    // Server operations
    async getServer(guildId) {
        const [server] = await db.select().from(servers).where(eq(servers.guildId, guildId));
        return server || undefined;
    }

    async createServer(insertServer) {
        const [server] = await db.insert(servers).values(insertServer).returning();
        return server;
    }

    async updateServer(guildId, updates) {
        const [server] = await db.update(servers).set(updates).where(eq(servers.guildId, guildId)).returning();
        return server || undefined;
    }

    // Wallet operations
    async getWallet(userId) {
        const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
        return wallet || undefined;
    }

    async createWallet(insertWallet) {
        const [wallet] = await db.insert(wallets).values(insertWallet).returning();
        return wallet;
    }

    async updateWallet(userId, updates) {
        const [wallet] = await db.update(wallets).set(updates).where(eq(wallets.userId, userId)).returning();
        return wallet || undefined;
    }

    // Marketplace operations
    async getMarketplaceListing(id) {
        const [listing] = await db.select().from(marketplaceListings).where(eq(marketplaceListings.id, id));
        return listing || undefined;
    }

    async getMarketplaceListings(limit = 50, offset = 0) {
        return await db.select().from(marketplaceListings).limit(limit).offset(offset);
    }

    async createMarketplaceListing(insertListing) {
        const [listing] = await db.insert(marketplaceListings).values(insertListing).returning();
        return listing;
    }

    async updateMarketplaceListing(id, updates) {
        const [listing] = await db.update(marketplaceListings).set(updates).where(eq(marketplaceListings.id, id)).returning();
        return listing || undefined;
    }

    async getUserPurchases(userId, category = null) {
        let conditions = [
            eq(marketplaceListings.sellerId, userId),
            eq(marketplaceListings.status, 'sold')
        ];
        
        if (category) {
            conditions.push(eq(marketplaceListings.category, category));
        }
        
        return await db.select().from(marketplaceListings)
            .where(and(...conditions))
            .orderBy(desc(marketplaceListings.createdAt));
    }

    // Banking operations
    async getBankingAccount(userId) {
        const [account] = await db.select().from(bankingAccounts).where(eq(bankingAccounts.userId, userId));
        return account || undefined;
    }

    async createBankingAccount(insertAccount) {
        const [account] = await db.insert(bankingAccounts).values(insertAccount).returning();
        return account;
    }

    async updateBankingAccount(userId, updates) {
        const [account] = await db.update(bankingAccounts).set(updates).where(eq(bankingAccounts.userId, userId)).returning();
        return account || undefined;
    }

    async getCreditScore(userId) {
        const account = await this.getBankingAccount(userId);
        if (!account) {
            return 300; // Default credit score for new accounts
        }
        return account.creditScore || 300;
    }

    // Loan operations
    async getLoan(id) {
        const [loan] = await db.select().from(loans).where(eq(loans.id, id));
        return loan || undefined;
    }

    async getUserLoans(userId) {
        return await db.select().from(loans).where(eq(loans.userId, userId));
    }

    async createLoan(insertLoan) {
        const [loan] = await db.insert(loans).values(insertLoan).returning();
        return loan;
    }

    async updateLoan(id, updates) {
        const [loan] = await db.update(loans).set(updates).where(eq(loans.id, id)).returning();
        return loan || undefined;
    }

    // Investment operations
    async getInvestment(id) {
        const [investment] = await db.select().from(investments).where(eq(investments.id, id));
        return investment || undefined;
    }

    async getUserInvestments(userId) {
        return await db.select().from(investments).where(eq(investments.userId, userId));
    }

    async createInvestment(insertInvestment) {
        const [investment] = await db.insert(investments).values(insertInvestment).returning();
        return investment;
    }

    async updateInvestment(id, updates) {
        const [investment] = await db.update(investments).set(updates).where(eq(investments.id, id)).returning();
        return investment || undefined;
    }

    // Transaction operations
    async getTransaction(id) {
        const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id));
        return transaction || undefined;
    }

    async getUserTransactions(userId, limit = 50) {
        // Handle case where userId is null (get all transactions)
        if (userId === null || userId === undefined) {
            return await db.select().from(transactions)
                .orderBy(desc(transactions.createdAt))
                .limit(limit);
        }
        
        // Get transactions for specific user
        return await db.select().from(transactions).where(or(
            eq(transactions.fromUserId, userId),
            eq(transactions.toUserId, userId)
        )).orderBy(desc(transactions.createdAt)).limit(limit);
    }

    async createTransaction(insertTransaction) {
        const [transaction] = await db.insert(transactions).values(insertTransaction).returning();
        return transaction;
    }

    async updateTransaction(id, updates) {
        const [transaction] = await db.update(transactions).set(updates).where(eq(transactions.id, id)).returning();
        return transaction || undefined;
    }

    // Ticket operations
    async getTicket(channelId) {
        const [ticket] = await db.select().from(tickets).where(eq(tickets.channelId, channelId));
        return ticket || undefined;
    }

    async createTicket(insertTicket) {
        const [ticket] = await db.insert(tickets).values(insertTicket).returning();
        return ticket;
    }

    async updateTicket(channelId, updates) {
        const [ticket] = await db.update(tickets).set(updates).where(eq(tickets.channelId, channelId)).returning();
        return ticket || undefined;
    }

    // Delete user data
    async deleteUserData(userId) {
        try {
            // Delete in proper order to avoid foreign key constraints
            // First delete all dependent records
            await db.delete(transactions).where(or(
                eq(transactions.fromUserId, userId),
                eq(transactions.toUserId, userId)
            ));
            await db.delete(investments).where(eq(investments.userId, userId));
            await db.delete(loans).where(eq(loans.userId, userId));
            await db.delete(marketplaceListings).where(eq(marketplaceListings.sellerId, userId));
            await db.delete(bankingAccounts).where(eq(bankingAccounts.userId, userId));
            await db.delete(wallets).where(eq(wallets.userId, userId));
            await db.delete(profiles).where(eq(profiles.userId, userId));
            await db.delete(tickets).where(eq(tickets.userId, userId));
            
            // Delete portfolio-related data (if tables exist) - correct order for foreign keys
            try {
                // First delete portfolio investments which reference portfolios
                await db.delete(portfolioInvestments).where(sql`portfolio_id IN (SELECT id FROM portfolios WHERE user_id = ${userId})`);
                // Then delete the portfolios themselves
                await db.delete(portfolios).where(eq(portfolios.userId, userId));
            } catch (error) {
                console.log('Portfolio tables not found, skipping...');
            }
            
            // Delete progression and onboarding data
            await db.delete(onboardingProgress).where(eq(onboardingProgress.userId, userId));
            await db.delete(userAchievementBadges).where(eq(userAchievementBadges.userId, userId));
            
            // Delete profile customization data (wrap in try-catch for missing tables)
            try {
                await db.delete(profileCustomizations).where(eq(profileCustomizations.userId, userId));
            } catch (error) {
                console.log('Profile customizations table not found, skipping...');
            }
            
            try {
                await db.delete(userBadges).where(eq(userBadges.userId, userId));
            } catch (error) {
                console.log('User badges table not found, skipping...');
            }
            
            // Delete activity tracking data (wrap in try-catch for missing tables)
            try {
                await db.delete(userActivities).where(eq(userActivities.userId, userId));
            } catch (error) {
                console.log('User activities table not found, skipping...');
            }
            
            // Delete progression data
            try {
                await db.delete(userProgression).where(eq(userProgression.userId, userId));
            } catch (error) {
                console.log('User progression table not found, skipping...');
            }
            
            // Delete security logs
            try {
                await db.delete(securityLogs).where(eq(securityLogs.userId, userId));
            } catch (error) {
                console.log('Security logs table not found, skipping...');
            }
            
            // Delete trading relationships
            try {
                await db.delete(tradingRelationships).where(or(
                    eq(tradingRelationships.followerId, userId),
                    eq(tradingRelationships.followingId, userId)
                ));
            } catch (error) {
                console.log('Trading relationships table not found, skipping...');
            }
            
            // Delete escrow transactions
            try {
                await db.delete(escrowTransactions).where(or(
                    eq(escrowTransactions.buyerId, userId),
                    eq(escrowTransactions.sellerId, userId)
                ));
            } catch (error) {
                console.log('Escrow transactions table not found, skipping...');
            }
            
            // Delete confetti preferences
            try {
                await db.delete(confettiPreferences).where(eq(confettiPreferences.userId, userId));
            } catch (error) {
                console.log('Confetti preferences table not found, skipping...');
            }
            
            // Finally delete the user record
            await db.delete(users).where(eq(users.id, userId));
            
            return true;
        } catch (error) {
            console.error('Error deleting user data:', error);
            throw error;
        }
    }

    // NFT Collection operations
    async getNftCollection(id) {
        const result = await pool.query(`SELECT * FROM nft_collections WHERE id = $1`, [id]);
        return result.rows[0] || null;
    }

    async getNftCollectionBySymbol(symbol) {
        const result = await pool.query(`SELECT * FROM nft_collections WHERE symbol = $1`, [symbol]);
        return result.rows[0] || null;
    }

    async getAllNftCollections() {
        const result = await pool.query(`SELECT * FROM nft_collections ORDER BY created_at DESC`);
        return result.rows;
    }

    async createNftCollection(insertCollection) {
        const result = await pool.query(`
            INSERT INTO nft_collections (creator_id, name, symbol, description, image_url, mint_address, max_supply, royalty_percentage)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING *
        `, [insertCollection.creatorId, insertCollection.name, insertCollection.symbol, insertCollection.description, insertCollection.imageUrl, insertCollection.mintAddress, insertCollection.maxSupply, insertCollection.royaltyPercentage]);
        return result.rows[0];
    }

    async updateNftCollection(id, updates) {
        const keys = Object.keys(updates);
        const values = Object.values(updates);
        const setClause = keys.map((key, index) => `${key} = $${index + 2}`).join(', ');
        
        const result = await pool.query(`
            UPDATE nft_collections 
            SET ${setClause}, updated_at = NOW()
            WHERE id = $1
            RETURNING *
        `, [id, ...values]);
        return result.rows[0] || null;
    }

    // NFT operations
    async getNft(id) {
        const result = await pool.query(`SELECT * FROM nfts WHERE id = $1`, [id]);
        return result.rows[0] || null;
    }

    async getUserNfts(userId) {
        const result = await pool.query(`SELECT * FROM nfts WHERE owner_id = $1 ORDER BY created_at DESC`, [userId]);
        return result.rows;
    }

    async getCollectionNfts(collectionId) {
        const result = await pool.query(`SELECT * FROM nfts WHERE collection_id = $1 ORDER BY created_at DESC`, [collectionId]);
        return result.rows;
    }

    async createNft(insertNft) {
        const result = await pool.query(`
            INSERT INTO nfts (collection_id, owner_id, mint_address, name, description, image_url, metadata_uri, attributes, rarity)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `, [insertNft.collectionId, insertNft.ownerId, insertNft.mintAddress, insertNft.name, insertNft.description, insertNft.imageUrl, insertNft.metadataUri, insertNft.attributes, insertNft.rarity]);
        return result.rows[0];
    }

    async updateNft(id, updates) {
        const keys = Object.keys(updates);
        const values = Object.values(updates);
        const setClause = keys.map((key, index) => `${key} = $${index + 2}`).join(', ');
        
        const result = await pool.query(`
            UPDATE nfts 
            SET ${setClause}, updated_at = NOW()
            WHERE id = $1
            RETURNING *
        `, [id, ...values]);
        return result.rows[0] || null;
    }

    // NFT Transfer operations
    async getNftTransfers(nftId) {
        const result = await pool.query(`SELECT * FROM nft_transfers WHERE nft_id = $1 ORDER BY created_at DESC`, [nftId]);
        return result.rows;
    }

    async createNftTransfer(insertTransfer) {
        const result = await pool.query(`
            INSERT INTO nft_transfers (nft_id, from_user_id, to_user_id, transaction_hash, price, transfer_type)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [insertTransfer.nftId, insertTransfer.fromUserId, insertTransfer.toUserId, insertTransfer.transactionHash, insertTransfer.price, insertTransfer.transferType]);
        return result.rows[0];
    }

    // NFT Marketplace operations
    async getNftMarketplaceListing(id) {
        const result = await pool.query(`SELECT * FROM nft_marketplace_listings WHERE id = $1`, [id]);
        return result.rows[0] || null;
    }

    async getActiveNftListingByNftId(nftId) {
        const result = await pool.query(`SELECT * FROM nft_marketplace_listings WHERE nft_id = $1 AND status = 'active'`, [nftId]);
        return result.rows[0] || null;
    }

    async getNftMarketplaceListings(limit = 50, offset = 0) {
        const result = await pool.query(`
            SELECT * FROM nft_marketplace_listings 
            WHERE status = 'active' 
            ORDER BY created_at DESC 
            LIMIT $1 OFFSET $2
        `, [limit, offset]);
        return result.rows;
    }

    async createNftMarketplaceListing(insertListing) {
        const result = await pool.query(`
            INSERT INTO nft_marketplace_listings (nft_id, seller_id, price, currency, is_auction, auction_end_time)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [insertListing.nftId, insertListing.sellerId, insertListing.price, insertListing.currency, insertListing.isAuction, insertListing.auctionEndTime]);
        return result.rows[0];
    }

    async updateNftMarketplaceListing(id, updates) {
        const keys = Object.keys(updates);
        const values = Object.values(updates);
        const setClause = keys.map((key, index) => `${key} = $${index + 2}`).join(', ');
        
        const result = await pool.query(`
            UPDATE nft_marketplace_listings 
            SET ${setClause}, updated_at = NOW()
            WHERE id = $1
            RETURNING *
        `, [id, ...values]);
        return result.rows[0] || null;
    }

    // Portfolio methods
    async getUserPortfolios(userId) {
        const result = await pool.query(`
            SELECT * FROM portfolios 
            WHERE user_id = $1 
            ORDER BY created_at DESC
        `, [userId]);
        return result.rows;
    }

    async getPortfolio(id) {
        const result = await pool.query(`
            SELECT * FROM portfolios WHERE id = $1
        `, [id]);
        return result.rows[0] || null;
    }

    async createPortfolio(insertPortfolio) {
        const result = await pool.query(`
            INSERT INTO portfolios (user_id, name, strategy, strategy_name, description, expected_return, risk_level, target_allocation, current_allocation, total_value, total_invested, performance, last_rebalance)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            RETURNING *
        `, [
            insertPortfolio.userId, insertPortfolio.name, insertPortfolio.strategy, insertPortfolio.strategyName,
            insertPortfolio.description, insertPortfolio.expectedReturn, insertPortfolio.riskLevel,
            insertPortfolio.targetAllocation, insertPortfolio.currentAllocation, insertPortfolio.totalValue,
            insertPortfolio.totalInvested, insertPortfolio.performance, insertPortfolio.lastRebalance
        ]);
        return result.rows[0];
    }

    async updatePortfolio(id, updates) {
        const keys = Object.keys(updates);
        const values = Object.values(updates);
        const setClause = keys.map((key, index) => `${key} = $${index + 2}`).join(', ');
        
        const result = await pool.query(`
            UPDATE portfolios 
            SET ${setClause}, updated_at = NOW()
            WHERE id = $1
            RETURNING *
        `, [id, ...values]);
        return result.rows[0] || null;
    }

    async deletePortfolio(id) {
        await pool.query(`DELETE FROM portfolios WHERE id = $1`, [id]);
    }

    async getPortfolioInvestments(portfolioId) {
        const result = await pool.query(`
            SELECT * FROM portfolio_investments 
            WHERE portfolio_id = $1 
            ORDER BY created_at DESC
        `, [portfolioId]);
        return result.rows;
    }

    async createPortfolioInvestment(insertInvestment) {
        const result = await pool.query(`
            INSERT INTO portfolio_investments (portfolio_id, asset_type, amount, purchase_price, current_value, performance)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [
            insertInvestment.portfolioId, insertInvestment.assetType, insertInvestment.amount,
            insertInvestment.purchasePrice, insertInvestment.currentValue, insertInvestment.performance
        ]);
        return result.rows[0];
    }

    async updatePortfolioInvestment(id, updates) {
        const keys = Object.keys(updates);
        const values = Object.values(updates);
        const setClause = keys.map((key, index) => `${key} = $${index + 2}`).join(', ');
        
        const result = await pool.query(`
            UPDATE portfolio_investments 
            SET ${setClause}, updated_at = NOW()
            WHERE id = $1
            RETURNING *
        `, [id, ...values]);
        return result.rows[0] || null;
    }

    // Profile customization methods
    async getProfileThemes() {
        const result = await pool.query(`SELECT * FROM profile_themes ORDER BY price ASC`);
        return result.rows;
    }

    async getUserThemes(userId) {
        const result = await pool.query(`
            SELECT * FROM profile_customizations 
            WHERE user_id = $1 AND customization_type = 'theme' AND is_active = true
        `, [userId]);
        return result.rows;
    }

    async getProfileBadges() {
        const result = await pool.query(`SELECT * FROM profile_badges ORDER BY category, rarity`);
        return result.rows;
    }

    async getUserBadges(userId) {
        const result = await pool.query(`
            SELECT ub.*, pb.* FROM user_badges ub
            JOIN profile_badges pb ON ub.badge_id = pb.id
            WHERE ub.user_id = $1
            ORDER BY ub.display_order ASC
        `, [userId]);
        return result.rows;
    }

    async awardBadge(userId, badgeId) {
        const result = await pool.query(`
            INSERT INTO user_badges (user_id, badge_id)
            VALUES ($1, $2)
            ON CONFLICT (user_id, badge_id) DO NOTHING
            RETURNING *
        `, [userId, badgeId]);
        return result.rows[0];
    }

    async createProfileCustomization(customizationData) {
        const result = await pool.query(`
            INSERT INTO profile_customizations (user_id, customization_type, customization_data, is_active)
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [
            customizationData.userId,
            customizationData.customizationType,
            JSON.stringify(customizationData.customizationData),
            customizationData.isActive
        ]);
        return result.rows[0];
    }

    async getUserCustomizations(userId) {
        const result = await pool.query(`
            SELECT * FROM profile_customizations 
            WHERE user_id = $1 AND is_active = true
        `, [userId]);
        return result.rows;
    }

    // Jail system methods
    async createJailRecord(jailData) {
        const result = await pool.query(`
            INSERT INTO jail_records (user_id, crime, sentence, fine, release_time, bail_amount)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [
            jailData.userId,
            jailData.crime,
            jailData.sentence,
            jailData.fine,
            jailData.releaseTime,
            jailData.bailAmount
        ]);
        return result.rows[0];
    }

    async getActiveJailRecord(userId) {
        const result = await pool.query(`
            SELECT * FROM jail_records 
            WHERE user_id = $1 AND is_released = false
            ORDER BY created_at DESC
            LIMIT 1
        `, [userId]);
        return result.rows[0];
    }

    async getUserJailRecords(userId) {
        const result = await pool.query(`
            SELECT * FROM jail_records 
            WHERE user_id = $1 
            ORDER BY created_at DESC
        `, [userId]);
        return result.rows;
    }

    async updateJailRecord(id, updates) {
        const result = await pool.query(`
            UPDATE jail_records 
            SET is_released = $2, updated_at = NOW()
            WHERE id = $1
            RETURNING *
        `, [id, updates.isReleased]);
        return result.rows[0];
    }

    async releaseFromJail(userId) {
        const activeRecord = await this.getActiveJailRecord(userId);
        if (activeRecord) {
            return await this.updateJailRecord(activeRecord.id, { 
                isReleased: true
            });
        }
        return null;
    }

    async isUserJailed(userId) {
        const activeRecord = await this.getActiveJailRecord(userId);
        if (!activeRecord) return false;
        
        const now = new Date();
        const releaseTime = new Date(activeRecord.release_time);
        
        // Auto-release if sentence is over
        if (now >= releaseTime) {
            await this.releaseFromJail(userId);
            return false;
        }
        
        return true;
    }

    async getJailTimeRemaining(userId) {
        const activeRecord = await this.getActiveJailRecord(userId);
        if (!activeRecord) return 0;
        
        const now = new Date();
        const releaseTime = new Date(activeRecord.release_time);
        const remainingMs = releaseTime - now;
        
        return Math.max(0, Math.ceil(remainingMs / 1000 / 60)); // minutes
    }

    // Onboarding operations
    async getOnboardingProgress(userId) {
        // If userId is a Discord ID string, convert to database user ID
        let dbUserId = userId;
        if (typeof userId === 'string' && userId.length > 10) {
            const user = await this.getUserByDiscordId(userId);
            if (!user) return null;
            dbUserId = user.id;
        }

        const [progress] = await db
            .select()
            .from(onboardingProgress)
            .where(eq(onboardingProgress.userId, dbUserId))
            .limit(1);

        if (!progress) return null;

        return {
            ...progress,
            stepsCompleted: JSON.parse(progress.stepsCompleted || '[]'),
            badgesEarned: JSON.parse(progress.badgesEarned || '[]')
        };
    }

    async createOnboardingProgress(data) {
        const [progress] = await db.insert(onboardingProgress).values(data).returning();
        return progress;
    }

    async updateOnboardingProgress(userId, data) {
        // If userId is a Discord ID string, convert to database user ID
        let dbUserId = userId;
        if (typeof userId === 'string' && userId.length > 10) {
            const user = await this.getUserByDiscordId(userId);
            if (!user) return null;
            dbUserId = user.id;
        }

        const [updated] = await db.update(onboardingProgress)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(onboardingProgress.userId, dbUserId))
            .returning();
        return updated;
    }

    async getUserBadges(userId) {
        // If userId is a Discord ID string, convert to database user ID
        let dbUserId = userId;
        if (typeof userId === 'string' && userId.length > 10) {
            const user = await this.getUserByDiscordId(userId);
            if (!user) return [];
            dbUserId = user.id;
        }

        const badges = await db
            .select({
                badge: achievementBadges,
                earnedAt: userAchievementBadges.earnedAt
            })
            .from(userAchievementBadges)
            .innerJoin(achievementBadges, eq(userAchievementBadges.badgeId, achievementBadges.id))
            .where(eq(userAchievementBadges.userId, dbUserId))
            .orderBy(userAchievementBadges.earnedAt);

        return badges;
    }

    async awardBadge(userId, badgeId) {
        // If userId is a Discord ID string, convert to database user ID
        let dbUserId = userId;
        if (typeof userId === 'string' && userId.length > 10) {
            const user = await this.getUserByDiscordId(userId);
            if (!user) return null;
            dbUserId = user.id;
        }

        // Check if user already has this badge
        const existing = await db
            .select()
            .from(userAchievementBadges)
            .where(eq(userAchievementBadges.userId, dbUserId))
            .where(eq(userAchievementBadges.badgeId, badgeId))
            .limit(1);

        if (existing.length > 0) return null;

        const [badge] = await db.insert(userAchievementBadges).values({
            userId: dbUserId,
            badgeId: badgeId,
            earnedAt: new Date()
        }).returning();

        return badge;
    }

    async getAllBadges() {
        return await db.select().from(achievementBadges).orderBy(achievementBadges.rarity, achievementBadges.name);
    }

    // Milestone tracking for sparkle effects
    async getUserMilestone(userId, milestoneType) {
        try {
            // Convert Discord ID to database user ID if needed
            let dbUserId = userId;
            if (typeof userId === 'string' && userId.length > 10) {
                const user = await this.getUserByDiscordId(userId);
                if (!user) return null;
                dbUserId = user.id;
            }

            // Use a simple approach - check if user has completed this milestone type
            const [milestone] = await db.select()
                .from(userAchievementBadges)
                .innerJoin(achievementBadges, eq(userAchievementBadges.badgeId, achievementBadges.id))
                .where(and(
                    eq(userAchievementBadges.userId, dbUserId),
                    eq(achievementBadges.category, milestoneType)
                ))
                .limit(1);
            
            return milestone;
        } catch (error) {
            console.error('Error getting user milestone:', error);
            return null;
        }
    }

    async recordMilestone(userId, milestoneType) {
        try {
            // Convert Discord ID to database user ID if needed
            let dbUserId = userId;
            if (typeof userId === 'string' && userId.length > 10) {
                const user = await this.getUserByDiscordId(userId);
                if (!user) return;
                dbUserId = user.id;
            }

            // Record milestone completion by awarding the appropriate badge
            const badge = await db.select()
                .from(achievementBadges)
                .where(eq(achievementBadges.category, milestoneType))
                .limit(1);
            
            if (badge.length > 0) {
                await this.awardBadge(dbUserId, badge[0].id);
            }
        } catch (error) {
            console.error('Error recording milestone:', error);
        }
    }

    async getUserPurchases(userId) {
        const purchases = await db.query.marketplaceListings.findMany({
            where: { buyerId: userId },
            orderBy: { createdAt: 'desc' }
        });
        return purchases || [];
    }

    // Confetti Preferences Operations
    async getConfettiPreferences(userId) {
        try {
            // Convert Discord ID to database user ID if needed
            let dbUserId = userId;
            if (typeof userId === 'string' && userId.length > 10) {
                const user = await this.getUserByDiscordId(userId);
                if (!user) return null;
                dbUserId = user.id;
            }

            const [preferences] = await db.select().from(confettiPreferences).where(eq(confettiPreferences.userId, dbUserId));
            
            if (preferences) {
                // Parse JSON fields
                return {
                    ...preferences,
                    customEmojis: JSON.parse(preferences.customEmojis || '[]'),
                    stylePreferences: JSON.parse(preferences.stylePreferences || '{}')
                };
            }
            
            return null;
        } catch (error) {
            console.error('Error getting confetti preferences:', error);
            return null;
        }
    }

    async createConfettiPreferences(userId, preferences) {
        try {
            // Convert Discord ID to database user ID if needed
            let dbUserId = userId;
            if (typeof userId === 'string' && userId.length > 10) {
                const user = await this.getUserByDiscordId(userId);
                if (!user) return null;
                dbUserId = user.id;
            }

            const insertData = {
                userId: dbUserId,
                preferredStyle: preferences.preferredStyle || 'celebration',
                intensity: preferences.intensity || 1.0,
                includeUserEmoji: preferences.includeUserEmoji !== false,
                favoriteEmoji: preferences.favoriteEmoji || '🎉',
                soundEnabled: preferences.soundEnabled !== false,
                animationSpeed: preferences.animationSpeed || 'normal',
                customEmojis: JSON.stringify(preferences.customEmojis || []),
                stylePreferences: JSON.stringify(preferences.stylePreferences || {})
            };

            const [newPreferences] = await db.insert(confettiPreferences).values(insertData).returning();
            return newPreferences;
        } catch (error) {
            console.error('Error creating confetti preferences:', error);
            return null;
        }
    }

    async updateConfettiPreferences(userId, updates) {
        try {
            // Convert Discord ID to database user ID if needed
            let dbUserId = userId;
            if (typeof userId === 'string' && userId.length > 10) {
                const user = await this.getUserByDiscordId(userId);
                if (!user) return null;
                dbUserId = user.id;
            }

            // Prepare update data
            const updateData = { ...updates };
            
            // Convert arrays/objects to JSON strings
            if (updates.customEmojis) {
                updateData.customEmojis = JSON.stringify(updates.customEmojis);
            }
            if (updates.stylePreferences) {
                updateData.stylePreferences = JSON.stringify(updates.stylePreferences);
            }

            updateData.updatedAt = new Date();

            const [updatedPreferences] = await db.update(confettiPreferences)
                .set(updateData)
                .where(eq(confettiPreferences.userId, dbUserId))
                .returning();

            return updatedPreferences;
        } catch (error) {
            console.error('Error updating confetti preferences:', error);
            return null;
        }
    }

    async getAchievementById(achievementId) {
        try {
            const [achievement] = await db.select().from(achievementBadges).where(eq(achievementBadges.badgeId, achievementId));
            return achievement || null;
        } catch (error) {
            console.error('Error getting achievement by ID:', error);
            return null;
        }
    }

    // Vitality Inventory Operations
    async getInventoryItem(userId, itemKey) {
        try {
            const [item] = await db.select().from(vitalityInventory)
                .where(and(eq(vitalityInventory.userId, userId), eq(vitalityInventory.itemKey, itemKey)));
            return item || null;
        } catch (error) {
            console.error('Error getting inventory item:', error);
            return null;
        }
    }

    async getUserInventory(userId) {
        try {
            const items = await db.select().from(vitalityInventory)
                .where(eq(vitalityInventory.userId, userId));
            return items || [];
        } catch (error) {
            console.error('Error getting user inventory:', error);
            return [];
        }
    }

    async addInventoryItem(userId, itemKey, quantity = 1) {
        try {
            const existing = await this.getInventoryItem(userId, itemKey);
            
            if (existing) {
                const [updated] = await db.update(vitalityInventory)
                    .set({ 
                        quantity: existing.quantity + quantity,
                        updatedAt: new Date()
                    })
                    .where(and(eq(vitalityInventory.userId, userId), eq(vitalityInventory.itemKey, itemKey)))
                    .returning();
                return updated;
            } else {
                const [created] = await db.insert(vitalityInventory)
                    .values({ userId, itemKey, quantity })
                    .returning();
                return created;
            }
        } catch (error) {
            console.error('Error adding inventory item:', error);
            return null;
        }
    }

    async removeInventoryItem(userId, itemKey, quantity = 1) {
        try {
            const existing = await this.getInventoryItem(userId, itemKey);
            
            if (!existing || existing.quantity < quantity) {
                return { success: false, error: 'Insufficient quantity' };
            }

            const newQuantity = existing.quantity - quantity;

            if (newQuantity === 0) {
                await db.delete(vitalityInventory)
                    .where(and(eq(vitalityInventory.userId, userId), eq(vitalityInventory.itemKey, itemKey)));
                return { success: true, newQuantity: 0 };
            } else {
                const [updated] = await db.update(vitalityInventory)
                    .set({ 
                        quantity: newQuantity,
                        updatedAt: new Date()
                    })
                    .where(and(eq(vitalityInventory.userId, userId), eq(vitalityInventory.itemKey, itemKey)))
                    .returning();
                return { success: true, newQuantity: updated.quantity };
            }
        } catch (error) {
            console.error('Error removing inventory item:', error);
            return { success: false, error: error.message };
        }
    }

    // XP System Operations
    async getUserProgression(userId) {
        try {
            const [progression] = await db.select().from(userProgression)
                .where(eq(userProgression.userId, userId));
            return progression || null;
        } catch (error) {
            console.error('Error getting user progression:', error);
            return null;
        }
    }

    async createUserProgression(data) {
        try {
            const [progression] = await db.insert(userProgression)
                .values(data)
                .returning();
            return progression;
        } catch (error) {
            console.error('Error creating user progression:', error);
            return null;
        }
    }

    async updateUserProgression(userId, updates) {
        try {
            const [updated] = await db.update(userProgression)
                .set({ ...updates, updatedAt: new Date() })
                .where(eq(userProgression.userId, userId))
                .returning();
            return updated;
        } catch (error) {
            console.error('Error updating user progression:', error);
            return null;
        }
    }

    async createXpAuditLog(data) {
        try {
            const [log] = await db.insert(xpAuditLogs)
                .values(data)
                .returning();
            return log;
        } catch (error) {
            console.error('Error creating XP audit log:', error);
            return null;
        }
    }

    async getXpAuditLogs(userId, limit = 50) {
        try {
            const logs = await db.select().from(xpAuditLogs)
                .where(eq(xpAuditLogs.userId, userId))
                .orderBy(desc(xpAuditLogs.createdAt))
                .limit(limit);
            return logs;
        } catch (error) {
            console.error('Error getting XP audit logs:', error);
            return [];
        }
    }

    async getUserCars(userId) {
        try {
            const { userCars } = require('../shared/schema');
            const cars = await db.select()
                .from(userCars)
                .where(eq(userCars.userId, userId));
            
            return cars.map(car => ({
                ...car,
                carData: car.carData ? JSON.parse(car.carData) : null
            }));
        } catch (error) {
            console.error('Error getting user cars:', error);
            return [];
        }
    }

    async getUserCar(userId, carId) {
        try {
            const { userCars } = require('../shared/schema');
            const [car] = await db.select()
                .from(userCars)
                .where(and(eq(userCars.userId, userId), eq(userCars.id, carId)));
            
            if (!car) return null;
            
            return {
                ...car,
                carData: car.carData ? JSON.parse(car.carData) : null
            };
        } catch (error) {
            console.error('Error getting user car:', error);
            return null;
        }
    }

    async createUserCar(data) {
        try {
            const { userCars } = require('../shared/schema');
            const [car] = await db.insert(userCars).values(data).returning();
            return car;
        } catch (error) {
            console.error('Error creating user car:', error);
            return null;
        }
    }

    async updateUserCar(carId, updates) {
        try {
            const { userCars } = require('../shared/schema');
            const [updated] = await db.update(userCars)
                .set(updates)
                .where(eq(userCars.id, carId))
                .returning();
            return updated;
        } catch (error) {
            console.error('Error updating user car:', error);
            return null;
        }
    }

    async getCarsWithPaymentsDue() {
        try {
            const { userCars } = require('../shared/schema');
            const now = new Date();
            const threeDaysFromNow = new Date(now.getTime() + (3 * 24 * 60 * 60 * 1000));
            
            const cars = await db.select()
                .from(userCars)
                .where(and(
                    eq(userCars.isPaidOff, false),
                    lte(userCars.nextPaymentDue, threeDaysFromNow)
                ));
            
            return cars.map(car => ({
                ...car,
                carData: car.carData ? JSON.parse(car.carData) : null
            }));
        } catch (error) {
            console.error('Error getting cars with payments due:', error);
            return [];
        }
    }

    async recordCarPayment(data) {
        try {
            const { carPaymentHistory } = require('../shared/schema');
            const [payment] = await db.insert(carPaymentHistory).values(data).returning();
            return payment;
        } catch (error) {
            console.error('Error recording car payment:', error);
            return null;
        }
    }

    async repossessCar(carId) {
        try {
            const { userCars } = require('../shared/schema');
            await db.delete(userCars).where(eq(userCars.id, carId));
            return true;
        } catch (error) {
            console.error('Error repossessing car:', error);
            return false;
        }
    }
}

const storage = new DatabaseStorage();
module.exports = { storage };