const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { storage } = require('../server/storage');

class ProgressionService {
    constructor(client) {
        this.client = client;
        this.initialize();
    }

    async initialize() {
        // Feature unlock requirements (level required)
        this.featureUnlocks = {
            1: ['basic_economy', 'daily_rewards', 'work_commands'],
            5: ['profile_customization', 'banking_system'],
            10: ['marketplace_access', 'risk_activities'],
            15: ['nft_system', 'investment_portfolio'],
            20: ['advanced_trading', 'staking_rewards'],
            25: ['loan_system', 'credit_scoring'],
            30: ['premium_features', 'advanced_analytics'],
            35: ['vip_commands', 'exclusive_badges'],
            40: ['admin_privileges', 'server_management'],
            50: ['legendary_status', 'all_features']
        };

        // XP requirements for each level
        this.xpRequirements = {};
        for (let level = 1; level <= 100; level++) {
            this.xpRequirements[level] = Math.floor(100 * Math.pow(1.2, level - 1));
        }

        // XP rewards for different actions
        this.xpRewards = {
            daily_claim: 25,
            work_activity: 15,
            marketplace_purchase: 30,
            nft_mint: 50,
            banking_deposit: 20,
            loan_repayment: 40,
            investment_made: 35,
            risk_activity: 45,
            profile_update: 10,
            command_usage: 2,
            message_sent: 1,
            voice_time: 3, // per minute
            badge_earned: 100,
            achievement_unlocked: 150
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

            const xpGained = amount || this.xpRewards[action] || 0;
            if (xpGained <= 0) return progression;

            const newXp = progression.xp + xpGained;
            const newTotalXp = progression.totalXp + xpGained;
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
                xpGained,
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

        for (let i = 1; i <= 100; i++) {
            requiredXp += this.xpRequirements[i];
            if (totalXp >= requiredXp) {
                level = i;
            } else {
                break;
            }
        }

        return level;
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

            const embed = new EmbedBuilder()
                .setTitle(`📊 ${user.username}'s Progression`)
                .setDescription(`Level ${stats.level} • ${stats.prestigeLevel > 0 ? `Prestige ${stats.prestigeLevel}` : 'No Prestige'}`)
                .addFields(
                    { name: '⭐ Level', value: `${stats.level}`, inline: true },
                    { name: '🎯 XP', value: `${stats.xp}/${stats.nextLevelXp || 'MAX'}`, inline: true },
                    { name: '📈 Progress', value: `${progressBar} ${stats.progressPercent}%`, inline: false },
                    { name: '🏆 Total XP', value: `${stats.totalXp.toLocaleString()}`, inline: true },
                    { name: '🔥 Streak Days', value: `${stats.streakDays}`, inline: true },
                    { name: '🔓 Features Unlocked', value: `${stats.unlockedFeatures.length}`, inline: true }
                )
                .setColor('#4a90e2')
                .setTimestamp();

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

            for (let level = currentLevel + 1; level <= Math.min(currentLevel + 10, 100); level++) {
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