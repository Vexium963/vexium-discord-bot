const { storage } = require('../server/storage');

/**
 * Jewelry Bonus Utility
 * Provides functions to calculate and apply jewelry equipment bonuses
 */

class JewelryBonusService {
    /**
     * Get equipped jewelry bonuses for a user
     * @param {number} userId - User ID
     * @returns {Promise<Object>} Bonuses object with xp and work percentages
     */
    static async getJewelryBonuses(userId) {
        try {
            // Get user's profile to check equipped jewelry
            const profile = await storage.getProfile(userId);
            
            if (!profile || !profile.equippedJewelry) {
                return { xp: 0, work: 0 }; // No bonuses if nothing equipped
            }

            // Get inventory to find the equipped item's data
            const inventory = await storage.getUserInventory(userId);
            if (!inventory || !inventory[profile.equippedJewelry]) {
                return { xp: 0, work: 0 }; // Item not found in inventory
            }

            const itemData = inventory[profile.equippedJewelry];

            // If item has bonuses, return them
            if (itemData.bonuses) {
                return {
                    xp: itemData.bonuses.xp || 0,
                    work: itemData.bonuses.work || 0
                };
            }

            // Fallback: Try to reconstruct from catalog if bonuses missing
            const parts = profile.equippedJewelry.split('_');
            if (parts[0] === 'jewelry' && parts.length >= 3) {
                const categoryKey = parts[1];
                const itemName = parts.slice(2).join('_');
                
                // Load jewelry catalog
                const jewelryCommand = require('../commands/jewelrystore');
                const category = jewelryCommand.JEWELRY_CATEGORIES[categoryKey];
                
                if (category) {
                    const catalogItem = category.items.find(i => 
                        i.name.toLowerCase().replace(/\s+/g, '_') === itemName
                    );
                    
                    if (catalogItem && catalogItem.bonuses) {
                        return {
                            xp: catalogItem.bonuses.xp || 0,
                            work: catalogItem.bonuses.work || 0
                        };
                    }
                }
            }

            return { xp: 0, work: 0 };
        } catch (error) {
            console.error('Error getting jewelry bonuses:', error);
            return { xp: 0, work: 0 }; // Return no bonus on error
        }
    }

    /**
     * Apply jewelry XP bonus to base XP amount
     * @param {number} baseXP - Base XP amount
     * @param {number} xpBonus - XP bonus percentage
     * @returns {number} Boosted XP amount
     */
    static applyXPBonus(baseXP, xpBonus) {
        if (xpBonus <= 0) return baseXP;
        return Math.floor(baseXP * (1 + xpBonus / 100));
    }

    /**
     * Apply jewelry work bonus to token amount
     * @param {number} baseAmount - Base token amount
     * @param {number} workBonus - Work bonus percentage
     * @returns {number} Boosted token amount
     */
    static applyWorkBonus(baseAmount, workBonus) {
        if (workBonus <= 0) return baseAmount;
        return baseAmount * (1 + workBonus / 100);
    }

    /**
     * Get formatted bonus display text for user
     * @param {number} userId - User ID
     * @returns {Promise<string>} Formatted bonus text
     */
    static async getFormattedBonusDisplay(userId) {
        const bonuses = await this.getJewelryBonuses(userId);
        
        if (bonuses.xp === 0 && bonuses.work === 0) {
            return '';
        }

        const parts = [];
        if (bonuses.xp > 0) parts.push(`+${bonuses.xp}% XP`);
        if (bonuses.work > 0) parts.push(`+${bonuses.work}% Work`);
        
        return `✨ Jewelry Bonus: ${parts.join(', ')}`;
    }
}

module.exports = JewelryBonusService;
