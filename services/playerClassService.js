const { storage } = require('../server/storage');

class PlayerClassService {
    constructor(client) {
        this.client = client;
        
        // 4-Tier Player Class System from Blueprint
        this.PLAYER_CLASSES = {
            PEASANTS: {
                id: 'peasants',
                name: 'Peasants',
                minBalance: 0,
                maxBalance: 9999,
                emoji: '🌾',
                color: '#8B4513',
                description: 'New to VexiumVerse, learning the ropes',
                benefits: {
                    dailyClaimBonus: 0.0,        // No bonus
                    workCooldownReduction: 0.0,   // No reduction
                    transactionFeeDiscount: 0.0, // No discount
                    specialFeatures: [],
                    maxLoanAmount: 1000,
                    interestRateBonus: 0.0
                },
                features: {
                    canUseBasicCommands: true,
                    canTrade: true,
                    canRisk: true,
                    canInvest: false,
                    canStake: false,
                    hasVIPAccess: false,
                    canCreateNFT: false
                },
                restrictions: {
                    dailyWithdrawLimit: 500,
                    maxMarketplaceListings: 2,
                    riskActivityLimit: 3 // per day
                }
            },
            CITIZENS: {
                id: 'citizens',
                name: 'Citizens',
                minBalance: 10000,
                maxBalance: 99999,
                emoji: '🏘️',
                color: '#4169E1',
                description: 'Established members of VexiumVerse community',
                benefits: {
                    dailyClaimBonus: 0.15,        // 15% bonus
                    workCooldownReduction: 0.10,   // 10% faster
                    transactionFeeDiscount: 0.05, // 5% discount
                    specialFeatures: ['enhanced_daily', 'priority_support'],
                    maxLoanAmount: 5000,
                    interestRateBonus: 0.5 // +0.5% interest
                },
                features: {
                    canUseBasicCommands: true,
                    canTrade: true,
                    canRisk: true,
                    canInvest: true,
                    canStake: true,
                    hasVIPAccess: false,
                    canCreateNFT: false
                },
                restrictions: {
                    dailyWithdrawLimit: 2000,
                    maxMarketplaceListings: 5,
                    riskActivityLimit: 5 // per day
                }
            },
            ELITES: {
                id: 'elites',
                name: 'Elites',
                minBalance: 100000,
                maxBalance: 999999,
                emoji: '💎',
                color: '#FFD700',
                description: 'Elite members with significant wealth and influence',
                benefits: {
                    dailyClaimBonus: 0.30,        // 30% bonus
                    workCooldownReduction: 0.20,   // 20% faster
                    transactionFeeDiscount: 0.15, // 15% discount
                    specialFeatures: ['vip_lounge', 'exclusive_investments', 'elite_rewards'],
                    maxLoanAmount: 25000,
                    interestRateBonus: 1.0 // +1.0% interest
                },
                features: {
                    canUseBasicCommands: true,
                    canTrade: true,
                    canRisk: true,
                    canInvest: true,
                    canStake: true,
                    hasVIPAccess: true,
                    canCreateNFT: true
                },
                restrictions: {
                    dailyWithdrawLimit: 10000,
                    maxMarketplaceListings: 15,
                    riskActivityLimit: 10 // per day
                }
            },
            SYNDICATE: {
                id: 'syndicate',
                name: 'Syndicate',
                minBalance: 1000000,
                maxBalance: Infinity,
                emoji: '👑',
                color: '#8A2BE2',
                description: 'Ultimate power holders and governance members',
                benefits: {
                    dailyClaimBonus: 0.50,        // 50% bonus
                    workCooldownReduction: 0.35,   // 35% faster
                    transactionFeeDiscount: 0.25, // 25% discount
                    specialFeatures: ['syndicate_council', 'treasury_access', 'governance_voting', 'exclusive_channels'],
                    maxLoanAmount: 100000,
                    interestRateBonus: 2.0 // +2.0% interest
                },
                features: {
                    canUseBasicCommands: true,
                    canTrade: true,
                    canRisk: true,
                    canInvest: true,
                    canStake: true,
                    hasVIPAccess: true,
                    canCreateNFT: true,
                    canGovernanceVote: true,
                    hasTreasuryAccess: true
                },
                restrictions: {
                    dailyWithdrawLimit: Infinity,
                    maxMarketplaceListings: Infinity,
                    riskActivityLimit: Infinity
                }
            }
        };

        // Class progression milestones
        this.CLASS_MILESTONES = [
            { balance: 10000, class: 'CITIZENS', reward: 500 },
            { balance: 100000, class: 'ELITES', reward: 2500 },
            { balance: 1000000, class: 'SYNDICATE', reward: 15000 }
        ];

        console.log('PlayerClassService initialized with 4-tier wealth system');
    }

