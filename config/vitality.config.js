/**
 * Player Vitality System (PVS) Configuration
 * All tunables for vitality mechanics, thresholds, economy routing, and hospital services
 */

module.exports = {
  // Vitality system is now a permanent core feature
  enabled: true,
  
  // Dry-run mode - logs changes without writing to database (for testing only)
  dryRun: process.env.VITALITY_DRY_RUN === 'true',

  // Decay rates (per real-time hour)
  decay: {
    hunger: { 
      active: 1.04,  // 25% per day
      idle: 1.04     // Same rate for idle
    },
    thirst: { 
      active: 2.08,  // 50% per day
      idle: 2.08 
    },
    sleep: { 
      awakeOverHours: 0, // Decay always (35% per day)
      perHour: 1.46,
      regenPerHourOffline: 5  // 5% per hour when offline with home/apartment
    },
    hygiene: { 
      any: 0.42  // 10% per day
    },
    mental: { 
      any: 0.12  // 20% per week (168 hours)
    }
  },

  // Activity threshold (minutes since last command to be considered active)
  activityThresholdMinutes: 60,

  // Vital Integrity (VI) thresholds → status & gameplay effects
  thresholds: [
    { 
      min: 80, 
      label: 'Optimal',
      color: '#00ff00',
      effects: { 
        rewardMult: 1.00, 
        xpMult: 1.00, 
        enabled: ['all'] 
      } 
    },
    { 
      min: 60, 
      label: 'Weakened',
      color: '#ffff00',
      effects: { 
        rewardMult: 0.90, 
        xpMult: 0.90 
      } 
    },
    { 
      min: 40, 
      label: 'Fatigued',
      color: '#ffa500',
      effects: { 
        rewardMult: 0.75, 
        xpMult: 0.85, 
        block: [] 
      } 
    },
    { 
      min: 20, 
      label: 'Critical',
      color: '#ff6b6b',
      effects: { 
        rewardMult: 0.60, 
        xpMult: 0.70, 
        block: ['work', 'jobs', 'ranked'] 
      } 
    },
    { 
      min: 1, 
      label: 'NearDeath',
      color: '#ff0000',
      effects: { 
        rewardMult: 0.40, 
        xpMult: 0.60, 
        dailyPenalty: true,
        block: ['work', 'jobs', 'ranked', 'marketplace', 'heist', 'rob'] 
      } 
    }
    // VI = 0 → Coma (handled separately)
  ],

  // Economy routing (uses existing tax pipeline)
  // Treasury 2% • Burn 2% • LP 1% • Staking 1%
  taxes: {
    treasury: 0.02,
    burn: 0.02,
    lp: 0.01,
    stake: 0.01
  },

  // Consumable items (prices in USD, converted via peg)
  items: {
    FOOD_MEAL: { 
      hunger: 30, 
      costUSD: 4.00,
      emoji: '🍽️',
      name: 'Hearty Meal'
    },
    WATER: { 
      thirst: 25, 
      costUSD: 1.00,
      emoji: '💧',
      name: 'Fresh Water'
    },
    ENERGY_DRINK: { 
      thirst: 20, 
      mental: 10, 
      sleep: -10,  // Reduces sleep
      costUSD: 3.00,
      emoji: '⚡',
      name: 'Energy Drink'
    },
    SHOWER_KIT: { 
      hygiene: 40, 
      costUSD: 2.00,
      emoji: '🚿',
      name: 'Shower Kit'
    },
    REST_6H: { 
      sleep: 50, 
      mental: 10, 
      costUSD: 6.00,
      emoji: '🛏️',
      name: '6 Hour Rest'
    },
    MEDITATE: { 
      mental: 20, 
      costUSD: 1.50,
      emoji: '🧘',
      name: 'Meditation Session'
    },
    SNACK: {
      hunger: 15,
      costUSD: 2.00,
      emoji: '🍿',
      name: 'Quick Snack'
    },
    COFFEE: {
      thirst: 10,
      mental: 15,
      sleep: -5,
      costUSD: 2.50,
      emoji: '☕',
      name: 'Coffee'
    },
    SPA_TREATMENT: {
      hygiene: 60,
      mental: 25,
      costUSD: 15.00,
      emoji: '💆',
      name: 'Spa Treatment'
    },
    LUXURY_SLEEP: {
      sleep: 80,
      mental: 20,
      costUSD: 12.00,
      emoji: '🏨',
      name: 'Luxury Sleep Package'
    }
  },

  // Hospital services
  hospital: {
    npc: {
      base: 250,              // Base cost in VXM
      wealthScalePct: 0.20,   // Additional cost based on user's wealth (20%)
      cooldownHrs: 12,        // Cooldown between NPC revivals
      creditPenalty: 10       // Credit score penalty for NPC revival
    },
    playerRevive: {
      min: 100,               // Minimum price for player-to-player revival
      max: 400,               // Maximum price for player-to-player revival
      repGain: 1,             // Reputation gain for doctor
      treasurySkimPct: 0.02   // Treasury takes 2% of transaction
    },
    insurance: {
      enabled: true,
      monthlyUSD: 6.00,       // Monthly premium in USD
      reviveCopayPct: 0.20    // Insured pays 20% of revival cost
    }
  },

  // Coma mechanics
  coma: {
    resetAfterHours: 24,      // Auto-reset vitals if not revived within 24h
    vitalResetValue: 50       // Reset all vitals to 50 on auto-recovery
  },

  // Scheduler settings
  scheduler: {
    intervalMinutes: 30,      // Run decay every 30 minutes
    lockTTL: 300000          // Lock timeout (5 minutes in ms)
  },

  // Daily penalty for NearDeath status
  dailyPenalty: {
    enabled: true,
    amount: 50,               // VXM deducted from bank per day
    graceOnZeroBalance: true  // Don't charge if balance is 0
  },

  // Vital defaults (initial state for new users)
  defaults: {
    hunger: 100,
    thirst: 100,
    sleep: 100,
    hygiene: 100,
    mental: 100,
    lastDecayAt: null,
    status: 'Optimal',
    insured: false,
    lastHospitalAt: null,
    comaAt: null,
    lastActivityAt: null
  }
};
