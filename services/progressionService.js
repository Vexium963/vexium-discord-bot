const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');

class ProgressionService {
    constructor(client) {
        this.client = client;
        this.initialize();
    }

    async initialize() {
        // Enhanced feature unlock requirements with more granular progression
        this.featureUnlocks = {
            1: ['basic_economy', 'daily_rewards', 'work_commands', 'profile_creation'],
            3: ['banking_deposit', 'basic_stats', 'help_system'],
            5: ['profile_customization', 'banking_system', 'withdrawal_access'],
            8: ['marketplace_browse', 'leaderboard_view', 'activity_tracking'],
            10: ['marketplace_access', 'risk_activities', 'social_features'],
            12: ['nft_browsing', 'investment_basics', 'streak_tracking'],
            15: ['nft_system', 'investment_portfolio', 'advanced_banking'],
            18: ['nft_marketplace', 'trading_features', 'loan_application'],
            20: ['advanced_trading', 'staking_rewards', 'credit_building'],
            25: ['loan_system', 'credit_scoring', 'premium_trading'],
            30: ['premium_features', 'advanced_analytics', 'vip_status'],
            35: ['vip_commands', 'exclusive_badges', 'market_analysis'],
            40: ['admin_privileges', 'server_management', 'advanced_tools'],
            45: ['legendary_features', 'custom_commands', 'bot_customization'],
            50: ['legendary_status', 'all_features', 'prestige_system'],
            60: ['prestige_rewards', 'exclusive_titles', 'advanced_prestige'],
            70: ['master_trader', 'economy_influence', 'market_maker'],
            80: ['guild_benefits', 'special_privileges', 'advanced_analytics'],
            90: ['ultimate_features', 'server_influence', 'custom_economy'],
            100: ['prestige_unlock', 'legendary_rewards', 'ultimate_status'],
            // Prestige levels (101+)
            110: ['prestige_tier_1', 'enhanced_rewards', 'exclusive_access'],
            125: ['prestige_tier_2', 'advanced_prestige', 'special_recognition'],
            150: ['prestige_tier_3', 'ultimate_prestige', 'hall_of_fame'],
            175: ['prestige_tier_4', 'legendary_prestige', 'immortal_status'],
            200: ['prestige_tier_5', 'ultimate_legend', 'god_tier']
        };

        // Enhanced XP requirements with exponential scaling
        this.xpRequirements = {};
        for (let level = 1; level <= 200; level++) {
            if (level <= 20) {
                this.xpRequirements[level] = Math.floor(100 * Math.pow(1.15, level - 1));
            } else if (level <= 50) {
                this.xpRequirements[level] = Math.floor(500 * Math.pow(1.25, level - 20));
            } else if (level <= 100) {
                this.xpRequirements[level] = Math.floor(2000 * Math.pow(1.35, level - 50));
            } else {
                // Prestige levels (101-200)
                this.xpRequirements[level] = Math.floor(10000 * Math.pow(1.5, level - 100));
            }
        }

        // Enhanced XP rewards with multipliers and bonuses
        this.xpRewards = {
            daily_claim: 50,
            work_activity: 25,
            marketplace_purchase: 75,
            nft_mint: 150,
            banking_deposit: 40,
            loan_repayment: 100,
            investment_made: 80,
            risk_activity: 120,
            profile_update: 20,
            command_usage: 5,
            message_sent: 3,
            voice_time: 8, // per minute
            badge_earned: 300,
            achievement_unlocked: 500,
            // New reward types
            streak_bonus: 200, // Daily streak bonuses
            level_milestone: 1000, // Every 10 levels
            prestige_unlock: 5000, // Prestige levels
            perfect_week: 2000, // 7 days of activity
            social_interaction: 10, // Reactions, mentions
            trading_volume: 15, // Per 1000 tokens traded
            leaderboard_rank: 1500, // Top 10 weekly
            event_participation: 300,
            tutorial_completion: 500,
            referral_bonus: 800
        };
        
        // XP multipliers based on level ranges
        this.xpMultipliers = {
            newbie: { range: [1, 10], multiplier: 1.0 },
            beginner: { range: [11, 25], multiplier: 1.25 },
            intermediate: { range: [26, 50], multiplier: 1.5 },
            advanced: { range: [51, 75], multiplier: 1.75 },
            expert: { range: [76, 100], multiplier: 2.0 },
            master: { range: [101, 150], multiplier: 2.5 },
            legendary: { range: [151, 200], multiplier: 3.0 }
        };

        console.log('✅ Progression Service initialized successfully');
    }

