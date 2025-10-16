/**
 * VitalityValidators - Centralized validation for vitality system
 * All input checks, cooldowns, and business rule validations
 */

const vitalityConfig = require('../../config/vitality.config');
const VitalityService = require('./VitalityService');

class VitalityValidators {
  constructor() {
    this.config = vitalityConfig;
  }

  /**
   * Validate consumable item key
   * @param {string} itemKey - Item key to validate
   * @returns {Object} {valid, item, error}
   */
  validateItem(itemKey) {
    const item = this.config.items[itemKey];
    
    if (!item) {
      return {
        valid: false,
        error: `Invalid item: ${itemKey}. Use \`/vitals\` to see available items.`
      };
    }

    return { valid: true, item };
  }

  /**
   * Validate hospital NPC revival cooldown
   * @param {Object} vitals - User vitals
   * @returns {Object} {valid, remainingHours, error}
   */
  validateNPCRevivalCooldown(vitals) {
    if (!vitals.lastHospitalAt) {
      return { valid: true };
    }

    const now = new Date();
    const lastHospital = new Date(vitals.lastHospitalAt);
    const hoursSince = (now - lastHospital) / (1000 * 60 * 60);
    const cooldownHours = this.config.hospital.npc.cooldownHrs;

    if (hoursSince < cooldownHours) {
      const remainingHours = Math.ceil(cooldownHours - hoursSince);
      return {
        valid: false,
        remainingHours,
        error: `⏰ NPC revival is on cooldown. You can use it again in ${remainingHours} hour(s).`
      };
    }

    return { valid: true };
  }

  /**
   * Validate player revival price
   * @param {number} price - Requested price
   * @returns {Object} {valid, error}
   */
  validatePlayerRevivalPrice(price) {
    const min = this.config.hospital.playerRevive.min;
    const max = this.config.hospital.playerRevive.max;

    if (price < min || price > max) {
      return {
        valid: false,
        error: `💰 Revival price must be between ${min} and ${max} VXM.`
      };
    }

    return { valid: true };
  }

  /**
   * Validate user has sufficient funds
   * @param {number} userBalance - User's balance
   * @param {number} cost - Required cost
   * @returns {Object} {valid, error}
   */
  validateFunds(userBalance, cost) {
    if (userBalance < cost) {
      return {
        valid: false,
        error: `💸 Insufficient funds. You need ${cost.toLocaleString()} VXM but only have ${userBalance.toLocaleString()} VXM.`
      };
    }

    return { valid: true };
  }

  /**
   * Validate insurance status
   * @param {Object} vitals - User vitals
   * @returns {Object} {valid, insured}
   */
  validateInsurance(vitals) {
    return {
      valid: true,
      insured: vitals.insured || false
    };
  }

  /**
   * Validate amount is positive
   * @param {number} amount - Amount to validate
   * @param {string} context - Context for error message
   * @returns {Object} {valid, error}
   */
  validatePositiveAmount(amount, context = 'Amount') {
    if (amount <= 0) {
      return {
        valid: false,
        error: `${context} must be greater than 0.`
      };
    }

    return { valid: true };
  }

  /**
   * Validate user is in coma
   * @param {Object} vitals - User vitals
   * @returns {Object} {valid, error}
   */
  validateInComa(vitals) {
    const vi = VitalityService.computeVI(vitals);
    
    if (vi > 0) {
      return {
        valid: false,
        error: '✅ You are not in a coma! Your vitals are sufficient.'
      };
    }

    return { valid: true };
  }

  /**
   * Validate user is NOT in coma
   * @param {Object} vitals - User vitals
   * @returns {Object} {valid, error}
   */
  validateNotInComa(vitals) {
    const vi = VitalityService.computeVI(vitals);
    
    if (vi === 0) {
      return {
        valid: false,
        error: '☠️ You are in a coma! Visit `/hospital` to get revived first.'
      };
    }

    return { valid: true };
  }

  /**
   * Validate coma auto-reset eligibility
   * @param {Object} vitals - User vitals
   * @returns {Object} {valid, eligible, hoursRemaining}
   */
  validateComaAutoReset(vitals) {
    if (!vitals.comaAt) {
      return { valid: false, eligible: false };
    }

    const now = new Date();
    const comaStart = new Date(vitals.comaAt);
    const hoursSinceComa = (now - comaStart) / (1000 * 60 * 60);
    const resetHours = this.config.coma.resetAfterHours;

    if (hoursSinceComa >= resetHours) {
      return { valid: true, eligible: true, hoursRemaining: 0 };
    }

    const hoursRemaining = Math.ceil(resetHours - hoursSinceComa);
    return {
      valid: true,
      eligible: false,
      hoursRemaining,
      message: `⏰ Auto-recovery in ${hoursRemaining} hour(s).`
    };
  }

  /**
   * Validate vital value is within range
   * @param {number} value - Vital value
   * @param {string} vitalName - Name of vital
   * @returns {Object} {valid, error}
   */
  validateVitalRange(value, vitalName = 'Vital') {
    if (value < 0 || value > 100) {
      return {
        valid: false,
        error: `${vitalName} must be between 0 and 100.`
      };
    }

    return { valid: true };
  }

  /**
   * Validate system is enabled
   * @returns {Object} {valid, error}
   */
  validateSystemEnabled() {
    if (!this.config.enabled) {
      return {
        valid: false,
        error: '🔒 The vitality system is currently disabled.'
      };
    }

    return { valid: true };
  }

  /**
   * Comprehensive validation for item purchase
   * @param {string} itemKey - Item to purchase
   * @param {number} userBalance - User's VXM balance
   * @param {number} costVXM - Item cost in VXM
   * @param {Object} vitals - User vitals
   * @returns {Object} {valid, errors[]}
   */
  validateItemPurchase(itemKey, userBalance, costVXM, vitals) {
    const errors = [];

    const systemCheck = this.validateSystemEnabled();
    if (!systemCheck.valid) errors.push(systemCheck.error);

    const itemCheck = this.validateItem(itemKey);
    if (!itemCheck.valid) errors.push(itemCheck.error);

    const fundsCheck = this.validateFunds(userBalance, costVXM);
    if (!fundsCheck.valid) errors.push(fundsCheck.error);

    const comaCheck = this.validateNotInComa(vitals);
    if (!comaCheck.valid) errors.push(comaCheck.error);

    return {
      valid: errors.length === 0,
      errors,
      item: itemCheck.item
    };
  }

  /**
   * Comprehensive validation for hospital revival
   * @param {Object} vitals - User vitals
   * @param {number} userBalance - User's VXM balance
   * @param {number} cost - Revival cost
   * @param {string} revivalType - 'npc' or 'player'
   * @returns {Object} {valid, errors[]}
   */
  validateHospitalRevival(vitals, userBalance, cost, revivalType = 'npc') {
    const errors = [];

    const systemCheck = this.validateSystemEnabled();
    if (!systemCheck.valid) errors.push(systemCheck.error);

    const comaCheck = this.validateInComa(vitals);
    if (!comaCheck.valid) errors.push(comaCheck.error);

    const fundsCheck = this.validateFunds(userBalance, cost);
    if (!fundsCheck.valid) errors.push(fundsCheck.error);

    if (revivalType === 'npc') {
      const cooldownCheck = this.validateNPCRevivalCooldown(vitals);
      if (!cooldownCheck.valid) errors.push(cooldownCheck.error);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = new VitalityValidators();
