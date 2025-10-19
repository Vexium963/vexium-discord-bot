const { storage } = require('../server/storage');

class CarBonusService {
    /**
     * Get car bonuses for a user (all owned cars combined)
     * @param {number} userId - User ID
     * @returns {Promise<Object>} Bonuses object with mental, hygiene, xp, and work bonuses
     */
    static async getCarBonuses(userId) {
        try {
            const cars = await storage.getUserCars(userId);
            
            if (!cars || cars.length === 0) {
                return { mental: 0, hygiene: 0, xp: 0, work: 0 };
            }

            let totalMental = 0;
            let totalHygiene = 0;
            let totalXP = 0;
            let totalWork = 0;

            for (const car of cars) {
                if (car.carData && car.carData.bonuses) {
                    totalMental += car.carData.bonuses.mental || 0;
                    totalHygiene += car.carData.bonuses.hygiene || 0;
                    totalXP += car.carData.bonuses.xp || 0;
                    totalWork += car.carData.bonuses.work || 0;
                }
            }

            return {
                mental: totalMental,
                hygiene: totalHygiene,
                xp: totalXP,
                work: totalWork
            };
        } catch (error) {
            console.error('Error getting car bonuses:', error);
            return { mental: 0, hygiene: 0, xp: 0, work: 0 };
        }
    }

    /**
     * Apply car XP bonus to base XP amount
     * @param {number} baseXP - Base XP amount
     * @param {number} xpBonus - XP bonus percentage
     * @returns {number} Boosted XP amount
     */
    static applyXPBonus(baseXP, xpBonus) {
        if (xpBonus <= 0) return baseXP;
        return Math.floor(baseXP * (1 + xpBonus / 100));
    }

    /**
     * Apply car work bonus to token amount
     * @param {number} baseAmount - Base token amount
     * @param {number} workBonus - Work bonus percentage
     * @returns {number} Boosted token amount
     */
    static applyWorkBonus(baseAmount, workBonus) {
        if (workBonus <= 0) return baseAmount;
        return Math.floor(baseAmount * (1 + workBonus / 100));
    }

    /**
     * Apply car mental decay reduction
     * @param {number} baseDecay - Base decay amount
     * @param {number} reductionPercent - Reduction percentage
     * @returns {number} Reduced decay amount
     */
    static applyMentalDecayReduction(baseDecay, reductionPercent) {
        if (reductionPercent <= 0) return baseDecay;
        return Math.max(0, baseDecay * (1 - reductionPercent / 100));
    }

    /**
     * Apply car hygiene decay reduction
     * @param {number} baseDecay - Base decay amount
     * @param {number} reductionPercent - Reduction percentage
     * @returns {number} Reduced decay amount
     */
    static applyHygieneDecayReduction(baseDecay, reductionPercent) {
        if (reductionPercent <= 0) return baseDecay;
        return Math.max(0, baseDecay * (1 - reductionPercent / 100));
    }

    /**
     * Get all active bonuses for display
     * @param {number} userId - User ID
     * @returns {Promise<String>} Formatted string of active bonuses
     */
    static async getActiveBonusDisplay(userId) {
        const bonuses = await this.getCarBonuses(userId);
        
        if (bonuses.mental === 0 && bonuses.hygiene === 0 && bonuses.xp === 0 && bonuses.work === 0) {
            return 'No car bonuses active';
        }

        const parts = [];
        if (bonuses.mental > 0) parts.push(`🧠 Mental Decay -${bonuses.mental}%`);
        if (bonuses.hygiene > 0) parts.push(`🚿 Hygiene Decay -${bonuses.hygiene}%`);
        if (bonuses.xp > 0) parts.push(`⭐ XP +${bonuses.xp}%`);
        if (bonuses.work > 0) parts.push(`💰 Work +${bonuses.work}%`);

        return parts.join(' • ');
    }
}

module.exports = CarBonusService;
