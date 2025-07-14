const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

class MicroInteractionRewardSystem {
    constructor(client) {
        this.client = client;
        this.rewardTypes = {
            BUTTON_CLICK: 'button_click',
            COMMAND_COMPLETION: 'command_completion',
            MILESTONE_REACHED: 'milestone_reached',
            INTERACTION_STREAK: 'interaction_streak',
            QUICK_RESPONSE: 'quick_response',
            EXPLORATION: 'exploration',
            ENGAGEMENT: 'engagement'
        };
        
        this.rewardTiers = {
            MICRO: { min: 0.01, max: 0.05, color: '#95a5a6' },
            SMALL: { min: 0.06, max: 0.15, color: '#3498db' },
            MEDIUM: { min: 0.16, max: 0.30, color: '#e74c3c' },
            LARGE: { min: 0.31, max: 0.50, color: '#f39c12' },
            MEGA: { min: 0.51, max: 1.00, color: '#9b59b6' }
        };
        
        this.interactionTracking = new Map();
        this.streakTracking = new Map();
        this.explorationTracking = new Map();
        
        this.init();
    }
    
    init() {
        console.log('🎯 Micro-Interaction Reward System initialized');
        
        // Track user interactions for streak calculations
        this.client.on('interactionCreate', (interaction) => {
            if (interaction.isButton() || interaction.isChatInputCommand()) {
                this.trackInteraction(interaction);
            }
        });
        
        // Clean up old tracking data periodically
        setInterval(() => {
            this.cleanupOldData();
        }, 60000); // Every minute
    }
    
    trackInteraction(interaction) {
        const userId = interaction.user.id;
        const now = Date.now();
        
        if (!this.interactionTracking.has(userId)) {
            this.interactionTracking.set(userId, {
                lastInteraction: now,
                interactionCount: 0,
                streakCount: 0,
                exploredCommands: new Set(),
                quickResponses: 0
            });
        }
        
        const userData = this.interactionTracking.get(userId);
        const timeDiff = now - userData.lastInteraction;
        
        // Update interaction data
        userData.interactionCount++;
        userData.lastInteraction = now;
        
        // Track command exploration
        if (interaction.isChatInputCommand()) {
            userData.exploredCommands.add(interaction.commandName);
        }
        
        // Track quick responses (under 3 seconds)
        if (timeDiff < 3000 && timeDiff > 100) {
            userData.quickResponses++;
        }
        
        // Update streak
        if (timeDiff < 60000) { // Within 1 minute
            userData.streakCount++;
        } else {
            userData.streakCount = 1;
        }
    }
    
    async calculateReward(interaction, rewardType, baseAmount = 0.02) {
        const userId = interaction.user.id;
        const userData = this.interactionTracking.get(userId) || {
            streakCount: 1,
            exploredCommands: new Set(),
            quickResponses: 0,
            interactionCount: 0
        };
        
        let multiplier = 1.0;
        let bonusReasons = [];
        
        // Streak multiplier
        if (userData.streakCount > 1) {
            const streakMultiplier = Math.min(1 + (userData.streakCount * 0.1), 2.0);
            multiplier *= streakMultiplier;
            bonusReasons.push(`${userData.streakCount}x Streak Combo`);
        }
        
        // Exploration bonus
        if (userData.exploredCommands.size > 5) {
            multiplier *= 1.3;
            bonusReasons.push('Command Explorer');
        }
        
        // Quick response bonus
        if (userData.quickResponses > 3) {
            multiplier *= 1.2;
            bonusReasons.push('Quick Responder');
        }
        
        // Engagement bonus
        if (userData.interactionCount > 20) {
            multiplier *= 1.4;
            bonusReasons.push('High Engagement');
        }
        
        const finalAmount = baseAmount * multiplier;
        const tier = this.getRewardTier(finalAmount);
        
        return {
            amount: finalAmount,
            tier: tier,
            multiplier: multiplier,
            bonusReasons: bonusReasons,
            userData: userData
        };
    }
    
    getRewardTier(amount) {
        for (const [tierName, tierData] of Object.entries(this.rewardTiers)) {
            if (amount >= tierData.min && amount <= tierData.max) {
                return { name: tierName, ...tierData };
            }
        }
        return { name: 'MICRO', ...this.rewardTiers.MICRO };
    }
    
    async processReward(interaction, rewardType, customAmount = null) {
        try {
            const reward = await this.calculateReward(interaction, rewardType, customAmount);
            
            // Distribute actual tokens
            const tokenManager = this.client.tokenManager;
            if (tokenManager) {
                const distribution = await tokenManager.addTokens(
                    interaction.user.id,
                    tokenManager.usdToTokens(reward.amount),
                    'Micro-interaction reward',
                    'micro_interaction',
                    reward.amount
                );
                
                if (distribution.success) {
                    // Show reward notification
                    await this.showRewardNotification(interaction, reward, distribution);
                    
                    // Check for milestone rewards
                    await this.checkMilestoneRewards(interaction, reward.userData);
                    
                    return { success: true, reward: reward, distribution: distribution };
                }
            }
            
            return { success: false, error: 'Token distribution failed' };
            
        } catch (error) {
            console.error('Error processing micro-interaction reward:', error);
            return { success: false, error: error.message };
        }
    }
    
