# Player Vitality System (PVS) Documentation

## Overview

The Player Vitality System (PVS) adds a realistic survival mechanic to VexiumVerse, requiring players to maintain five vital stats: **Hunger**, **Thirst**, **Sleep**, **Hygiene**, and **Mental Health**. Players must balance these vitals through consumable purchases and rest, or face penalties including reduced rewards, blocked features, and eventually, a coma state requiring medical revival.

## Core Concepts

### Vital Stats

Each user has 5 vital stats, each ranging from 0-100:

1. **🍖 Hunger** - Food consumption level
2. **💧 Thirst** - Hydration level  
3. **😴 Sleep** - Rest and energy level
4. **🧼 Hygiene** - Cleanliness level
5. **🧠 Mental** - Mental health and stress level

### Vital Integrity (VI)

**Vital Integrity (VI)** is the average of all five vital stats:
```
VI = (Hunger + Thirst + Sleep + Hygiene + Mental) / 5
```

VI determines a player's **status** and associated **gameplay effects**.

### Status Tiers

| VI Range | Status | Effects | Blocked Features |
|----------|--------|---------|------------------|
| 80-100 | 💚 Optimal | 100% rewards, 100% XP | None |
| 60-79 | 💛 Weakened | 90% rewards, 90% XP | None |
| 40-59 | 🧡 Fatigued | 75% rewards, 85% XP | None |
| 20-39 | ❤️ Critical | 60% rewards, 70% XP | work, jobs, ranked |
| 1-19 | 💔 NearDeath | 40% rewards, 60% XP, daily penalty | work, jobs, ranked, marketplace, heist, rob |
| 0 | ☠️ Coma | All actions blocked | ALL |

## Decay Mechanics

### Time-Based Decay

Vitals decay over time based on user activity:

**Decay Rates (per hour):**
- **Hunger**: 5/hour (active), 2/hour (idle)
- **Thirst**: 7/hour (active), 4/hour (idle)
- **Sleep**: 5/hour (after 10 hours awake)
- **Hygiene**: 2/hour (constant)
- **Mental**: 3/hour (constant)

**Activity Status:**
- **Active**: User has used a command within the last 60 minutes
- **Idle**: User has not used a command for 60+ minutes

### Scheduler

The VitalityScheduler runs every **30 minutes** and:
1. Calculates time since last decay
2. Applies appropriate decay rates based on activity
3. Updates VI and status
4. Applies daily penalties if in NearDeath status
5. Checks for auto-reset eligibility (24h coma recovery)

## Consumables & Recovery

### Shop Items

Players can purchase consumables to restore vitals:

| Item | Effects | USD Price |
|------|---------|-----------|
| 🍽️ Hearty Meal | +30 Hunger | $4.00 |
| 💧 Fresh Water | +25 Thirst | $1.00 |
| ⚡ Energy Drink | +20 Thirst, +10 Mental, -10 Sleep | $3.00 |
| 🚿 Shower Kit | +40 Hygiene | $2.00 |
| 🛏️ 6 Hour Rest | +50 Sleep, +10 Mental | $6.00 |
| 🧘 Meditation | +20 Mental | $1.50 |
| 🍿 Snack | +15 Hunger | $2.00 |
| ☕ Coffee | +10 Thirst, +15 Mental, -5 Sleep | $2.50 |
| 💆 Spa Treatment | +60 Hygiene, +25 Mental | $15.00 |
| 🏨 Luxury Sleep | +80 Sleep, +20 Mental | $12.00 |

**Pricing:**
- All prices are in USD and converted to VXM using the current peg rate
- All purchases include the **5% Universal Transaction Fee** (2% burn + 2% treasury + 1% LP)

### Quick Commands

- `/vitals eat` - Purchase Hearty Meal
- `/vitals drink` - Purchase Fresh Water
- `/vitals sleep` - Purchase 6 Hour Rest
- `/vitals clean` - Purchase Shower Kit
- `/vitals relax` - Purchase Meditation

## Hospital & Revival System

### Coma State (VI = 0)

When all vitals reach 0, the player enters a **Coma** state:
- ☠️ All actions are blocked
- Must use `/hospital` to revive
- Auto-recovery after 24 hours

### NPC Revival

**Cost Formula:**
```
Base Cost = 250 VXM
Wealth Scaling = Total Wealth × 20%
Total Cost = Base Cost + Wealth Scaling
```

**With Insurance:**
```
Final Cost = Total Cost × 20% (80% discount)
```

**Penalties:**
- -10 credit score
- 12-hour cooldown before next NPC revival

**Recovery:**
- All vitals reset to 50
- Status becomes "Weakened"
- Coma state cleared

### Player-to-Player Revival

Players can offer to revive others for a fee:

**Price Range:** 100-400 VXM

**Fee Distribution:**
- Patient pays the agreed price
- Doctor receives 98% of the price
- Treasury receives 2% of the price
- Doctor gains +1 reputation