    /**
     * Get user's current player class based on their balance
     * @param {number} balance - User's current token balance
     * @returns {Object} - Player class information
     */
    getPlayerClass(balance) {
        for (const [key, playerClass] of Object.entries(this.PLAYER_CLASSES)) {
            if (balance >= playerClass.minBalance && balance <= playerClass.maxBalance) {
                return {
                    key,
                    ...playerClass,
                    currentBalance: balance,
                    progressToNext: this.getProgressToNextClass(balance, key)
                };
            }
        }
        // Fallback to Peasants if no match
        return {
            key: 'PEASANTS',
            ...this.PLAYER_CLASSES.PEASANTS,
            currentBalance: balance,
            progressToNext: this.getProgressToNextClass(balance, 'PEASANTS')
        };
    }

    /**
     * Calculate progress to next class tier
     * @param {number} balance - Current balance
     * @param {string} currentClassKey - Current class key
     * @returns {Object} - Progress information
     */
    getProgressToNextClass(balance, currentClassKey) {
        const classOrder = ['PEASANTS', 'CITIZENS', 'ELITES', 'SYNDICATE'];
        const currentIndex = classOrder.indexOf(currentClassKey);
        
        if (currentIndex === -1 || currentIndex === classOrder.length - 1) {
            return { nextClass: null, tokensNeeded: 0, progressPercent: 100 };
        }
        
        const nextClassKey = classOrder[currentIndex + 1];
        const nextClass = this.PLAYER_CLASSES[nextClassKey];
        const tokensNeeded = nextClass.minBalance - balance;
        const progressPercent = Math.min(100, (balance / nextClass.minBalance) * 100);
        
        return {
            nextClass: {
                key: nextClassKey,
                name: nextClass.name,
                emoji: nextClass.emoji,
                minBalance: nextClass.minBalance
            },
            tokensNeeded: Math.max(0, tokensNeeded),
            progressPercent
        };
    }

    /**
     * Apply class benefits to a base reward amount
     * @param {number} baseAmount - Base reward amount
     * @param {string} benefitType - Type of benefit (dailyClaimBonus, workCooldownReduction, etc.)
     * @param {number} userBalance - User's current balance
     * @returns {number} - Modified amount with class benefits
     */
    applyClassBenefit(baseAmount, benefitType, userBalance) {
        const playerClass = this.getPlayerClass(userBalance);
        const benefit = playerClass.benefits[benefitType] || 0;
        
        if (benefitType === 'dailyClaimBonus') {
            return baseAmount * (1 + benefit); // Additive bonus
        } else if (benefitType === 'workCooldownReduction') {
            return baseAmount * (1 - benefit); // Reduction
        } else if (benefitType === 'transactionFeeDiscount') {
            return baseAmount * (1 - benefit); // Discount
        }
        
        return baseAmount;
    }

    /**
     * Check if user has access to a feature based on their class
     * @param {number} userBalance - User's current balance
     * @param {string} feature - Feature to check
     * @returns {boolean} - Whether user has access
     */
    hasFeatureAccess(userBalance, feature) {
        const playerClass = this.getPlayerClass(userBalance);
        return playerClass.features[feature] || false;
    }

    /**
     * Check if user is within their restriction limits
     * @param {number} userBalance - User's current balance
     * @param {string} restriction - Restriction to check
     * @param {number} currentUsage - Current usage amount
     * @returns {Object} - Restriction status
     */
    checkRestriction(userBalance, restriction, currentUsage = 0) {
        const playerClass = this.getPlayerClass(userBalance);
        const limit = playerClass.restrictions[restriction];
        
        if (limit === Infinity) {
            return { allowed: true, remaining: Infinity, limit: Infinity };
        }
        
        const remaining = Math.max(0, limit - currentUsage);
        return {
            allowed: currentUsage < limit,
            remaining,
            limit,
            exceeded: currentUsage >= limit
        };
    }