    async showRewardNotification(interaction, reward, distribution) {
        const tierEmojis = {
            MICRO: '✨',
            SMALL: '🌟',
            MEDIUM: '💫',
            LARGE: '🎯',
            MEGA: '🚀'
        };
        
        const embed = new EmbedBuilder()
            .setTitle(`${tierEmojis[reward.tier.name]} Micro-Interaction Reward!`)
            .setDescription(`You earned **${this.formatNumber(distribution.netAmount)} Vexium** tokens!`)
            .addFields(
                { name: '💰 Reward Amount', value: `$${reward.amount.toFixed(4)} USD`, inline: true },
                { name: '🎯 Tier', value: reward.tier.name, inline: true },
                { name: '📊 Multiplier', value: `${reward.multiplier.toFixed(2)}x`, inline: true }
            )
            .setColor(reward.tier.color)
            .setTimestamp();
        
        if (reward.bonusReasons.length > 0) {
            embed.addFields({
                name: '🎉 Bonus Reasons',
                value: reward.bonusReasons.join(', '),
                inline: false
            });
        }
        
        // Add animated effects for higher tiers
        if (reward.tier.name === 'MEGA') {
            embed.setDescription(`🚀 **MEGA REWARD!** 🚀\n\nYou earned **${this.formatNumber(distribution.netAmount)} Vexium** tokens!\n\n✨ Amazing interaction performance! ✨`);
        }
        
        try {
            await interaction.followUp({ embeds: [embed], ephemeral: true });
        } catch (error) {
            console.error('Error showing reward notification:', error);
        }
    }
    
    async checkMilestoneRewards(interaction, userData) {
        const milestones = [
            { threshold: 10, reward: 0.10, message: 'First 10 interactions!' },
            { threshold: 50, reward: 0.25, message: '50 interactions milestone!' },
            { threshold: 100, reward: 0.50, message: '100 interactions achieved!' },
            { threshold: 500, reward: 1.00, message: '500 interactions mastery!' },
            { threshold: 1000, reward: 2.00, message: '1000 interactions legend!' }
        ];
        
        for (const milestone of milestones) {
            if (userData.interactionCount === milestone.threshold) {
                await this.processMilestoneReward(interaction, milestone);
                break;
            }
        }
    }
    
    async processMilestoneReward(interaction, milestone) {
        const tokenManager = this.client.tokenManager;
        if (tokenManager) {
            const distribution = await tokenManager.addTokens(
                interaction.user.id,
                tokenManager.usdToTokens(milestone.reward),
                'Milestone reward',
                'milestone_reward',
                milestone.reward
            );
            
            if (distribution.success) {
                const embed = new EmbedBuilder()
                    .setTitle('🎯 Milestone Reward!')
                    .setDescription(`🎉 **${milestone.message}**\n\nYou earned **${this.formatNumber(distribution.netAmount)} Vexium** tokens!`)
                    .addFields(
                        { name: '💰 Bonus Amount', value: `$${milestone.reward.toFixed(2)} USD`, inline: true },
                        { name: '🏆 Achievement', value: milestone.message, inline: true }
                    )
                    .setColor('#f39c12')
                    .setTimestamp();
                
                try {
                    await interaction.followUp({ embeds: [embed], ephemeral: true });
                } catch (error) {
                    console.error('Error showing milestone reward:', error);
                }
            }
        }
    }
    
    async createRewardButton(customId, label, style = ButtonStyle.Secondary) {
        return new ButtonBuilder()
            .setCustomId(`reward_${customId}`)
            .setLabel(label)
            .setStyle(style)
            .setEmoji('💰');
    }
    
    async createInteractiveRewardRow(buttons) {
        const actionRow = new ActionRowBuilder();
        for (const button of buttons) {
            actionRow.addComponents(button);
        }
        return actionRow;
    }
    
    getRewardStats(userId) {
        const userData = this.interactionTracking.get(userId);
        if (!userData) return null;
        
        return {
            totalInteractions: userData.interactionCount,
            currentStreak: userData.streakCount,
            commandsExplored: userData.exploredCommands.size,
            quickResponses: userData.quickResponses,
            lastInteraction: userData.lastInteraction
        };
    }
    
    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toLocaleString();
    }
    
    cleanupOldData() {
        const now = Date.now();
        const maxAge = 24 * 60 * 60 * 1000; // 24 hours
        
        for (const [userId, userData] of this.interactionTracking.entries()) {
            if (now - userData.lastInteraction > maxAge) {
                this.interactionTracking.delete(userId);
            }
        }
    }
}

module.exports = MicroInteractionRewardSystem;