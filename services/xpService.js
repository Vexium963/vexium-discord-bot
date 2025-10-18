const storage = require('../server/storage');

/**
 * VexiumVerse XP System Service
 * Implements the unified progression system with category-based XP tracking
 * and level-based perks according to the XP System Specification.
 */

class XPService {
    constructor() {
        // Config knobs (centralized)
        this.config = {
            baseCurve: 100,
            categoryWeights: {
                skill: 0.4,
                financial: 0.3,
                lifestyle: 0.2,
                affinity: 0.1
            },
            xpAwards: {
                work: { base: 20, levelMultiplier: 0.5, min: 20, max: 60 },
                daily: { base: 15, streakBonus: 5 },
                deposit: { amount: 10, cooldown: 6 * 60 * 60 * 1000 }, // 6h in ms
                loanPayment: { amount: 25, streakBonus: 15, streakRequired: 3 },
                interest: { amount: 5, cooldown: 24 * 60 * 60 * 1000 }, // 24h in ms
                vitalsRestore: { amount: 8, cooldown: 3 * 60 * 60 * 1000 }, // 3h in ms
                vitalsDaily: { amount: 15, threshold: 60 }
            },
            maxSingleGrant: 250,
            booster: {
                perLevel: 5, // +5% per level up
                max: 25, // max +25%
                duration: 24 * 60 * 60 * 1000 // 24h in ms
            },
            apr: {
                level10: 2, // +2% at level 10
                level20: 4  // +4% at level 20 (cumulative)
            },
            badges: {
                5: 'bronze_citizen',
                10: 'silver_citizen',
                15: 'gold_citizen',
                20: 'platinum_citizen',
                30: 'diamond_citizen'
            }
        };

        // Cooldown tracking (in-memory for now, could be moved to DB)
        this.lastAwards = new Map(); // userId-source -> timestamp
    }

    /**
     * Compute Global XP from category XP using weighted formula
     * GlobalXP = floor(0.4*Skill + 0.3*Financial + 0.2*Lifestyle + 0.1*Affinity)
     */
    computeGlobalXP(skillXp, financialXp, lifestyleXp, affinityXp) {
        const { skill, financial, lifestyle, affinity } = this.config.categoryWeights;
        return Math.floor(
            skill * skillXp +
            financial * financialXp +
            lifestyle * lifestyleXp +
            affinity * affinityXp
        );
    }

    /**
     * Calculate XP required for a specific level
     * RequiredXP(n) = base * n^1.8
     */
    xpRequiredForLevel(level) {
        return Math.floor(this.config.baseCurve * Math.pow(level, 1.8));
    }

    /**
     * Calculate total XP required to reach a specific level
     * Sum of all previous level requirements
     */
    totalXpForLevel(level) {
        let total = 0;
        for (let i = 1; i <= level; i++) {
            total += this.xpRequiredForLevel(i);
        }
        return total;
    }

    /**
     * Compute level from global XP
     * Returns { level, totalRequiredForCurrent, totalRequiredForNext, progressInCurrent, progressPct }
     */
    computeLevel(globalXP) {
        let level = 1;
        
        // Find highest level where total XP meets requirement
        while (this.totalXpForLevel(level + 1) <= globalXP) {
            level++;
        }

        const totalRequiredForCurrent = this.totalXpForLevel(level);
        const totalRequiredForNext = this.totalXpForLevel(level + 1);
        const progressInCurrent = globalXP - totalRequiredForCurrent;
        const xpNeededForNext = totalRequiredForNext - totalRequiredForCurrent;
        const progressPct = (progressInCurrent / xpNeededForNext) * 100;

        return {
            level,
            totalRequiredForCurrent,
            totalRequiredForNext,
            progressInCurrent,
            xpNeededForNext,
            progressPct: Math.min(100, Math.max(0, progressPct))
        };
    }