**Usage:**
```
/hospital offer @patient 250
```

### Insurance System

**Monthly Premium:** $6.00 USD (converted to VXM)

**Benefits:**
- 80% discount on NPC revivals
- Pay only 20% copay on all hospital services

**Auto-Renewal:**
- Insurance lasts 30 days
- Must be renewed manually via `/hospital insurance`

## Daily Penalties

Players in **NearDeath** status (VI 1-19) face:
- **50 VXM deducted from bank per day**
- Grace period: No charge if bank balance is 0
- Penalty tracked to prevent multiple charges per day

## Auto-Recovery

If a player remains in coma for **24 hours** without revival:
- All vitals automatically reset to 50
- Status becomes "Weakened"
- Coma state cleared
- **FREE** recovery (no cost)

## Commands Reference

### `/vitals`

**Subcommands:**
- `view` - Display current vitality status and VI
- `eat` - Quick purchase Hearty Meal
- `drink` - Quick purchase Fresh Water
- `sleep` - Quick purchase 6 Hour Rest
- `clean` - Quick purchase Shower Kit
- `relax` - Quick purchase Meditation

**Features:**
- View all 5 vital stats with progress bars
- See current VI score and status
- View status effects (reward/XP multipliers)
- Check blocked features
- Access vitality shop
- Refresh vitals display

### `/hospital`

**Subcommands:**
- `status` - Check medical status and coma info
- `revive` - Get NPC revival (with cost estimate)
- `offer @patient <price>` - Offer player-to-player revival
- `insurance` - Purchase or renew vitality insurance

## Configuration

All PVS settings are in `config/vitality.config.js`:

### Feature Flags

```javascript
enabled: process.env.ENABLE_VITALITY === 'true'
dryRun: process.env.VITALITY_DRY_RUN === 'true'
```

**Environment Variables:**
- `ENABLE_VITALITY=true` - Enable the entire system
- `VITALITY_DRY_RUN=true` - Log changes without database writes (testing)

### Tunable Parameters

**Decay Rates:**
```javascript
decay: {
  hunger: { active: 5, idle: 2 },
  thirst: { active: 7, idle: 4 },
  sleep: { awakeOverHours: 10, perHour: 5 },
  hygiene: { any: 2 },
  mental: { any: 3 }
}
```

**Hospital Costs:**
```javascript
hospital: {
  npc: {
    base: 250,
    wealthScalePct: 0.20,
    cooldownHrs: 12,
    creditPenalty: 10
  },
  playerRevive: {
    min: 100,
    max: 400,
    repGain: 1,
    treasurySkimPct: 0.02
  },
  insurance: {
    monthlyUSD: 6.00,
    reviveCopayPct: 0.20
  }
}
```

**Scheduler:**
```javascript
scheduler: {
  intervalMinutes: 30,
  lockTTL: 300000  // 5 minutes
}
```

## Admin Operations

### Enable/Disable System

Set environment variable:
```bash
ENABLE_VITALITY=true
```

Then restart the bot.

### Dry-Run Mode (Testing)

Enable dry-run to test without database writes:
```bash
ENABLE_VITALITY=true
VITALITY_DRY_RUN=true
```

All changes will be logged but not saved.

### Force Decay Cycle

For testing, trigger an immediate decay cycle:
```javascript
const { VitalityScheduler } = require('./utils/vitality');
await VitalityScheduler.forceRun();
```

### View Scheduler Stats

```javascript
const { VitalityScheduler } = require('./utils/vitality');
const stats = VitalityScheduler.getStats();
console.log(stats);
```

**Stats Include:**
- Total runs
- Users processed
- Errors encountered
- Last run time
- Active locks
- Interval configuration

### Reset Scheduler Stats

```javascript
VitalityScheduler.resetStats();
```

## Integration with Existing Systems

### Economy Integration

All consumable purchases and hospital costs route through the **Universal Transaction Fee System** (`burnMechanicsService`):
- **2% Burn** - Tokens removed from circulation
- **2% Treasury** - Sent to treasury wallet
- **1% Liquidity** - Added to liquidity pool
- **Total: 5% fee**

### Command Access Control

Vitality commands are integrated into the onboarding/access system:
- Always allowed: `/vitals`, `/hospital` (if user has started)
- Blocked features based on vitality status enforced via `VitalityEffects.canPerformAction()`

### Database Schema

Vitals are stored in the `profiles` table as a JSON text field:

```sql
ALTER TABLE profiles ADD COLUMN vitals TEXT;
```

**Vitals Object Structure:**
```javascript
{
  hunger: 100,
  thirst: 100,
  sleep: 100,
  hygiene: 100,
  mental: 100,
  lastDecayAt: "2025-10-16T04:30:00.000Z",
  status: "Optimal",
  insured: false,
  lastHospitalAt: null,
  comaAt: null,
  lastActivityAt: "2025-10-16T04:25:00.000Z",
  insuranceRenewAt: null,
  lastDailyPenaltyAt: null
}
```

