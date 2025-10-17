/**
 * VitalityService - Core service for managing user vitality data
 * Handles reads/writes, decay calculations, VI computation, and status determination
 */

const { storage } = require('../../server/storage');
const vitalityConfig = require('../../config/vitality.config');

class VitalityService {
  constructor() {
    this.config = vitalityConfig;
  }

  /**
   * Get user vitals with safe defaults
   * @param {number} userId - Internal user ID
   * @returns {Promise<Object>} Vitals object
   */
  async get(userId) {
    try {
      const profile = await storage.getProfile(userId);
      
      if (!profile || !profile.vitals) {
        return { ...this.config.defaults };
      }

      // Parse stored JSON vitals
      const vitals = typeof profile.vitals === 'string' 
        ? JSON.parse(profile.vitals) 
        : profile.vitals;

      // Ensure all fields exist with defaults
      return {
        ...this.config.defaults,
        ...vitals
      };
    } catch (error) {
      console.error('Error getting vitals:', error);
      return { ...this.config.defaults };
    }
  }

  /**
   * Apply time-based decay to vitals
   * @param {number} userId - Internal user ID
   * @param {Object} options - Decay options
   * @param {string} options.activity - 'active' or 'idle'
   * @returns {Promise<Object>} Updated vitals
   */
  async decay(userId, { activity = 'idle' } = {}) {
    if (!this.config.enabled) return null;

    try {
      const vitals = await this.get(userId);
      const now = new Date();
      
      // If first time checking vitals, set lastDecayAt to 1 hour ago to trigger decay
      const lastDecay = vitals.lastDecayAt ? new Date(vitals.lastDecayAt) : new Date(now - 60 * 60 * 1000);
      
      // Calculate hours since last decay
      const hoursSinceDecay = (now - lastDecay) / (1000 * 60 * 60);
      
      if (hoursSinceDecay < 0.5) {
        // Less than 30 minutes, skip decay
        return vitals;
      }

      // Apply decay based on activity
      const decayRates = this.config.decay;
      const isActive = activity === 'active';

      // Always apply hunger and thirst decay
      const newVitals = {
        ...vitals,
        hunger: Math.max(0, vitals.hunger - (hoursSinceDecay * (isActive ? decayRates.hunger.active : decayRates.hunger.idle))),
        thirst: Math.max(0, vitals.thirst - (hoursSinceDecay * (isActive ? decayRates.thirst.active : decayRates.thirst.idle))),
        lastDecayAt: now.toISOString()
      };

      // Property-based regeneration: check if user owns home/apartment
      const property = await this.checkOwnsHome(userId);
      
      if (!isActive && property) {
        // Apply property-based regeneration bonuses when offline
        const regenConfig = this.config.propertyRegeneration[property.category];
        const propertyBonuses = regenConfig ? regenConfig[property.name] : null;
        
        if (propertyBonuses) {
          // Apply sleep regeneration
          if (propertyBonuses.sleep) {
            newVitals.sleep = Math.min(100, vitals.sleep + (hoursSinceDecay * propertyBonuses.sleep));
          } else {
            newVitals.sleep = Math.max(0, vitals.sleep - (hoursSinceDecay * decayRates.sleep.perHour));
          }
          
          // Apply mental regeneration (houses only) or decay
          if (propertyBonuses.mental) {
            newVitals.mental = Math.min(100, vitals.mental + (hoursSinceDecay * propertyBonuses.mental));
          } else {
            newVitals.mental = Math.max(0, vitals.mental - (hoursSinceDecay * decayRates.mental.any));
          }
          
          // Apply hygiene regeneration (houses only) or decay
          if (propertyBonuses.hygiene) {
            newVitals.hygiene = Math.min(100, vitals.hygiene + (hoursSinceDecay * propertyBonuses.hygiene));
          } else {
            newVitals.hygiene = Math.max(0, vitals.hygiene - (hoursSinceDecay * decayRates.hygiene.any));
          }
        } else {
          // No property bonuses found, apply normal decay
          newVitals.sleep = Math.max(0, vitals.sleep - (hoursSinceDecay * decayRates.sleep.perHour));
          newVitals.mental = Math.max(0, vitals.mental - (hoursSinceDecay * decayRates.mental.any));
          newVitals.hygiene = Math.max(0, vitals.hygiene - (hoursSinceDecay * decayRates.hygiene.any));
        }
      } else {
        // Active or no property: apply normal decay to all stats
        newVitals.sleep = Math.max(0, vitals.sleep - (hoursSinceDecay * decayRates.sleep.perHour));
        newVitals.mental = Math.max(0, vitals.mental - (hoursSinceDecay * decayRates.mental.any));
        newVitals.hygiene = Math.max(0, vitals.hygiene - (hoursSinceDecay * decayRates.hygiene.any));
      }

      // Compute new status
      const vi = this.computeVI(newVitals);
      const status = this.computeStatus(vi);
      newVitals.status = status.label;

      // Check for coma
      if (vi === 0 && vitals.status !== 'Coma') {
        newVitals.status = 'Coma';
        newVitals.comaAt = now.toISOString();
      }

      // Save if not dry-run
      if (!this.config.dryRun) {
        await this.save(userId, newVitals);
      } else {
        console.log(`[DRY-RUN] Would update vitals for user ${userId}:`, newVitals);
      }

      return newVitals;
    } catch (error) {
      console.error('Error applying decay:', error);
      throw error;
    }
  }