    /**
     * Get user's progression profile
     * Returns { level, globalXP, breakdown, perks, boosterUntil }
     */
    async getProfile(userId) {
        let progression = await storage.getUserProgression(userId);
        
        // Create if doesn't exist
        if (!progression) {
            progression = await storage.createUserProgression({
                userId,
                skillXp: 0,
                financialXp: 0,
                lifestyleXp: 0,
                affinityXp: 0,
                level: 1
            });
        }

        const globalXP = this.computeGlobalXP(
            progression.skillXp,
            progression.financialXp,
            progression.lifestyleXp,
            progression.affinityXp
        );

        const levelData = this.computeLevel(globalXP);

        // Check active booster
        const now = new Date();
        const hasActiveBooster = progression.activeBoosterUntil && new Date(progression.activeBoosterUntil) > now;
        const boosterPct = hasActiveBooster ? Math.min(this.config.booster.max, progression.level * this.config.booster.perLevel) : 0;

        return {
            level: levelData.level,
            globalXP,
            breakdown: {
                skill: progression.skillXp,
                financial: progression.financialXp,
                lifestyle: progression.lifestyleXp,
                affinity: progression.affinityXp
            },
            progress: {
                current: levelData.progressInCurrent,
                needed: levelData.xpNeededForNext,
                pct: levelData.progressPct
            },
            perks: {
                activeBooster: hasActiveBooster,
                boosterUntil: progression.activeBoosterUntil,
                boosterPct
            },
            nextUnlock: this.getNextUnlock(levelData.level)
        };
    }

    /**
     * Get next unlock preview
     */
    getNextUnlock(currentLevel) {
        const nextBadgeLevel = Object.keys(this.config.badges)
            .map(Number)
            .find(l => l > currentLevel);
        
        if (nextBadgeLevel) {
            return {
                level: nextBadgeLevel,
                badge: this.config.badges[nextBadgeLevel],
                apr: nextBadgeLevel === 10 ? '+2%' : nextBadgeLevel === 20 ? '+4%' : null
            };
        }

        return null;
    }

    /**
     * Check if user can receive XP award (anti-abuse checks)
     * Returns { ok, reason, nextEligibleAt }
     */
    canAward(source, userId, metadata = {}) {
        const key = `${userId}-${source}`;
        const lastAward = this.lastAwards.get(key);
        const now = Date.now();

        // Check cooldowns based on source
        let cooldown = 0;
        switch (source) {
            case 'deposit':
                cooldown = this.config.xpAwards.deposit.cooldown;
                break;
            case 'interest':
                cooldown = this.config.xpAwards.interest.cooldown;
                break;
            case 'vitals_restore':
                cooldown = this.config.xpAwards.vitalsRestore.cooldown;
                break;
            default:
                cooldown = 0; // No cooldown for work, daily, etc. (handled elsewhere)
        }

        if (cooldown > 0 && lastAward && (now - lastAward) < cooldown) {
            const nextEligible = lastAward + cooldown;
            return {
                ok: false,
                reason: 'cooldown',
                nextEligibleAt: new Date(nextEligible)
            };
        }

        return { ok: true, reason: null, nextEligibleAt: null };
    }

