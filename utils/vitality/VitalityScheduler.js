/**
 * VitalityScheduler - Background task for vitality decay
 * Runs periodically to apply time-based decay to all users
 */

const { storage } = require('../../server/storage');
const VitalityService = require('./VitalityService');
const VitalityEffects = require('./VitalityEffects');
const vitalityConfig = require('../../config/vitality.config');

class VitalityScheduler {
  constructor() {
    this.config = vitalityConfig;
    this.intervalId = null;
    this.isRunning = false;
    this.userLocks = new Map(); // Track user processing locks
    this.lastRunTime = null;
    this.stats = {
      totalRuns: 0,
      usersProcessed: 0,
      errors: 0,
      lastError: null
    };
  }

  /**
   * Start the decay scheduler
   */
  start() {
    if (this.isRunning) {
      console.log('⏰ VitalityScheduler already running');
      return;
    }

    if (!this.config.enabled) {
      console.log('🔒 VitalityScheduler disabled (ENABLE_VITALITY=false)');
      return;
    }

    console.log(`⏰ VitalityScheduler starting (interval: ${this.config.scheduler.intervalMinutes} minutes)`);
    
    // Run immediately on start
    this.runDecayCycle();

    // Schedule periodic runs
    const intervalMs = this.config.scheduler.intervalMinutes * 60 * 1000;
    this.intervalId = setInterval(() => {
      this.runDecayCycle();
    }, intervalMs);

    this.isRunning = true;
    console.log('✅ VitalityScheduler started successfully');
  }

  /**
   * Stop the decay scheduler
   */
  stop() {
    if (!this.isRunning) {
      console.log('⏰ VitalityScheduler not running');
      return;
    }

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    console.log('⏸️ VitalityScheduler stopped');
  }

  /**
   * Run a single decay cycle for all users
   * Note: Currently uses on-demand decay (when users interact) for efficiency
   */
  async runDecayCycle() {
    if (!this.config.enabled) return;

    const startTime = Date.now();
    this.lastRunTime = new Date().toISOString();

    console.log(`🔄 [VitalityScheduler] Decay handled on-demand (per interaction)`);

    try {
      // On-demand decay approach: vitals decay when users interact with commands
      // This is more efficient than processing all users periodically
      // The VitalityService.get() and VitalityService.decay() methods handle this automatically
      
      console.log('✅ [VitalityScheduler] On-demand decay system active');
      return;

      let processedCount = 0;
      let errorCount = 0;

      // Process each user
      for (const user of users) {
        try {
          // Check if user is locked
          if (this.isUserLocked(user.id)) {
            console.log(`⏭️ [VitalityScheduler] User ${user.id} is locked, skipping`);
            continue;
          }

          // Lock user
          this.lockUser(user.id);

          // Get user vitals
          const vitals = await VitalityService.get(user.id);
          
          // Determine activity status
          const activity = VitalityService.getActivityStatus(vitals);

          // Apply decay
          await VitalityService.decay(user.id, { activity });

          // Check and apply daily penalty if needed
          const updatedVitals = await VitalityService.get(user.id);
          await VitalityEffects.applyDailyPenaltyIfNeeded(updatedVitals, user.id);

          // Check for auto-reset (24h coma recovery)
          await this.checkAutoReset(user.id, updatedVitals);

          processedCount++;

          // Unlock user
          this.unlockUser(user.id);
        } catch (error) {
          console.error(`❌ [VitalityScheduler] Error processing user ${user.id}:`, error);
          errorCount++;
          this.unlockUser(user.id);
        }
      }

      const duration = Date.now() - startTime;

      // Update stats
      this.stats.totalRuns++;
      this.stats.usersProcessed += processedCount;
      this.stats.errors += errorCount;

      console.log(`✅ [VitalityScheduler] Decay cycle complete`);
      console.log(`   📊 Processed: ${processedCount}/${users.length} users`);
      console.log(`   ⏱️ Duration: ${duration}ms`);
      if (errorCount > 0) {
        console.log(`   ❌ Errors: ${errorCount}`);
      }
    } catch (error) {
      console.error('❌ [VitalityScheduler] Critical error in decay cycle:', error);
      this.stats.errors++;
      this.stats.lastError = error.message;
    }
  }

  /**
   * Check if user should be auto-reset from coma
   * @param {number} userId - Internal user ID
   * @param {Object} vitals - User vitals
   */
  async checkAutoReset(userId, vitals) {
    if (!vitals.comaAt) return;

    const now = new Date();
    const comaStart = new Date(vitals.comaAt);
    const hoursSinceComa = (now - comaStart) / (1000 * 60 * 60);

    if (hoursSinceComa >= this.config.coma.resetAfterHours) {
      console.log(`🔄 [VitalityScheduler] Auto-resetting user ${userId} from coma`);

      const resetVitals = {
        ...vitals,
        hunger: this.config.coma.vitalResetValue,
        thirst: this.config.coma.vitalResetValue,
        sleep: this.config.coma.vitalResetValue,
        hygiene: this.config.coma.vitalResetValue,
        mental: this.config.coma.vitalResetValue,
        status: 'Weakened',
        comaAt: null
      };

      if (!this.config.dryRun) {
        await VitalityService.save(userId, resetVitals);
      } else {
        console.log(`[DRY-RUN] Would auto-reset vitals for user ${userId}`);
      }
    }
  }

  /**
   * Lock a user to prevent concurrent processing
   * @param {number} userId - Internal user ID
   */
  lockUser(userId) {
    const lockTimeout = this.config.scheduler.lockTTL;
    const lockExpiry = Date.now() + lockTimeout;
    this.userLocks.set(userId, lockExpiry);
  }

  /**
   * Unlock a user
   * @param {number} userId - Internal user ID
   */
  unlockUser(userId) {
    this.userLocks.delete(userId);
  }

  /**
   * Check if a user is locked
   * @param {number} userId - Internal user ID
   * @returns {boolean} True if locked
   */
  isUserLocked(userId) {
    const lockExpiry = this.userLocks.get(userId);
    
    if (!lockExpiry) return false;

    // Check if lock has expired
    if (Date.now() > lockExpiry) {
      this.unlockUser(userId);
      return false;
    }

    return true;
  }

  /**
   * Clean up expired locks
   */
  cleanupLocks() {
    const now = Date.now();
    const expiredLocks = [];

    for (const [userId, expiry] of this.userLocks.entries()) {
      if (now > expiry) {
        expiredLocks.push(userId);
      }
    }

    expiredLocks.forEach(userId => this.unlockUser(userId));

    if (expiredLocks.length > 0) {
      console.log(`🧹 [VitalityScheduler] Cleaned up ${expiredLocks.length} expired locks`);
    }
  }

  /**
   * Get scheduler statistics
   * @returns {Object} Scheduler stats
   */
  getStats() {
    return {
      ...this.stats,
      isRunning: this.isRunning,
      lastRunTime: this.lastRunTime,
      activeLocks: this.userLocks.size,
      intervalMinutes: this.config.scheduler.intervalMinutes
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      totalRuns: 0,
      usersProcessed: 0,
      errors: 0,
      lastError: null
    };
    console.log('📊 [VitalityScheduler] Statistics reset');
  }

  /**
   * Force run decay cycle (for testing)
   */
  async forceRun() {
    console.log('🔧 [VitalityScheduler] Force running decay cycle...');
    await this.runDecayCycle();
  }
}

module.exports = new VitalityScheduler();
