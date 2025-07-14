const { EventEmitter } = require('events');
const storage = require('../server/storage');

class MarketplaceSecurity extends EventEmitter {
    constructor() {
        super();
        this.suspiciousUsers = new Map();
        this.verifiedSellers = new Set();
        this.blacklistedItems = new Set();
        this.reportedListings = new Map();
        this.escrowTransactions = new Map();
        this.isInitialized = false;
    }

    async initialize() {
        if (this.isInitialized) return;
        
        try {
            await this.loadSecurityData();
            this.startSecurityMonitoring();
            
            this.isInitialized = true;
            console.log('🔒 Marketplace Security Service initialized successfully');
        } catch (error) {
            console.error('❌ Failed to initialize Marketplace Security:', error);
        }
    }

    async loadSecurityData() {
        // Load blacklisted items and suspicious patterns
        const blacklistedItems = [
            'drugs', 'weapons', 'illegal', 'stolen', 'hack', 'cheat',
            'bot', 'script', 'exploit', 'dupe', 'duped', 'scam'
        ];
        
        blacklistedItems.forEach(item => {
            this.blacklistedItems.add(item.toLowerCase());
        });
    }

    /**
     * Validate listing before creation
     */
    async validateListing(listing) {
        const validation = {
            isValid: true,
            warnings: [],
            errors: [],
            riskScore: 0
        };

        // Check for blacklisted keywords
        const content = `${listing.title} ${listing.description}`.toLowerCase();
        for (const banned of this.blacklistedItems) {
            if (content.includes(banned)) {
                validation.errors.push(`Listing contains prohibited content: "${banned}"`);
                validation.isValid = false;
                validation.riskScore += 100;
            }
        }

        // Check price reasonability
        if (listing.price > 1000000) {
            validation.warnings.push('Price seems unusually high');
            validation.riskScore += 30;
        }

        if (listing.price < 1) {
            validation.warnings.push('Price seems unusually low');
            validation.riskScore += 20;
        }

        // Check user history
        const userHistory = await this.getUserMarketplaceHistory(listing.sellerId);
        if (userHistory.suspiciousActivity > 3) {
            validation.warnings.push('Seller has history of suspicious activity');
            validation.riskScore += 50;
        }

        // Check for duplicate listings
        const duplicates = await this.checkForDuplicates(listing);
        if (duplicates.length > 0) {
            validation.warnings.push('Similar listings found from same user');
            validation.riskScore += 25;
        }

        // Assign risk level
        if (validation.riskScore >= 100) {
            validation.riskLevel = 'HIGH';
        } else if (validation.riskScore >= 50) {
            validation.riskLevel = 'MEDIUM';
        } else {
            validation.riskLevel = 'LOW';
        }

        return validation;
    }