    async getUserProgression(userId) {
        try {
            const user = await storage.getUserByDiscordId(userId);
            if (!user) return null;

            // Get or create progression data
            let progression = await storage.getUserProgression(userId);
            if (!progression) {
                progression = await this.createUserProgression(userId);
            }

            return progression;
        } catch (error) {
            console.error('Error getting user progression:', error);
            return null;
        }
    }

    async createUserProgression(userId) {
        try {
            const progressionData = {
                userId: userId,
                level: 1,
                xp: 0,
                totalXp: 0,
                unlockedFeatures: ['basic_economy', 'daily_rewards', 'work_commands'],
                achievements: [],
                prestigeLevel: 0,
                lastLevelUp: new Date(),
                streakDays: 0,
                lastActivity: new Date()
            };

            return await storage.createUserProgression(userId, progressionData);
        } catch (error) {
            console.error('Error creating user progression:', error);
            return null;
        }
    }

    async awardXP(userId, action, amount = null) {
        try {
            const progression = await this.getUserProgression(userId);
            if (!progression) return null;

            let baseXP = amount || this.xpRewards[action] || 0;
            if (baseXP <= 0) return progression;

            // Apply level-based multipliers
            const levelMultiplier = this.getLevelMultiplier(progression.level);
            
            // Apply streak bonuses
            const streakBonus = this.getStreakBonus(progression.streakDays);
            
            // Apply time-based bonuses (weekend bonus, etc.)
            const timeBonus = this.getTimeBonus();
            
            // Apply jewelry bonuses (XP boost from equipped jewelry)
            // userId is Discord ID, need to get database user ID
            const user = await storage.getUserByDiscordId(userId);
            const JewelryBonusService = require('../utils/jewelryBonuses');
            const jewelryBonuses = user ? await JewelryBonusService.getJewelryBonuses(user.id) : { xp: 0, work: 0 };
            const jewelryMultiplier = 1 + (jewelryBonuses.xp / 100); // Convert percentage to multiplier
            
            // Calculate final XP with all bonuses
            const finalXP = Math.floor(baseXP * levelMultiplier * streakBonus * timeBonus * jewelryMultiplier);
            
            const newXp = progression.xp + finalXP;
            const newTotalXp = progression.totalXp + finalXP;
            const currentLevel = progression.level;

            // Check for level up
            const newLevel = this.calculateLevel(newTotalXp);
            const leveledUp = newLevel > currentLevel;

            // Update progression
            const updatedProgression = await storage.updateUserProgression(userId, {
                xp: newLevel > currentLevel ? newXp - this.xpRequirements[newLevel] : newXp,
                totalXp: newTotalXp,
                level: newLevel,
                lastLevelUp: leveledUp ? new Date() : progression.lastLevelUp,
                lastActivity: new Date()
            });

            // Handle level up
            if (leveledUp) {
                await this.handleLevelUp(userId, currentLevel, newLevel);
            }

            return {
                ...updatedProgression,
                xpGained: finalXP,
                baseXP,
                levelMultiplier,
                streakBonus,
                timeBonus,
                leveledUp,
                previousLevel: currentLevel
            };
        } catch (error) {
            console.error('Error awarding XP:', error);
            return null;
        }
    }

    calculateLevel(totalXp) {
        let level = 1;
        let requiredXp = 0;

        for (let i = 1; i <= 200; i++) {
            requiredXp += this.xpRequirements[i];
            if (totalXp >= requiredXp) {
                level = i;
            } else {
                break;
            }
        }

        return level;
    }

