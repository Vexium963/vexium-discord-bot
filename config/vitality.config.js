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

  // Shop categories
  categories: {
    FOOD: {
      name: '🍖 Food',
      emoji: '🍖',
      description: 'Restore your hunger with delicious meals',
      vitalType: 'hunger'
    },
    DRINKS: {
      name: '💧 Drinks',
      emoji: '💧',
      description: 'Quench your thirst with refreshing beverages',
      vitalType: 'thirst'
    },
    BEDS: {
      name: '😴 Beds & Rest',
      emoji: '😴',
      description: 'Get quality sleep to restore energy',
      vitalType: 'sleep'
    },
    HYGIENE: {
      name: '🧼 Hygiene',
      emoji: '🧼',
      description: 'Stay clean and healthy',
      vitalType: 'hygiene'
    },
    ACTIVITIES: {
      name: '🧠 Activities',
      emoji: '🧠',
      description: 'Mental health and relaxation activities',
      vitalType: 'mental'
    }
  },

  // Consumable items (prices in USD, converted via peg)
  items: {
    // 🍖 FOOD CATEGORY (10+ items)
    BREAD_SLICE: { 
      category: 'FOOD',
      hunger: 10, 
      costUSD: 1.00,
      emoji: '🍞',
      name: 'Bread Slice',
      description: 'Simple and filling'
    },
    SNACK_BAR: {
      category: 'FOOD',
      hunger: 15,
      costUSD: 2.00,
      emoji: '🍫',
      name: 'Snack Bar',
      description: 'Quick energy boost'
    },
    SANDWICH: {
      category: 'FOOD',
      hunger: 25,
      costUSD: 4.50,
      emoji: '🥪',
      name: 'Deli Sandwich',
      description: 'Fresh and satisfying'
    },
    PASTA_BOWL: {
      category: 'FOOD',
      hunger: 35,
      costUSD: 7.00,
      emoji: '🍝',
      name: 'Pasta Bowl',
      description: 'Hearty Italian meal'
    },
    BURGER_MEAL: { 
      category: 'FOOD',
      hunger: 40, 
      costUSD: 9.00,
      emoji: '🍔',
      name: 'Burger Meal',
      description: 'Classic comfort food'
    },
    SUSHI_PLATTER: {
      category: 'FOOD',
      hunger: 45,
      mental: 5,
      costUSD: 15.00,
      emoji: '🍱',
      name: 'Sushi Platter',
      description: 'Fresh and elegant'
    },
    PIZZA_FEAST: {
      category: 'FOOD',
      hunger: 50,
      costUSD: 12.00,
      emoji: '🍕',
      name: 'Pizza Feast',
      description: 'Large pizza with toppings'
    },
    STEAK_DINNER: {
      category: 'FOOD',
      hunger: 60,
      mental: 10,
      costUSD: 25.00,
      emoji: '🥩',
      name: 'Steak Dinner',
      description: 'Premium quality meal'
    },
    SEAFOOD_PLATTER: {
      category: 'FOOD',
      hunger: 65,
      mental: 15,
      costUSD: 35.00,
      emoji: '🦞',
      name: 'Seafood Platter',
      description: 'Luxury dining experience'
    },
    GOURMET_FEAST: {
      category: 'FOOD',
      hunger: 80,
      mental: 20,
      hygiene: 5,
      costUSD: 50.00,
      emoji: '👨‍🍳',
      name: 'Gourmet Feast',
      description: 'Chef\'s special creation'
    },
    ROYAL_BANQUET: {
      category: 'FOOD',
      hunger: 100,
      mental: 25,
      hygiene: 10,
      costUSD: 75.00,
      emoji: '🍽️',
      name: 'Royal Banquet',
      description: 'Ultimate dining experience'
    },

    // 💧 DRINKS CATEGORY (10+ items)
    TAP_WATER: { 
      category: 'DRINKS',
      thirst: 15, 
      costUSD: 0.50,
      emoji: '💧',
      name: 'Tap Water',
      description: 'Basic hydration'
    },
    BOTTLED_WATER: {
      category: 'DRINKS',
      thirst: 25,
      costUSD: 1.50,
      emoji: '🥤',
      name: 'Bottled Water',
      description: 'Pure and refreshing'
    },
    JUICE_BOX: {
      category: 'DRINKS',
      thirst: 20,
      hunger: 5,
      costUSD: 2.50,
      emoji: '🧃',
      name: 'Fruit Juice',
      description: 'Natural sweetness'
    },
    SODA: {
      category: 'DRINKS',
      thirst: 30,
      mental: 5,
      costUSD: 3.00,
      emoji: '🥤',
      name: 'Soda',
      description: 'Fizzy refreshment'
    },
    ICED_TEA: {
      category: 'DRINKS',
      thirst: 35,
      mental: 10,
      costUSD: 4.00,
      emoji: '🧋',
      name: 'Iced Tea',
      description: 'Cool and calming'
    },
    COFFEE: {
      category: 'DRINKS',
      thirst: 20,
      mental: 20,
      sleep: -10,
      costUSD: 3.50,
      emoji: '☕',
      name: 'Coffee',
      description: 'Energy boost'
    },
    ENERGY_DRINK: { 
      category: 'DRINKS',
      thirst: 25, 
      mental: 25, 
      sleep: -15,
      costUSD: 5.00,
      emoji: '⚡',
      name: 'Energy Drink',
      description: 'Extreme alertness'
    },
    SMOOTHIE: {
      category: 'DRINKS',
      thirst: 40,
      hunger: 10,
      mental: 10,
      costUSD: 7.00,
      emoji: '🥤',
      name: 'Smoothie',
      description: 'Healthy and delicious'
    },
    COCONUT_WATER: {
      category: 'DRINKS',
      thirst: 50,
      hygiene: 5,
      costUSD: 6.00,
      emoji: '🥥',
      name: 'Coconut Water',
      description: 'Natural electrolytes'
    },
    PROTEIN_SHAKE: {
      category: 'DRINKS',
      thirst: 45,
      hunger: 15,
      mental: 15,
      costUSD: 10.00,
      emoji: '🥛',
      name: 'Protein Shake',
      description: 'Fitness fuel'
    },
    PREMIUM_JUICE: {
      category: 'DRINKS',
      thirst: 60,
      hunger: 10,
      mental: 20,
      hygiene: 5,
      costUSD: 15.00,
      emoji: '🍹',
      name: 'Premium Juice',
      description: 'Organic cold-pressed blend'
    },

    // 😴 BEDS & REST CATEGORY (10+ items)
    PARK_BENCH: {
      category: 'BEDS',
      sleep: 15,
      costUSD: 0.00,
      emoji: '🪑',
      name: 'Park Bench',
      description: 'Free but uncomfortable'
    },
    SLEEPING_BAG: {
      category: 'BEDS',
      sleep: 25,
      costUSD: 3.00,
      emoji: '🛌',
      name: 'Sleeping Bag',
      description: 'Basic rest'
    },
    HOSTEL_BED: {
      category: 'BEDS',
      sleep: 35,
      hygiene: 5,
      costUSD: 8.00,
      emoji: '🏠',
      name: 'Hostel Bed',
      description: 'Budget accommodation'
    },
    MOTEL_ROOM: {
      category: 'BEDS',
      sleep: 45,
      hygiene: 10,
      costUSD: 15.00,
      emoji: '🏨',
      name: 'Motel Room',
      description: 'Decent night\'s rest'
    },
    HOTEL_ROOM: {
      category: 'BEDS',
      sleep: 55,
      hygiene: 15,
      mental: 10,
      costUSD: 25.00,
      emoji: '🏩',
      name: 'Hotel Room',
      description: 'Comfortable stay'
    },
    DELUXE_SUITE: {
      category: 'BEDS',
      sleep: 65,
      hygiene: 20,
      mental: 15,
      costUSD: 40.00,
      emoji: '🛏️',
      name: 'Deluxe Suite',
      description: 'Premium comfort'
    },
    SPA_RESORT: {
      category: 'BEDS',
      sleep: 75,
      hygiene: 30,
      mental: 25,
      costUSD: 60.00,
      emoji: '🧖',
      name: 'Spa Resort',
      description: 'Ultimate relaxation'
    },
    LUXURY_VILLA: {
      category: 'BEDS',
      sleep: 85,
      hygiene: 35,
      mental: 30,
      costUSD: 100.00,
      emoji: '🏰',
      name: 'Luxury Villa',
      description: 'Royal treatment'
    },
    PRIVATE_YACHT: {
      category: 'BEDS',
      sleep: 90,
      hygiene: 40,
      mental: 35,
      thirst: 10,
      costUSD: 150.00,
      emoji: '🛥️',
      name: 'Private Yacht',
      description: 'Sleep on the ocean'
    },
    PENTHOUSE_SUITE: {
      category: 'BEDS',
      sleep: 95,
      hygiene: 45,
      mental: 40,
      costUSD: 200.00,
      emoji: '🌃',
      name: 'Penthouse Suite',
      description: 'City skyline views'
    },
    SPACE_STATION: {
      category: 'BEDS',
      sleep: 100,
      hygiene: 50,
      mental: 50,
      hunger: 10,
      costUSD: 500.00,
      emoji: '🚀',
      name: 'Space Station Rest',
      description: 'Zero gravity sleep pod'
    },

    // 🧼 HYGIENE CATEGORY (10+ items)
    HAND_SANITIZER: {
      category: 'HYGIENE',
      hygiene: 10,
      costUSD: 1.00,
      emoji: '🧴',
      name: 'Hand Sanitizer',
      description: 'Quick clean'
    },
    WET_WIPES: {
      category: 'HYGIENE',
      hygiene: 15,
      costUSD: 2.00,
      emoji: '🧻',
      name: 'Wet Wipes',
      description: 'Freshen up'
    },
    PUBLIC_SHOWER: {
      category: 'HYGIENE',
      hygiene: 25,
      costUSD: 3.00,
      emoji: '🚿',
      name: 'Public Shower',
      description: 'Basic cleaning'
    },
    SHOWER_KIT: { 
      category: 'HYGIENE',
      hygiene: 35, 
      mental: 5,
      costUSD: 5.00,
      emoji: '🧼',
      name: 'Shower Kit',
      description: 'Complete hygiene'
    },
    BUBBLE_BATH: {
      category: 'HYGIENE',
      hygiene: 45,
      mental: 15,
      costUSD: 10.00,
      emoji: '🛁',
      name: 'Bubble Bath',
      description: 'Relaxing soak'
    },
    SAUNA_SESSION: {
      category: 'HYGIENE',
      hygiene: 55,
      mental: 20,
      sleep: 10,
      costUSD: 18.00,
      emoji: '🧖‍♂️',
      name: 'Sauna Session',
      description: 'Deep cleanse'
    },
    SPA_TREATMENT: {
      category: 'HYGIENE',
      hygiene: 65,
      mental: 30,
      sleep: 15,
      costUSD: 30.00,
      emoji: '💆',
      name: 'Spa Treatment',
      description: 'Professional care'
    },
    HOT_SPRING: {
      category: 'HYGIENE',
      hygiene: 75,
      mental: 35,
      sleep: 20,
      costUSD: 45.00,
      emoji: '♨️',
      name: 'Hot Spring',
      description: 'Natural healing'
    },
    LUXURY_SPA: {
      category: 'HYGIENE',
      hygiene: 85,
      mental: 40,
      sleep: 25,
      costUSD: 75.00,
      emoji: '🏛️',
      name: 'Luxury Spa Day',
      description: 'Full body treatment'
    },
    PRIVATE_HAMMAM: {
      category: 'HYGIENE',
      hygiene: 95,
      mental: 45,
      sleep: 30,
      costUSD: 120.00,
      emoji: '🕌',
      name: 'Private Hammam',
      description: 'Turkish bath luxury'
    },
    ROYAL_BATHHOUSE: {
      category: 'HYGIENE',
      hygiene: 100,
      mental: 50,
      sleep: 35,
      hunger: 5,
      costUSD: 200.00,
      emoji: '👑',
      name: 'Royal Bathhouse',
      description: 'Ultimate purification'
    },

    // 🧠 ACTIVITIES CATEGORY (10+ items)
    SCROLL_PHONE: {
      category: 'ACTIVITIES',
      mental: 5,
      sleep: -5,
      costUSD: 0.00,
      emoji: '📱',
      name: 'Scroll Phone',
      description: 'Mindless browsing'
    },
    READ_BOOK: {
      category: 'ACTIVITIES',
      mental: 15,
      costUSD: 3.00,
      emoji: '📚',
      name: 'Read Book',
      description: 'Expand your mind'
    },
    WALK_PARK: {
      category: 'ACTIVITIES',
      mental: 20,
      hygiene: 5,
      costUSD: 0.00,
      emoji: '🚶',
      name: 'Walk in Park',
      description: 'Fresh air therapy'
    },
    MEDITATION: {
      category: 'ACTIVITIES',
      mental: 30,
      sleep: 10,
      costUSD: 5.00,
      emoji: '🧘',
      name: 'Meditation Session',
      description: 'Inner peace'
    },
    YOGA_CLASS: {
      category: 'ACTIVITIES',
      mental: 35,
      hygiene: 10,
      sleep: 15,
      costUSD: 12.00,
      emoji: '🧘‍♀️',
      name: 'Yoga Class',
      description: 'Mind-body balance'
    },
    MASSAGE: {
      category: 'ACTIVITIES',
      mental: 40,
      hygiene: 15,
      sleep: 20,
      costUSD: 25.00,
      emoji: '💆‍♂️',
      name: 'Massage Therapy',
      description: 'Release tension'
    },
    THERAPY_SESSION: {
      category: 'ACTIVITIES',
      mental: 50,
      costUSD: 35.00,
      emoji: '🗣️',
      name: 'Therapy Session',
      description: 'Professional help'
    },
    CONCERT_TICKET: {
      category: 'ACTIVITIES',
      mental: 45,
      hunger: -5,
      costUSD: 40.00,
      emoji: '🎵',
      name: 'Concert Ticket',
      description: 'Live music experience'
    },
    MOUNTAIN_RETREAT: {
      category: 'ACTIVITIES',
      mental: 60,
      sleep: 25,
      hygiene: 20,
      costUSD: 80.00,
      emoji: '⛰️',
      name: 'Mountain Retreat',
      description: 'Nature escape'
    },
    BEACH_VACATION: {
      category: 'ACTIVITIES',
      mental: 70,
      sleep: 30,
      hygiene: 25,
      costUSD: 120.00,
      emoji: '🏖️',
      name: 'Beach Vacation',
      description: 'Tropical paradise'
    },
    WORLD_TOUR: {
      category: 'ACTIVITIES',
      mental: 80,
      sleep: 35,
      hygiene: 30,
      hunger: 20,
      costUSD: 250.00,
      emoji: '✈️',
      name: 'World Tour',
      description: 'Ultimate adventure'
    },
    SPIRITUAL_JOURNEY: {
      category: 'ACTIVITIES',
      mental: 100,
      sleep: 40,
      hygiene: 35,
      hunger: 25,
      thirst: 20,
      costUSD: 500.00,
      emoji: '🕉️',
      name: 'Spiritual Journey',
      description: 'Enlightenment quest'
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
  },

  // Property-based regeneration (per hour when offline)
  propertyRegeneration: {
    // Apartments - Sleep regeneration only (lowest tier)
    apartments: {
      'Studio Apartment': {
        sleep: 3,
        emoji: '🏠'
      },
      'One Bedroom Apartment': {
        sleep: 5,
        emoji: '🏡'
      },
      'Two Bedroom Apartment': {
        sleep: 7,
        emoji: '🏠'
      },
      'Penthouse Apartment': {
        sleep: 10,
        emoji: '🏙️'
      }
    },
    // Houses - Multiple benefits (higher tier)
    houses: {
      'Starter Home': {
        sleep: 8,
        mental: 2,
        hygiene: 2,
        emoji: '🏠'
      },
      'Family House': {
        sleep: 12,
        mental: 5,
        hygiene: 3,
        emoji: '🏡'
      },
      'Luxury Villa': {
        sleep: 15,
        mental: 8,
        hygiene: 5,
        emoji: '🏛️'
      },
      'Mansion': {
        sleep: 20,
        mental: 12,
        hygiene: 8,
        emoji: '🏰'
      }
    }
  }
};