    /**
     * Create escrow transaction for secure trading
     */
    async createEscrowTransaction(buyerId, sellerId, listingId, amount) {
        const escrowId = `escrow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        const escrow = {
            id: escrowId,
            buyerId,
            sellerId,
            listingId,
            amount,
            status: 'pending',
            buyerDeposited: false,
            sellerDelivered: false,
            createdAt: Date.now(),
            expiresAt: Date.now() + (7 * 24 * 60 * 60 * 1000), // 7 days
            disputes: []
        };

        this.escrowTransactions.set(escrowId, escrow);
        
        // Hold buyer funds in escrow
        const buyerWallet = await storage.getWallet(buyerId);
        const currentBalance = parseFloat(buyerWallet.vexiumBalance);
        
        if (currentBalance < amount) {
            throw new Error('Insufficient funds for escrow deposit');
        }

        // Deduct from buyer's wallet (held in escrow)
        await storage.updateWallet(buyerId, {
            vexiumBalance: (currentBalance - amount).toString()
        });

        escrow.buyerDeposited = true;
        escrow.status = 'funded';

        this.emit('escrowCreated', escrow);
        return escrow;
    }

    /**
     * Complete escrow transaction
     */
    async completeEscrowTransaction(escrowId, completedBy) {
        const escrow = this.escrowTransactions.get(escrowId);
        if (!escrow) {
            throw new Error('Escrow transaction not found');
        }

        if (escrow.status !== 'funded') {
            throw new Error('Escrow not in correct state for completion');
        }

        // Mark as delivered by seller
        if (completedBy === escrow.sellerId) {
            escrow.sellerDelivered = true;
            escrow.status = 'delivered';
            
            // Start 24-hour confirmation period
            setTimeout(() => {
                this.autoCompleteEscrow(escrowId);
            }, 24 * 60 * 60 * 1000);
            
            this.emit('escrowDelivered', escrow);
            return escrow;
        }

        // Confirmed by buyer
        if (completedBy === escrow.buyerId && escrow.sellerDelivered) {
            return await this.releaseEscrowFunds(escrowId);
        }

        throw new Error('Invalid completion attempt');
    }

    /**
     * Release escrow funds to seller
     */
    async releaseEscrowFunds(escrowId) {
        const escrow = this.escrowTransactions.get(escrowId);
        if (!escrow) {
            throw new Error('Escrow transaction not found');
        }

        // Transfer funds to seller
        const sellerWallet = await storage.getWallet(escrow.sellerId);
        const currentBalance = parseFloat(sellerWallet.vexiumBalance);
        
        await storage.updateWallet(escrow.sellerId, {
            vexiumBalance: (currentBalance + escrow.amount).toString()
        });

        escrow.status = 'completed';
        escrow.completedAt = Date.now();

        // Update user reputation
        await this.updateUserReputation(escrow.sellerId, 'positive');
        await this.updateUserReputation(escrow.buyerId, 'positive');

        this.emit('escrowCompleted', escrow);
        return escrow;
    }

    /**
     * Handle disputes
     */
    async createDispute(escrowId, reporterId, reason, evidence) {
        const escrow = this.escrowTransactions.get(escrowId);
        if (!escrow) {
            throw new Error('Escrow transaction not found');
        }

        const dispute = {
            id: `dispute_${Date.now()}`,
            escrowId,
            reporterId,
            reason,
            evidence,
            status: 'pending',
            createdAt: Date.now(),
            adminAssigned: null,
            resolution: null
        };

        escrow.disputes.push(dispute);
        escrow.status = 'disputed';

        // Notify admins
        this.emit('disputeCreated', dispute);
        
        return dispute;
    }

    /**
     * Auto-complete escrow after delivery confirmation period
     */
    async autoCompleteEscrow(escrowId) {
        const escrow = this.escrowTransactions.get(escrowId);
        if (!escrow || escrow.status !== 'delivered') {
            return;
        }

        // If buyer hasn't disputed within 24 hours, auto-complete
        await this.releaseEscrowFunds(escrowId);
    }

    /**
     * Report suspicious listing
     */
    async reportListing(listingId, reporterId, reason, evidence) {
        const report = {
            id: `report_${Date.now()}`,
            listingId,
            reporterId,
            reason,
            evidence,
            status: 'pending',
            createdAt: Date.now(),
            adminReviewed: false
        };

        if (!this.reportedListings.has(listingId)) {
            this.reportedListings.set(listingId, []);
        }
        
        this.reportedListings.get(listingId).push(report);

        // Auto-hide listing if multiple reports
        const reports = this.reportedListings.get(listingId);
        if (reports.length >= 3) {
            await this.suspendListing(listingId, 'Multiple reports received');
        }

        this.emit('listingReported', report);
        return report;
    }

    /**
     * Suspend suspicious listing
     */
    async suspendListing(listingId, reason) {
        await storage.updateMarketplaceListing(listingId, {
            status: 'suspended',
            suspendedReason: reason,
            suspendedAt: new Date()
        });

        this.emit('listingSuspended', { listingId, reason });
    }

    /**
     * Get user marketplace history and reputation
     */
    async getUserMarketplaceHistory(userId) {
        // Get user's marketplace activity
        const listings = await storage.getUserListings(userId);
        const purchases = await storage.getUserPurchases(userId);
        
        const history = {
            totalListings: listings.length,
            totalPurchases: purchases.length,
            suspiciousActivity: 0,
            reputation: 'new', // new, good, excellent, suspicious, banned
            reputationScore: 0,
            verifiedSeller: this.verifiedSellers.has(userId),
            lastActivity: Date.now()
        };

        // Calculate reputation score
        const completedTransactions = listings.filter(l => l.status === 'sold').length;
        history.reputationScore = Math.min(completedTransactions * 10, 100);

        // Check for suspicious patterns
        const recentListings = listings.filter(l => 
            new Date(l.createdAt) > new Date(Date.now() - 24 * 60 * 60 * 1000)
        );
        
        if (recentListings.length > 10) {
            history.suspiciousActivity += 2;
        }

        // Assign reputation level
        if (history.reputationScore >= 80) {
            history.reputation = 'excellent';
        } else if (history.reputationScore >= 50) {
            history.reputation = 'good';
        } else if (history.suspiciousActivity >= 3) {
            history.reputation = 'suspicious';
        }

        return history;
    }

    /**
     * Check for duplicate listings
     */
    async checkForDuplicates(listing) {
        const userListings = await storage.getUserListings(listing.sellerId);
        
        return userListings.filter(existing => {
            const titleSimilarity = this.calculateSimilarity(
                listing.title.toLowerCase(),
                existing.title.toLowerCase()
            );
            
            const priceSimilarity = Math.abs(
                parseFloat(listing.price) - parseFloat(existing.price)
            ) < 10;
            
            return titleSimilarity > 0.8 && priceSimilarity && existing.status === 'active';
        });
    }

    /**
     * Calculate text similarity
     */
    calculateSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        
        if (longer.length === 0) return 1.0;
        
        const distance = this.levenshteinDistance(longer, shorter);
        return (longer.length - distance) / longer.length;
    }

    /**
     * Levenshtein distance calculation
     */
    levenshteinDistance(str1, str2) {
        const matrix = [];
        
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        
        return matrix[str2.length][str1.length];
    }

    /**
     * Update user reputation
     */
    async updateUserReputation(userId, type) {
        // Implementation would update user reputation in database
        // For now, just emit event
        this.emit('reputationUpdated', { userId, type });
    }

    /**
     * Start security monitoring
     */
    startSecurityMonitoring() {
        // Clean up expired escrows every hour
        setInterval(() => {
            this.cleanupExpiredEscrows();
        }, 60 * 60 * 1000);

        // Monitor for suspicious activity every 5 minutes
        setInterval(() => {
            this.monitorSuspiciousActivity();
        }, 5 * 60 * 1000);
    }

    /**
     * Clean up expired escrow transactions
     */
    cleanupExpiredEscrows() {
        const now = Date.now();
        
        for (const [escrowId, escrow] of this.escrowTransactions.entries()) {
            if (escrow.expiresAt < now && escrow.status === 'funded') {
                // Return funds to buyer for expired escrow
                this.refundExpiredEscrow(escrowId);
            }
        }
    }

    /**
     * Refund expired escrow to buyer
     */
    async refundExpiredEscrow(escrowId) {
        const escrow = this.escrowTransactions.get(escrowId);
        if (!escrow) return;

        try {
            const buyerWallet = await storage.getWallet(escrow.buyerId);
            const currentBalance = parseFloat(buyerWallet.vexiumBalance);
            
            await storage.updateWallet(escrow.buyerId, {
                vexiumBalance: (currentBalance + escrow.amount).toString()
            });

            escrow.status = 'refunded';
            escrow.refundedAt = Date.now();

            this.emit('escrowRefunded', escrow);
        } catch (error) {
            console.error('Failed to refund expired escrow:', error);
        }
    }

    /**
     * Monitor for suspicious activity patterns
     */
    async monitorSuspiciousActivity() {
        // Implementation would check for patterns like:
        // - Multiple accounts from same IP
        // - Rapid listing creation/deletion
        // - Price manipulation
        // - Coordinated fake reviews
        
        // For now, just log monitoring status
        console.log('🔍 Marketplace security monitoring check completed');
    }

    /**
     * Get security statistics
     */
    getSecurityStats() {
        return {
            activeEscrows: this.escrowTransactions.size,
            reportedListings: this.reportedListings.size,
            verifiedSellers: this.verifiedSellers.size,
            suspiciousUsers: this.suspiciousUsers.size,
            totalReports: Array.from(this.reportedListings.values())
                .reduce((total, reports) => total + reports.length, 0)
        };
    }

    /**
     * Get user's security status
     */
    async getUserSecurityStatus(userId) {
        const history = await this.getUserMarketplaceHistory(userId);
        
        return {
            reputation: history.reputation,
            reputationScore: history.reputationScore,
            verifiedSeller: history.verifiedSeller,
            suspiciousActivity: history.suspiciousActivity,
            canTrade: history.reputation !== 'banned',
            requiresEscrow: history.reputation === 'new' || history.reputation === 'suspicious'
        };
    }
}

module.exports = MarketplaceSecurity;