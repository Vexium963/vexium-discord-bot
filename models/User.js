const { storage } = require('../server/storage');

class User {
    constructor(data) {
        this.id = data.id;
        this.discordId = data.discordId;
        this.username = data.username;
        this.discriminator = data.discriminator;
        this.avatarUrl = data.avatarUrl;
        this.isVerified = data.isVerified;
        this.createdAt = data.createdAt;
        this.updatedAt = data.updatedAt;
    }

    static async findByDiscordId(discordId) {
        try {
            const userData = await storage.getUserByDiscordId(discordId);
            return userData ? new User(userData) : null;
        } catch (error) {
            console.error('Error finding user by Discord ID:', error);
            return null;
        }
    }

    static async findById(id) {
        try {
            const userData = await storage.getUser(id);
            return userData ? new User(userData) : null;
        } catch (error) {
            console.error('Error finding user by ID:', error);
            return null;
        }
    }

    static async create(userData) {
        try {
            const createdUser = await storage.createUser(userData);
            return new User(createdUser);
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    }

    async update(updates) {
        try {
            const updatedUser = await storage.updateUser(this.id, updates);
            if (updatedUser) {
                // Update current instance
                Object.assign(this, updatedUser);
                return this;
            }
            return null;
        } catch (error) {
            console.error('Error updating user:', error);
            throw error;
        }
    }

    async getProfile() {
        try {
            return await storage.getProfile(this.id);
        } catch (error) {
            console.error('Error getting user profile:', error);
            return null;
        }
    }

    async getWallet() {
        try {
            return await storage.getWallet(this.id);
        } catch (error) {
            console.error('Error getting user wallet:', error);
            return null;
        }
    }

    async getBankingAccount() {
        try {
            return await storage.getBankingAccount(this.id);
        } catch (error) {
            console.error('Error getting banking account:', error);
            return null;
        }
    }

    async getTransactions(limit = 50) {
        try {
            return await storage.getUserTransactions(this.id, limit);
        } catch (error) {
            console.error('Error getting user transactions:', error);
            return [];
        }
    }

    async getLoans() {
        try {
            return await storage.getUserLoans(this.id);
        } catch (error) {
            console.error('Error getting user loans:', error);
            return [];
        }
    }

    async getInvestments() {
        try {
            return await storage.getUserInvestments(this.id);
        } catch (error) {
            console.error('Error getting user investments:', error);
            return [];
        }
    }

    async getMarketplaceListings() {
        try {
            // This would need a custom method in storage
            const allListings = await storage.getMarketplaceListings(1000, 0);
            return allListings.filter(listing => listing.sellerId === this.id);
        } catch (error) {
            console.error('Error getting marketplace listings:', error);
            return [];
        }
    }

    async verify() {
        try {
            return await this.update({ isVerified: true });
        } catch (error) {
            console.error('Error verifying user:', error);
            throw error;
        }
    }

    async unverify() {
        try {
            return await this.update({ isVerified: false });
        } catch (error) {
            console.error('Error unverifying user:', error);
            throw error;
        }
    }

    isVerified() {
        return this.isVerified === true;
    }

    getDisplayName() {
        return this.discriminator ? `${this.username}#${this.discriminator}` : this.username;
    }

    getAvatarUrl() {
        return this.avatarUrl || 'https://cdn.discordapp.com/embed/avatars/0.png';
    }

    async hasPermission(permission) {
        try {
            // Basic permission system
            if (!this.isVerified && permission !== 'create_ticket') {
                return false;
            }

            const basicPermissions = [
                'view_profile',
                'edit_profile',
                'use_wallet',
                'use_marketplace',
                'use_banking',
                'create_ticket'
            ];

            return basicPermissions.includes(permission);
        } catch (error) {
            console.error('Error checking user permissions:', error);
            return false;
        }
    }

    async getStats() {
        try {
            const wallet = await this.getWallet();
            const bankAccount = await this.getBankingAccount();
            const transactions = await this.getTransactions(100);
            const loans = await this.getLoans();
            const investments = await this.getInvestments();
            const listings = await this.getMarketplaceListings();

            return {
                walletBalance: wallet ? parseFloat(wallet.vexiumBalance) : 0,
                bankBalance: bankAccount ? parseFloat(bankAccount.balance) : 0,
                totalTransactions: transactions.length,
                activeLoans: loans.filter(l => l.status === 'approved').length,
                totalLoans: loans.length,
                activeInvestments: investments.filter(i => i.status === 'active').length,
                totalInvestments: investments.length,
                activeListings: listings.filter(l => l.status === 'active').length,
                totalListings: listings.length,
                creditScore: bankAccount ? bankAccount.creditScore : 0,
                memberSince: this.createdAt,
                lastActivity: this.updatedAt,
                isPhantomLinked: wallet ? wallet.isLinked : false
            };
        } catch (error) {
            console.error('Error getting user stats:', error);
            return null;
        }
    }

    async calculateNetWorth() {
        try {
            const wallet = await this.getWallet();
            const bankAccount = await this.getBankingAccount();
            const investments = await this.getInvestments();
            const loans = await this.getLoans();

            let netWorth = 0;

            // Add wallet balance
            if (wallet) {
                netWorth += parseFloat(wallet.vexiumBalance);
            }

            // Add bank balance
            if (bankAccount) {
                netWorth += parseFloat(bankAccount.balance);
            }

            // Add investment values
            investments.forEach(investment => {
                if (investment.status === 'active') {
                    netWorth += parseFloat(investment.currentValue);
                }
            });

            // Subtract loan balances
            loans.forEach(loan => {
                if (loan.status === 'approved') {
                    netWorth -= parseFloat(loan.remainingBalance);
                }
            });

            return Math.max(0, netWorth);
        } catch (error) {
            console.error('Error calculating net worth:', error);
            return 0;
        }
    }

    toJSON() {
        return {
            id: this.id,
            discordId: this.discordId,
            username: this.username,
            discriminator: this.discriminator,
            avatarUrl: this.avatarUrl,
            isVerified: this.isVerified,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt
        };
    }

    toString() {
        return `User(${this.id}, ${this.getDisplayName()}, verified: ${this.isVerified})`;
    }
}

module.exports = User;
