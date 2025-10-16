/**
 * VitalityEffects - Gameplay effects based on vitality status
 * Provides multipliers, blocks, and penalties for different vitality states
 */

const vitalityConfig = require('../../config/vitality.config');
const VitalityService = require('./VitalityService');

class VitalityEffects {
  constructor() {
    this.config = vitalityConfig;
  }

  /**
   * Get reward multiplier based on status
   * @param {string} status - Vitality status label
   * @returns {number} Reward multiplier (0-1)
   */
  rewardMultiplier(status) {
    if (status === 'Coma') return 0;
    
    const threshold = this.config.thresholds.find(t => t.label === status);
    return threshold?.effects?.rewardMult || 1.0;
  }

  /**
   * Get XP multiplier based on status
   * @param {string} status - Vitality status label
   * @returns {number} XP multiplier (0-1)
   */
  xpMultiplier(status) {
    if (status === 'Coma') return 0;
    
    const threshold = this.config.thresholds.find(t => t.label === status);
    return threshold?.effects?.xpMult || 1.0;
  }

  /**
   * Check if a feature is blocked by current status
   * @param {string} status - Vitality status label
   * @param {string} featureKey - Feature to check (e.g., 'work', 'jobs', 'ranked')
   * @returns {boolean} True if blocked
   */
  blockIf(status, featureKey) {
    if (status === 'Coma') return true;
    
    const threshold = this.config.thresholds.find(t => t.label === status);
    const blockedFeatures = threshold?.effects?.block || [];
    
    return blockedFeatures.includes(featureKey) || blockedFeatures.includes('all');
  }

  /**
   * Apply daily penalty if needed
   * @param {Object} vitals - User vitals
   * @param {number} userId - Internal user ID
   * @returns {Promise<Object>} Penalty result {applied, amount}
   */
  async applyDailyPenaltyIfNeeded(vitals, userId) {
    if (!this.config.dailyPenalty.enabled) {
      return { applied: false, amount: 0 };
    }

    const status = vitals.status;
    const threshold = this.config.thresholds.find(t => t.label === status);
    
    if (!threshold?.effects?.dailyPenalty) {
      return { applied: false, amount: 0 };
    }

    // Check if penalty already applied today
    const now = new Date();
    const lastPenalty = vitals.lastDailyPenaltyAt ? new Date(vitals.lastDailyPenaltyAt) : null;
    
    if (lastPenalty) {
      const hoursSincePenalty = (now - lastPenalty) / (1000 * 60 * 60);
      if (hoursSincePenalty < 24) {
        return { applied: false, amount: 0, reason: 'Already applied today' };
      }
    }

    // Get user's bank balance
    const { storage } = require('../../server/storage');
    const bankAccount = await storage.getBankingAccount(userId);
    const balance = parseFloat(bankAccount?.balance || 0);

    // Check grace on zero balance
    if (this.config.dailyPenalty.graceOnZeroBalance && balance === 0) {
      return { applied: false, amount: 0, reason: 'Grace on zero balance' };
    }

    const penaltyAmount = Math.min(this.config.dailyPenalty.amount, balance);
    
    if (penaltyAmount > 0) {
      // Deduct from bank
      const newBalance = balance - penaltyAmount;
      await storage.updateBankingAccount(userId, { balance: newBalance.toString() });
      
      // Update last penalty timestamp
      vitals.lastDailyPenaltyAt = now.toISOString();
      await VitalityService.save(userId, vitals);
      
      // Log transaction
      await storage.createTransaction({
        fromUserId: userId,
        toUserId: null,
        amount: penaltyAmount.toString(),
        type: 'penalty',
        status: 'completed',
        description: 'Daily vitality penalty (NearDeath status)',
        timestamp: now
      });

      return { applied: true, amount: penaltyAmount };
    }

    return { applied: false, amount: 0, reason: 'Insufficient balance' };
  }

  /**
   * Get status embed color
   * @param {string} status - Vitality status label
   * @returns {string} Hex color
   */
  getStatusColor(status) {
    if (status === 'Coma') return '#000000';
    
    const threshold = this.config.thresholds.find(t => t.label === status);
    return threshold?.color || '#808080';
  }

  /**
   * Get status emoji
   * @param {string} status - Vitality status label
   * @returns {string} Status emoji
   */
  getStatusEmoji(status) {
    const emojiMap = {
      'Optimal': '💚',
      'Weakened': '💛',
      'Fatigued': '🧡',
      'Critical': '❤️',
      'NearDeath': '💔',
      'Coma': '☠️'
    };
    return emojiMap[status] || '❓';
  }

  /**
   * Get blocked features list for status
   * @param {string} status - Vitality status label
   * @returns {Array<string>} List of blocked features
   */
  getBlockedFeatures(status) {
    if (status === 'Coma') return ['all'];
    
    const threshold = this.config.thresholds.find(t => t.label === status);
    return threshold?.effects?.block || [];
  }

  /**
   * Check if user can perform action
   * @param {number} userId - Internal user ID
   * @param {string} action - Action name (e.g., 'work', 'heist')
   * @returns {Promise<Object>} {allowed, reason, vitals}
   */
  async canPerformAction(userId, action) {
    const vitals = await VitalityService.get(userId);
    const vi = VitalityService.computeVI(vitals);
    
    if (vi === 0) {
      return {
        allowed: false,
        reason: '☠️ You are in a coma and cannot perform actions. Use `/hospital` to get revived!',
        vitals
      };
    }

    const isBlocked = this.blockIf(vitals.status, action);
    
    if (isBlocked) {
      return {
        allowed: false,
        reason: `⚠️ Your vitality is too low (${vitals.status}) to perform this action. Use \`/vitals\` to recover!`,
        vitals
      };
    }

    return { allowed: true, vitals };
  }

  /**
   * Apply vitality effects to rewards
   * @param {number} baseReward - Base reward amount
   * @param {string} status - Vitality status
   * @returns {number} Modified reward
   */
  applyRewardEffects(baseReward, status) {
    const multiplier = this.rewardMultiplier(status);
    return Math.floor(baseReward * multiplier);
  }

  /**
   * Apply vitality effects to XP
   * @param {number} baseXP - Base XP amount
   * @param {string} status - Vitality status
   * @returns {number} Modified XP
   */
  applyXPEffects(baseXP, status) {
    const multiplier = this.xpMultiplier(status);
    return Math.floor(baseXP * multiplier);
  }

  /**
   * Get status description for user
   * @param {string} status - Vitality status label
   * @returns {string} User-friendly description
   */
  getStatusDescription(status) {
    const descriptions = {
      'Optimal': '✨ You are at peak performance! All rewards and XP at 100%.',
      'Weakened': '😐 You\'re feeling a bit worn out. Rewards and XP reduced to 90%.',
      'Fatigued': '😰 You\'re exhausted. Rewards at 75%, XP at 85%. Take care of yourself!',
      'Critical': '🆘 You\'re in critical condition! Rewards at 60%, XP at 70%. Some actions blocked.',
      'NearDeath': '💀 You\'re near death! Rewards at 40%, XP at 60%. Most actions blocked. Daily penalties apply.',
      'Coma': '☠️ You are unconscious! All actions blocked. Visit the hospital immediately!'
    };
    return descriptions[status] || 'Unknown status.';
  }
}

module.exports = new VitalityEffects();