    /**
     * Award XP to user
     * Main entry point for all XP grants
     */
    async awardXP({ userId, source, deltas, metadata = {}, vitalDebuffs = 1.0 }) {
        // Get current progression
        let progression = await storage.getUserProgression(userId);
        if (!progression) {
            progression = await storage.createUserProgression({
                userId,
                skillXp: 0,
                financialXp: 0,
                lifestyleXp: 0,
                affinityXp: 0,
                level: 1
            });
        }

        // Apply vital debuffs to XP (same multiplier as payouts)
        const adjustedDeltas = {
            skill: Math.floor((deltas.skill || 0) * vitalDebuffs),
            financial: Math.floor((deltas.financial || 0) * vitalDebuffs),
            lifestyle: Math.floor((deltas.lifestyle || 0) * vitalDebuffs),
            affinity: Math.floor((deltas.affinity || 0) * vitalDebuffs)
        };

        // Clamp total grant to max
        const totalDelta = Object.values(adjustedDeltas).reduce((sum, val) => sum + val, 0);
        if (totalDelta > this.config.maxSingleGrant) {
            const ratio = this.config.maxSingleGrant / totalDelta;
            adjustedDeltas.skill = Math.floor(adjustedDeltas.skill * ratio);
            adjustedDeltas.financial = Math.floor(adjustedDeltas.financial * ratio);
            adjustedDeltas.lifestyle = Math.floor(adjustedDeltas.lifestyle * ratio);
            adjustedDeltas.affinity = Math.floor(adjustedDeltas.affinity * ratio);
        }

        // Calculate before state
        const globalBefore = this.computeGlobalXP(
            progression.skillXp,
            progression.financialXp,
            progression.lifestyleXp,
            progression.affinityXp
        );
        const levelBefore = this.computeLevel(globalBefore).level;

        // Update XP values
        const newSkillXp = progression.skillXp + adjustedDeltas.skill;
        const newFinancialXp = progression.financialXp + adjustedDeltas.financial;
        const newLifestyleXp = progression.lifestyleXp + adjustedDeltas.lifestyle;
        const newAffinityXp = progression.affinityXp + adjustedDeltas.affinity;

        // Calculate after state
        const globalAfter = this.computeGlobalXP(newSkillXp, newFinancialXp, newLifestyleXp, newAffinityXp);
        const levelAfter = this.computeLevel(globalAfter).level;

        // Update progression in database
        await storage.updateUserProgression(userId, {
            skillXp: newSkillXp,
            financialXp: newFinancialXp,
            lifestyleXp: newLifestyleXp,
            affinityXp: newAffinityXp
        });

        // Create audit log
        await storage.createXpAuditLog({
            userId,
            source,
            deltaSkill: adjustedDeltas.skill,
            deltaFinancial: adjustedDeltas.financial,
            deltaLifestyle: adjustedDeltas.lifestyle,
            deltaAffinity: adjustedDeltas.affinity,
            globalBefore,
            globalAfter,
            levelBefore,
            levelAfter,
            metadata
        });

        // Update cooldown tracking
        this.lastAwards.set(`${userId}-${source}`, Date.now());

        // Check for level up
        let perksGranted = [];
        if (levelAfter > levelBefore) {
            perksGranted = await this.onLevelUp({ userId, newLevel: levelAfter, oldLevel: levelBefore });
        }

        return {
            newBreakdown: {
                skill: newSkillXp,
                financial: newFinancialXp,
                lifestyle: newLifestyleXp,
                affinity: newAffinityXp,
                global: globalAfter
            },
            newLevel: levelAfter,
            oldLevel: levelBefore,
            leveledUp: levelAfter > levelBefore,
            perksGranted,
            awarded: adjustedDeltas
        };
    }

    /**
     * Handle level up perks
     */
    async onLevelUp({ userId, newLevel, oldLevel }) {
        const perks = [];

        // Set booster (24h duration, +5% per level, max +25%)
        const boosterPct = Math.min(this.config.booster.max, newLevel * this.config.booster.perLevel);
        const boosterUntil = new Date(Date.now() + this.config.booster.duration);
        
        await storage.updateUserProgression(userId, {
            level: newLevel,
            lastLevelupAt: new Date(),
            activeBoosterUntil: boosterUntil
        });

        perks.push({
            type: 'booster',
            description: `+${boosterPct}% work payout for 24h`,
            value: boosterPct,
            until: boosterUntil
        });

        // Award badge if applicable
        if (this.config.badges[newLevel]) {
            perks.push({
                type: 'badge',
                description: `${this.config.badges[newLevel].replace('_', ' ').toUpperCase()} badge unlocked!`,
                badge: this.config.badges[newLevel]
            });
        }

        // APR tier upgrade
        if (newLevel === 10) {
            perks.push({
                type: 'apr',
                description: '+2% APR tier upgrade',
                value: 2
            });
        } else if (newLevel === 20) {
            perks.push({
                type: 'apr',
                description: '+4% APR tier upgrade (cumulative)',
                value: 4
            });
        }

        // Credit score boost (+2, cap at 850)
        const bankAccount = await storage.getBankingAccount(userId);
        if (bankAccount) {
            const newCreditScore = Math.min(850, (bankAccount.creditScore || 600) + 2);
            await storage.updateBankingAccount(userId, {
                creditScore: newCreditScore
            });
            perks.push({
                type: 'credit',
                description: '+2 Credit Score',
                value: newCreditScore
            });
        }

        return perks;
    }

    /**
     * Calculate work XP award
     * workXp = clamp(round(20 + 0.5 * globalLevel), 20, 60)
     */
    getWorkXP(globalLevel) {
        const { base, levelMultiplier, min, max } = this.config.xpAwards.work;
        const xp = Math.round(base + levelMultiplier * globalLevel);
        return Math.max(min, Math.min(max, xp));
    }

    /**
     * Calculate daily XP award
     * dailyXp = 15 + 5 * streakTier
     */
    getDailyXP(streakTier) {
        const { base, streakBonus } = this.config.xpAwards.daily;
        return base + streakBonus * streakTier;
    }
}

module.exports = new XPService();