  /**
   * Apply delta changes to vitals
   * @param {number} userId - Internal user ID
   * @param {Object} deltaObj - Changes to apply (e.g., {hunger: 30, sleep: -10})
   * @returns {Promise<Object>} Updated vitals
   */
  async applyDelta(userId, deltaObj) {
    if (!this.config.enabled) return null;

    try {
      const vitals = await this.get(userId);
      const newVitals = { ...vitals };

      // Apply each delta and clamp to 0-100
      for (const [key, value] of Object.entries(deltaObj)) {
        if (['hunger', 'thirst', 'sleep', 'hygiene', 'mental'].includes(key)) {
          newVitals[key] = Math.max(0, Math.min(100, (newVitals[key] || 0) + value));
        }
      }

      // Update last activity timestamp
      newVitals.lastActivityAt = new Date().toISOString();

      // Recompute VI and status
      const vi = this.computeVI(newVitals);
      const status = this.computeStatus(vi);
      newVitals.status = status.label;

      // Reset coma if VI > 0
      if (vi > 0 && newVitals.comaAt) {
        newVitals.comaAt = null;
      }

      // Save if not dry-run
      if (!this.config.dryRun) {
        await this.save(userId, newVitals);
      }

      return newVitals;
    } catch (error) {
      console.error('Error applying delta:', error);
      throw error;
    }
  }

  /**
   * Compute Vital Integrity (VI) - average of all vitals
   * @param {Object} vitals - Vitals object
   * @returns {number} VI score (0-100)
   */
  computeVI(vitals) {
    const { hunger, thirst, sleep, hygiene, mental } = vitals;
    const vi = (hunger + thirst + sleep + hygiene + mental) / 5;
    return Math.round(vi);
  }

  /**
   * Compute status based on VI
   * @param {number} vi - Vital Integrity score
   * @returns {Object} Status object with label, color, and effects
   */
  computeStatus(vi) {
    if (vi === 0) {
      return {
        label: 'Coma',
        color: '#000000',
        effects: {
          rewardMult: 0,
          xpMult: 0,
          block: ['all']
        }
      };
    }

    // Find matching threshold
    for (const threshold of this.config.thresholds) {
      if (vi >= threshold.min) {
        return {
          label: threshold.label,
          color: threshold.color,
          effects: threshold.effects
        };
      }
    }

    // Fallback
    return this.config.thresholds[this.config.thresholds.length - 1];
  }

