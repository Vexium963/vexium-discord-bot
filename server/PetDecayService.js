const { db } = require('./db');
const { userPets } = require('../shared/schema');
const { sql } = require('drizzle-orm');

class PetDecayService {
  constructor() {
    this.decayInterval = null;
    this.DECAY_RATE_PER_HOUR = {
      hunger: 5,
      energy: 3,
      cleanliness: 2,
      happiness: 1
    };
  }

  start() {
    console.log('🐾 Pet Decay Service starting...');
    
    this.decayInterval = setInterval(async () => {
      try {
        await this.applyPetDecay();
      } catch (error) {
        console.error('Error in pet decay service:', error);
      }
    }, 60 * 60 * 1000);

    console.log('✅ Pet Decay Service started - Pets will decay every hour');
  }

  async applyPetDecay() {
    try {
      await db.execute(sql`
        UPDATE user_pets
        SET 
          hunger = LEAST(100, hunger + ${this.DECAY_RATE_PER_HOUR.hunger}),
          energy = GREATEST(0, energy - ${this.DECAY_RATE_PER_HOUR.energy}),
          cleanliness = GREATEST(0, cleanliness - ${this.DECAY_RATE_PER_HOUR.cleanliness}),
          happiness = GREATEST(0, happiness - ${this.DECAY_RATE_PER_HOUR.happiness})
        WHERE 
          hunger < 100 
          OR energy > 0 
          OR cleanliness > 0 
          OR happiness > 0
      `);

      const affectedPets = await db.execute(sql`
        SELECT COUNT(*) as count FROM user_pets 
        WHERE hunger > 50 OR energy < 50 OR cleanliness < 50 OR happiness < 50
      `);

      if (affectedPets.rows[0].count > 0) {
        console.log(`🐾 Pet decay applied - ${affectedPets.rows[0].count} pets need care`);
      }
    } catch (error) {
      console.error('Error applying pet decay:', error);
    }
  }

  stop() {
    if (this.decayInterval) {
      clearInterval(this.decayInterval);
      console.log('🛑 Pet Decay Service stopped');
    }
  }
}

module.exports = new PetDecayService();