    /**
     * Check for class progression and award milestone rewards
     * @param {string} userId - User's Discord ID
     * @param {number} newBalance - User's new balance
     * @returns {Object} - Progression result
     */
    async checkClassProgression(userId, newBalance) {
        try {
            // Get user's stored class progression data
            let user = await storage.getUserByDiscordId(userId);
            if (!user) return { success: false, error: 'User not found' };

            // Get user's profile to check last known class
            let profile = await storage.getProfile(user.id);
            const lastKnownClass = profile?.profileStats?.lastPlayerClass || 'PEASANTS';
            
            const currentClass = this.getPlayerClass(newBalance);
            const currentClassKey = currentClass.key;

            // Check if class has changed
            if (lastKnownClass !== currentClassKey) {
                // Award milestone reward if progressing up
                const classOrder = ['PEASANTS', 'CITIZENS', 'ELITES', 'SYNDICATE'];
                const lastIndex = classOrder.indexOf(lastKnownClass);
                const currentIndex = classOrder.indexOf(currentClassKey);
                
                if (currentIndex > lastIndex) {
                    // User progressed to higher class
                    const milestone = this.CLASS_MILESTONES.find(m => m.class === currentClassKey);
                    
                    if (milestone) {
                        // Award milestone reward
                        const tokenManager = this.client.tokenManager;
                        if (tokenManager) {
                            await tokenManager.addTokens(
                                userId,
                                milestone.reward,
                                `Class progression to ${currentClass.name}`,
                                'class_milestone',
                                tokenManager.tokensToUsd(milestone.reward)
                            );
                        }

                        // Update profile with new class
                        const updatedStats = {
                            ...(profile?.profileStats || {}),
                            lastPlayerClass: currentClassKey,
                            classProgressionHistory: [
                                ...(profile?.profileStats?.classProgressionHistory || []),
                                {
                                    from: lastKnownClass,
                                    to: currentClassKey,
                                    timestamp: new Date().toISOString(),
                                    balance: newBalance,
                                    reward: milestone.reward
                                }
                            ]
                        };

                        await storage.updateProfile(user.id, {
                            profileStats: updatedStats
                        });

                        return {
                            success: true,
                            classProgression: true,
                            previousClass: this.PLAYER_CLASSES[lastKnownClass],
                            newClass: currentClass,
                            milestoneReward: milestone.reward,
                            message: `Congratulations! You've ascended to ${currentClass.emoji} ${currentClass.name} class!`
                        };
                    }
                }
            }

            return {
                success: true,
                classProgression: false,
                currentClass
            };

        } catch (error) {
            console.error('Error checking class progression:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get comprehensive class status for a user
     * @param {string} userId - User's Discord ID
     * @returns {Object} - Complete class status
     */
    async getUserClassStatus(userId) {
        try {
            const tokenManager = this.client.tokenManager;
            const balanceResult = await tokenManager.getBalance(userId);
            
            if (!balanceResult.success) {
                return { success: false, error: 'Could not get user balance' };
            }

            const balance = balanceResult.balance;
            const playerClass = this.getPlayerClass(balance);
            
            return {
                success: true,
                balance,
                playerClass,
                features: playerClass.features,
                benefits: playerClass.benefits,
                restrictions: playerClass.restrictions,
                progressToNext: playerClass.progressToNext,
                classHistory: await this.getClassHistory(userId)
            };

        } catch (error) {
            console.error('Error getting user class status:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get user's class progression history
     * @param {string} userId - User's Discord ID
     * @returns {Array} - Class progression history
     */
    async getClassHistory(userId) {
        try {
            let user = await storage.getUserByDiscordId(userId);
            if (!user) return [];

            let profile = await storage.getProfile(user.id);
            return profile?.profileStats?.classProgressionHistory || [];

        } catch (error) {
            console.error('Error getting class history:', error);
            return [];
        }
    }

    /**
     * Get all players by class for analytics
     * @returns {Object} - Players grouped by class
     */
    async getPlayersByClass() {
        // This would require a database query to get all users' balances
        // Implementation depends on how we want to structure this data retrieval
        return {
            peasants: 0,
            citizens: 0,
            elites: 0,
            syndicate: 0
        };
    }
}

module.exports = PlayerClassService;