  /**
   * Ensure user is alive (not in coma)
   * @param {number} userId - Internal user ID
   * @returns {Promise<boolean>} True if alive, false if in coma
   */
  async ensureAlive(userId) {
    const vitals = await this.get(userId);
    const vi = this.computeVI(vitals);
    
    if (vi === 0 && vitals.status !== 'Coma') {
      // Set to coma
      vitals.status = 'Coma';
      vitals.comaAt = new Date().toISOString();
      await this.save(userId, vitals);
      return false;
    }

    return vitals.status !== 'Coma';
  }

  /**
   * Save vitals to database
   * @param {number} userId - Internal user ID
   * @param {Object} vitals - Vitals object to save
   */
  async save(userId, vitals) {
    try {
      const vitalsJSON = JSON.stringify(vitals);
      await storage.updateProfile(userId, { vitals: vitalsJSON });
    } catch (error) {
      console.error('Error saving vitals:', error);
      throw error;
    }
  }

  /**
   * Check if user owns a home or apartment and return property details
   * @param {number} userId - Internal user ID
   * @returns {Promise<Object|null>} Property details {category, name} or null
   */
  async checkOwnsHome(userId) {
    try {
      const { db } = require('../../server/db');
      const { marketplaceListings } = require('../../shared/schema');
      const { eq, and, desc, or } = require('drizzle-orm');
      
      // Query real estate properties owned by user (where they are the sellerId)
      // Filter for apartments and houses, order by price descending, limit to 1
      const [bestProperty] = await db
        .select()
        .from(marketplaceListings)
        .where(
          and(
            eq(marketplaceListings.sellerId, userId),
            eq(marketplaceListings.status, 'sold'),
            or(
              eq(marketplaceListings.category, 'apartments'),
              eq(marketplaceListings.category, 'houses')
            )
          )
        )
        .orderBy(desc(marketplaceListings.price))
        .limit(1);
      
      if (!bestProperty) return null;
      
      return {
        category: bestProperty.category,
        name: bestProperty.title,
        price: bestProperty.price
      };
    } catch (error) {
      console.error('Error checking home ownership:', error);
      return null;
    }
  }

  /**
   * Check if user needs activity update
   * @param {Object} vitals - Vitals object
   * @returns {string} 'active' or 'idle'
   */
  getActivityStatus(vitals) {
    if (!vitals.lastActivityAt) return 'idle';
    
    const now = new Date();
    const lastActivity = new Date(vitals.lastActivityAt);
    const minutesSinceActivity = (now - lastActivity) / (1000 * 60);
    
    return minutesSinceActivity < this.config.activityThresholdMinutes ? 'active' : 'idle';
  }

  /**
   * Get progress bar for a vital stat
   * @param {number} value - Vital value (0-100)
   * @param {number} max - Max value (default 100)
   * @param {string} type - Vital type for decay rate
   * @returns {string} Progress bar string
   */
  getProgressBar(value, max = 100, type = null) {
    const percentage = Math.max(0, Math.min(100, (value / max) * 100));
    const filled = Math.round(percentage / 10);
    const empty = 10 - filled;
    
    // Enhanced bar with custom characters
    const filledChar = '▰';
    const emptyChar = '▱';
    const bar = filledChar.repeat(filled) + emptyChar.repeat(empty);
    
    // Get decay info if type provided
    let decayInfo = '';
    if (type && this.config.decay[type]) {
      const decay = this.config.decay[type];
      let rate;
      if (decay.active) rate = decay.active;
      else if (decay.perHour) rate = decay.perHour;
      else if (decay.any) rate = decay.any;
      
      if (rate) {
        decayInfo = ` ↓${rate.toFixed(2)}/hr`;
      }
    }
    
    // Color based on percentage with enhanced visuals
    if (percentage >= 80) return `\`${bar}\` **${Math.round(value)}%**${decayInfo}`;
    if (percentage >= 60) return `\`${bar}\` **${Math.round(value)}%**${decayInfo}`;
    if (percentage >= 40) return `\`${bar}\` **${Math.round(value)}%**${decayInfo}`;
    if (percentage >= 20) return `\`${bar}\` **${Math.round(value)}%**${decayInfo}`;
    return `\`${bar}\` **${Math.round(value)}%**${decayInfo}`;
  }
}

module.exports = new VitalityService();