    // Get level-based XP multiplier
    getLevelMultiplier(level) {
        for (const [tier, data] of Object.entries(this.xpMultipliers)) {
            if (level >= data.range[0] && level <= data.range[1]) {
                return data.multiplier;
            }
        }
        return 1.0; // Default multiplier
    }

    // Get streak-based XP bonus
    getStreakBonus(streakDays) {
        if (streakDays >= 100) return 3.0;
        if (streakDays >= 50) return 2.5;
        if (streakDays >= 30) return 2.0;
        if (streakDays >= 14) return 1.5;
        if (streakDays >= 7) return 1.25;
        if (streakDays >= 3) return 1.1;
        return 1.0;
    }

    // Get time-based bonuses (weekend, events, etc.)
    getTimeBonus() {
        const now = new Date();
        const dayOfWeek = now.getDay();
        
        // Weekend bonus (Saturday = 6, Sunday = 0)
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            return 1.5; // 50% bonus on weekends
        }
        
        // Double XP events could be implemented here
        return 1.0;
    }

    // Get user's rank tier based on level
    getRankTier(level) {
        if (level >= 200) return { name: 'God Tier', color: '#FF6B6B', emoji: '👑' };
        if (level >= 175) return { name: 'Immortal', color: '#FF8E53', emoji: '🔥' };
        if (level >= 150) return { name: 'Hall of Fame', color: '#FFD93D', emoji: '🏆' };
        if (level >= 125) return { name: 'Legendary', color: '#6BCF7F', emoji: '⭐' };
        if (level >= 100) return { name: 'Prestige', color: '#4D96FF', emoji: '💎' };
        if (level >= 75) return { name: 'Expert', color: '#9B59B6', emoji: '🎯' };
        if (level >= 50) return { name: 'Advanced', color: '#3498DB', emoji: '🚀' };
        if (level >= 25) return { name: 'Intermediate', color: '#E67E22', emoji: '⚡' };
        if (level >= 10) return { name: 'Beginner', color: '#2ECC71', emoji: '🌟' };
        return { name: 'Newbie', color: '#95A5A6', emoji: '🌱' };
    }

    async handleLevelUp(userId, oldLevel, newLevel) {
        try {
            const progression = await this.getUserProgression(userId);
            if (!progression) return;

            // Check for new feature unlocks
            const newFeatures = [];
            for (let level = oldLevel + 1; level <= newLevel; level++) {
                if (this.featureUnlocks[level]) {
                    newFeatures.push(...this.featureUnlocks[level]);
                }
            }

            // Update unlocked features
            if (newFeatures.length > 0) {
                const updatedFeatures = [...new Set([...progression.unlockedFeatures, ...newFeatures])];
                await storage.updateUserProgression(userId, {
                    unlockedFeatures: updatedFeatures
                });
            }

            // Award level up badge
            await this.client.onboardingService.awardBadge(userId, 'level_up', {
                level: newLevel,
                features: newFeatures
            });

            // Send level up notification
            await this.sendLevelUpNotification(userId, oldLevel, newLevel, newFeatures);

            console.log(`🎉 User ${userId} leveled up from ${oldLevel} to ${newLevel}`);
        } catch (error) {
            console.error('Error handling level up:', error);
        }
    }

    async sendLevelUpNotification(userId, oldLevel, newLevel, newFeatures) {
        try {
            const user = await this.client.users.fetch(userId);
            if (!user) return;

            const embed = new EmbedBuilder()
                .setTitle('🎉 Level Up!')
                .setDescription(`Congratulations! You've reached **Level ${newLevel}**!`)
                .addFields(
                    { name: '📈 Previous Level', value: `${oldLevel}`, inline: true },
                    { name: '🆙 New Level', value: `${newLevel}`, inline: true },
                    { name: '⭐ XP to Next Level', value: `${this.xpRequirements[newLevel + 1] || 'MAX'}`, inline: true }
                )
                .setColor('#00ff88')
                .setTimestamp();

            if (newFeatures.length > 0) {
                embed.addFields({
                    name: '🔓 New Features Unlocked',
                    value: newFeatures.map(f => `• ${this.formatFeatureName(f)}`).join('\n'),
                    inline: false
                });
            }

            const actionRow = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('progression_view')
                        .setLabel('View Progression')
                        .setStyle(ButtonStyle.Primary)
                        .setEmoji('📊'),
                    new ButtonBuilder()
                        .setCustomId('progression_features')
                        .setLabel('View Features')
                        .setStyle(ButtonStyle.Secondary)
                        .setEmoji('🔓')
                );

            await user.send({ embeds: [embed], components: [actionRow] });
        } catch (error) {
            console.error('Error sending level up notification:', error);
        }
    }

    formatFeatureName(featureName) {
        return featureName
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
    }

    async checkFeatureAccess(userId, featureName) {
        try {
            const progression = await this.getUserProgression(userId);
            if (!progression) return false;

            return progression.unlockedFeatures.includes(featureName);
        } catch (error) {
            console.error('Error checking feature access:', error);
            return false;
        }
    }

    async getProgressionStats(userId) {
        try {
            const progression = await this.getUserProgression(userId);
            if (!progression) return null;

            const currentLevelXp = this.xpRequirements[progression.level];
            const nextLevelXp = this.xpRequirements[progression.level + 1] || 0;
            const progressPercent = nextLevelXp > 0 ? (progression.xp / nextLevelXp) * 100 : 100;

            return {
                level: progression.level,
                xp: progression.xp,
                totalXp: progression.totalXp,
                nextLevelXp,
                progressPercent: Math.round(progressPercent),
                unlockedFeatures: progression.unlockedFeatures,
                achievements: progression.achievements,
                prestigeLevel: progression.prestigeLevel,
                streakDays: progression.streakDays
            };
        } catch (error) {
            console.error('Error getting progression stats:', error);
            return null;
        }
    }

    async createProgressionEmbed(userId) {
        try {
            const stats = await this.getProgressionStats(userId);
            if (!stats) return null;

            const progressBar = this.createProgressBar(stats.progressPercent);
            const user = await this.client.users.fetch(userId);
            const progression = await this.getUserProgression(userId);
            
            // Get rank tier information
            const rankTier = this.getRankTier(stats.level);
            
            // Calculate XP multipliers
            const levelMultiplier = this.getLevelMultiplier(stats.level);
            const streakBonus = this.getStreakBonus(stats.streakDays);
            const timeBonus = this.getTimeBonus();
            
            // Get upcoming unlocks
            const upcomingUnlocks = await this.getUpcomingUnlocks(userId);
            const nextUnlock = upcomingUnlocks[0];
            
            // Get milestone rewards
            const nextMilestone = this.getNextMilestone(stats.level);

            const embed = new EmbedBuilder()
                .setTitle(`${rankTier.emoji} ${user.username}'s Progression - ${rankTier.name}`)
                .setThumbnail(user.displayAvatarURL())
                .setColor(rankTier.color)
                .addFields(
                    { 
                        name: '📈 Level & XP', 
                        value: `**Level:** ${stats.level}\n**XP:** ${stats.xp.toLocaleString()} / ${stats.nextLevelXp.toLocaleString()}\n**Total XP:** ${stats.totalXp.toLocaleString()}`, 
                        inline: true 
                    },
                    { 
                        name: '🔥 Bonuses & Multipliers', 
                        value: `**Level Multiplier:** ${levelMultiplier}x\n**Streak Bonus:** ${streakBonus}x\n**Time Bonus:** ${timeBonus}x\n**Total Multiplier:** ${(levelMultiplier * streakBonus * timeBonus).toFixed(1)}x`, 
                        inline: true 
                    },
                    { 
                        name: '🏆 Stats', 
                        value: `**Streak:** ${stats.streakDays} days\n**Prestige:** ${stats.prestigeLevel}\n**Achievements:** ${stats.achievements.length}\n**Features:** ${stats.unlockedFeatures.length}/50`, 
                        inline: true 
                    },
                    { 
                        name: '📊 Progress to Next Level', 
                        value: progressBar, 
                        inline: false 
                    }
                )
                .setTimestamp();

            // Add next unlock if available
            if (nextUnlock) {
                embed.addFields({
                    name: '🔓 Next Unlock',
                    value: `**Level ${nextUnlock.level}:** ${nextUnlock.features.map(f => this.formatFeatureName(f)).join(', ')}\n*${nextUnlock.xpNeeded.toLocaleString()} XP needed*`,
                    inline: false
                });
            }

            // Add milestone reward if available
            if (nextMilestone) {
                embed.addFields({
                    name: '🎯 Next Milestone',
                    value: `**Level ${nextMilestone.level}:** ${nextMilestone.reward}\n*${nextMilestone.xpNeeded.toLocaleString()} XP needed*`,
                    inline: false
                });
            }

            return embed;
        } catch (error) {
            console.error('Error creating progression embed:', error);
            return null;
        }
    }

    createProgressBar(percent) {
        const filled = Math.round(percent / 10);
        const empty = 10 - filled;
        return '█'.repeat(filled) + '░'.repeat(empty);
    }

    async getUpcomingUnlocks(userId) {
        try {
            const progression = await this.getUserProgression(userId);
            if (!progression) return [];

            const upcomingUnlocks = [];
            const currentLevel = progression.level;

            for (let level = currentLevel + 1; level <= Math.min(currentLevel + 10, 200); level++) {
                if (this.featureUnlocks[level]) {
                    upcomingUnlocks.push({
                        level,
                        features: this.featureUnlocks[level],
                        xpNeeded: this.calculateXpToLevel(progression.totalXp, level)
                    });
                }
            }

            return upcomingUnlocks;
        } catch (error) {
            console.error('Error getting upcoming unlocks:', error);
            return [];
        }
    }

    calculateXpToLevel(currentTotalXp, targetLevel) {
        let requiredXp = 0;
        for (let i = 1; i <= targetLevel; i++) {
            requiredXp += this.xpRequirements[i];
        }
        return Math.max(0, requiredXp - currentTotalXp);
    }

    // Get next milestone reward
    getNextMilestone(currentLevel) {
        const milestones = [
            { level: 10, reward: '🎉 Beginner Badge + 1000 XP Bonus' },
            { level: 25, reward: '⚡ Intermediate Badge + 2500 XP Bonus' },
            { level: 50, reward: '🚀 Advanced Badge + 5000 XP Bonus' },
            { level: 75, reward: '🎯 Expert Badge + 7500 XP Bonus' },
            { level: 100, reward: '💎 Prestige Unlock + 10000 XP Bonus' },
            { level: 125, reward: '⭐ Legendary Badge + 15000 XP Bonus' },
            { level: 150, reward: '🏆 Hall of Fame + 20000 XP Bonus' },
            { level: 175, reward: '🔥 Immortal Status + 25000 XP Bonus' },
            { level: 200, reward: '👑 God Tier + 50000 XP Bonus' }
        ];

        for (const milestone of milestones) {
            if (currentLevel < milestone.level) {
                return {
                    ...milestone,
                    xpNeeded: this.calculateXpToLevel(currentLevel, milestone.level)
                };
            }
        }

        return null;
    }

    async incrementStreak(userId) {
        try {
            const progression = await this.getUserProgression(userId);
            if (!progression) return;

            const today = new Date();
            const lastActivity = new Date(progression.lastActivity);
            const daysDiff = Math.floor((today - lastActivity) / (1000 * 60 * 60 * 24));

            let newStreak = progression.streakDays;
            if (daysDiff === 1) {
                newStreak++;
            } else if (daysDiff > 1) {
                newStreak = 1;
            }

            await storage.updateUserProgression(userId, {
                streakDays: newStreak,
                lastActivity: today
            });

            return newStreak;
        } catch (error) {
            console.error('Error incrementing streak:', error);
            return 0;
        }
    }
}

module.exports = ProgressionService;