## Error Handling

### Service-Level Safeguards

1. **VitalityService** - Returns default vitals if profile not found
2. **VitalityValidators** - Comprehensive validation with user-friendly errors
3. **VitalityEconomy** - Rollback on transaction failure
4. **VitalityScheduler** - User locks prevent concurrent processing

### User Locks

The scheduler uses locks to prevent race conditions:
- Locks expire after 5 minutes (configurable)
- Users are skipped if locked
- Locks cleaned up automatically

### Dry-Run Safety

When `VITALITY_DRY_RUN=true`:
- All operations logged
- No database writes
- Safe for production testing

## Performance Considerations

### Scheduler Optimization

- Processes users in batches
- Uses locks to prevent concurrent updates
- Skips users with recent decay (<30 min)
- Tracks stats for monitoring

### Database Efficiency

- Vitals stored as JSON in single column (no joins needed)
- Decay calculated in-memory before write
- Single update per user per cycle

## Troubleshooting

### Issue: Vitals not decaying

**Check:**
1. Is `ENABLE_VITALITY=true`?
2. Is the scheduler running? Check logs for "VitalityScheduler starting"
3. Is dry-run enabled? Check for `[DRY-RUN]` logs

### Issue: Commands not working

**Check:**
1. User has profile? Must run `/start` first
2. Commands loaded? Check for "Loaded command: vitals" in logs
3. Event handlers wired? Check interactionCreate.js has vitals handlers

### Issue: Purchases failing

**Check:**
1. User has sufficient VXM balance?
2. BurnMechanicsService initialized? Check for "Enhanced Burn Mechanics Service initialized"
3. VitalityEconomy initialized with client? Check for "Vitality Economy initialized"

### Issue: Hospital revival not working

**Check:**
1. User actually in coma (VI = 0)?
2. NPC cooldown active? Check `lastHospitalAt` timestamp
3. Sufficient funds for revival cost?

## Future Enhancements

Potential additions to the PVS:

1. **Seasonal Events** - Holiday-themed consumables and bonuses
2. **Achievement Badges** - Rewards for maintaining optimal vitals
3. **Guild Hospitals** - Server-specific revival centers with discounts
4. **Vital Boost Items** - Temporary multipliers to decay resistance
5. **Medical Professions** - Player roles as doctors with special abilities
6. **Mental Health Quests** - Mini-games to restore mental health
7. **Sleep Tracking** - Integrate with Discord activity patterns
8. **Nutrition System** - Different foods affect different vitals
9. **Fitness System** - Exercise commands to boost vitals
10. **Wellness Leaderboard** - Rankings for healthiest players

## API Reference

### VitalityService

```javascript
const { VitalityService } = require('./utils/vitality');

// Get user vitals
const vitals = await VitalityService.get(userId);

// Apply decay
await VitalityService.decay(userId, { activity: 'active' });

// Apply delta changes
await VitalityService.applyDelta(userId, { hunger: 30, sleep: -10 });

// Compute VI
const vi = VitalityService.computeVI(vitals);

// Compute status
const status = VitalityService.computeStatus(vi);

// Save vitals
await VitalityService.save(userId, vitals);
```

### VitalityEffects

```javascript
const { VitalityEffects } = require('./utils/vitality');

// Get multipliers
const rewardMult = VitalityEffects.rewardMultiplier(status);
const xpMult = VitalityEffects.xpMultiplier(status);

// Check if feature blocked
const isBlocked = VitalityEffects.blockIf(status, 'work');

// Can perform action
const { allowed, reason } = await VitalityEffects.canPerformAction(userId, 'heist');
```

### VitalityEconomy

```javascript
const { VitalityEconomy } = require('./utils/vitality');

// Purchase consumable
const result = await VitalityEconomy.purchase(userId, 'FOOD_MEAL', interaction);

// NPC revival
const result = await VitalityEconomy.hospitalReviveNPC(userId, interaction);

// Player revival
const result = await VitalityEconomy.hospitalRevivePlayer(patientId, doctorId, price, interaction);

// Purchase insurance
const result = await VitalityEconomy.purchaseInsurance(userId);
```

### VitalityScheduler

```javascript
const { VitalityScheduler } = require('./utils/vitality');

// Start scheduler
VitalityScheduler.start();

// Stop scheduler
VitalityScheduler.stop();

// Force run
await VitalityScheduler.forceRun();

// Get stats
const stats = VitalityScheduler.getStats();
```

## Support

For issues, questions, or feature requests related to the Player Vitality System:
1. Check this documentation first
2. Review the troubleshooting section
3. Check the bot logs for errors
4. Consult the configuration file for tunables
5. Test in dry-run mode before production changes

---

**Version:** 1.0.0  
**Last Updated:** October 16, 2025  
**Maintained by:** VexiumVerse Development Team
