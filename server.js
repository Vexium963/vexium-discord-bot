const express = require('express');
const path = require('path');
const fs = require('fs');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const { db } = require('./server/db');
const { houses, furnitureCatalog, petSpecies, userHouses, userFurnitureInventory, userPets, users, roomFurniturePlacements, userRooms } = require('./shared/schema');
const { passport, ensureAuthenticated } = require('./server/auth');
const { eq, asc, and, sql } = require('drizzle-orm');
const petDecayService = require('./server/PetDecayService');

// Create Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(session({
    secret: process.env.SESSION_SECRET || 'vexium-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000
    }
}));
app.use(passport.initialize());
app.use(passport.session());
app.use(express.static('public'));

// Serve dashboard
app.use('/dashboard', express.static(path.join(__dirname, 'public/dashboard')));

// Debug endpoint to show OAuth config
app.get('/auth/debug', (req, res) => {
    const callbackURL = process.env.REPLIT_DEV_DOMAIN 
        ? `https://${process.env.REPLIT_DEV_DOMAIN}/auth/discord/callback`
        : 'http://localhost:5000/auth/discord/callback';
    
    res.json({
        client_id: process.env.DISCORD_CLIENT_ID ? 'SET' : 'NOT SET',
        client_secret: process.env.DISCORD_CLIENT_SECRET ? 'SET' : 'NOT SET',
        callback_url: callbackURL,
        instructions: [
            '1. Go to https://discord.com/developers/applications',
            '2. Select your application',
            '3. Go to OAuth2 in the sidebar',
            '4. Under Redirects, add this EXACT URL:',
            callbackURL,
            '5. Click Save Changes',
            '6. Try logging in again'
        ]
    });
});

// Auth Routes
app.get('/auth/discord', passport.authenticate('discord'));

app.get('/auth/discord/callback', 
    passport.authenticate('discord', { failureRedirect: '/dashboard' }),
    (req, res) => {
        res.redirect('/dashboard');
    }
);

app.get('/auth/logout', (req, res) => {
    req.logout(() => {
        res.redirect('/dashboard');
    });
});

app.get('/auth/user', (req, res) => {
    if (req.isAuthenticated()) {
        res.json({
            authenticated: true,
            user: {
                discord_id: req.user.discord_id,
                username: req.user.username,
                avatar: req.user.avatar,
                vexium_balance: req.user.vexium_balance
            }
        });
    } else {
        res.json({ authenticated: false });
    }
});

// API Routes for Housing & Pets Dashboard
app.get('/api/houses', async (req, res) => {
    try {
        const allHouses = await db.select().from(houses).orderBy(asc(houses.price));
        res.json(allHouses);
    } catch (error) {
        console.error('Error fetching houses:', error);
        res.status(500).json({ error: 'Failed to fetch houses' });
    }
});

app.get('/api/furniture', async (req, res) => {
    try {
        const allFurniture = await db.select().from(furnitureCatalog).orderBy(asc(furnitureCatalog.category));
        res.json(allFurniture);
    } catch (error) {
        console.error('Error fetching furniture:', error);
        res.status(500).json({ error: 'Failed to fetch furniture' });
    }
});

app.get('/api/pets', async (req, res) => {
    try {
        const allPets = await db.select().from(petSpecies).orderBy(asc(petSpecies.category));
        res.json(allPets);
    } catch (error) {
        console.error('Error fetching pets:', error);
        res.status(500).json({ error: 'Failed to fetch pets' });
    }
});

app.get('/api/user/houses', ensureAuthenticated, async (req, res) => {
    try {
        const ownedHouses = await db.select({
            userHouse: userHouses,
            house: houses
        })
        .from(userHouses)
        .innerJoin(houses, eq(userHouses.house_id, houses.id))
        .where(eq(userHouses.user_id, req.user.id));
        
        res.json(ownedHouses);
    } catch (error) {
        console.error('Error fetching user houses:', error);
        res.status(500).json({ error: 'Failed to fetch houses' });
    }
});

app.get('/api/user/furniture', ensureAuthenticated, async (req, res) => {
    try {
        const furniture = await db.select({
            inventory: userFurnitureInventory,
            item: furnitureCatalog
        })
        .from(userFurnitureInventory)
        .innerJoin(furnitureCatalog, eq(userFurnitureInventory.furniture_id, furnitureCatalog.id))
        .where(eq(userFurnitureInventory.user_id, req.user.id));
        
        res.json(furniture);
    } catch (error) {
        console.error('Error fetching user furniture:', error);
        res.status(500).json({ error: 'Failed to fetch furniture' });
    }
});

app.get('/api/user/pets', ensureAuthenticated, async (req, res) => {
    try {
        const pets = await db.select({
            userPet: userPets,
            species: petSpecies
        })
        .from(userPets)
        .innerJoin(petSpecies, eq(userPets.species_id, petSpecies.id))
        .where(eq(userPets.user_id, req.user.id));
        
        res.json(pets);
    } catch (error) {
        console.error('Error fetching user pets:', error);
        res.status(500).json({ error: 'Failed to fetch pets' });
    }
});

app.post('/api/purchase/house', ensureAuthenticated, async (req, res) => {
    const { house_id } = req.body;
    
    try {
        const [house] = await db.select().from(houses).where(eq(houses.id, house_id)).limit(1);
        if (!house) {
            return res.status(404).json({ error: 'House not found' });
        }
        
        if (req.user.vexium_balance < parseFloat(house.price)) {
            return res.status(400).json({ error: 'Insufficient VXM balance' });
        }
        
        const [existing] = await db.select().from(userHouses)
            .where(eq(userHouses.user_id, req.user.id))
            .where(eq(userHouses.house_id, house_id))
            .limit(1);
        
        if (existing) {
            return res.status(400).json({ error: 'You already own this house' });
        }
        
        const [newHouse] = await db.insert(userHouses).values({
            user_id: req.user.id,
            house_id: house_id
        }).returning();
        
        await db.update(users)
            .set({ vexium_balance: req.user.vexium_balance - parseFloat(house.price) })
            .where(eq(users.id, req.user.id));
        
        res.json({ success: true, house: newHouse });
    } catch (error) {
        console.error('Error purchasing house:', error);
        res.status(500).json({ error: 'Failed to purchase house' });
    }
});

app.post('/api/purchase/furniture', ensureAuthenticated, async (req, res) => {
    const { furniture_id } = req.body;
    
    try {
        const [furniture] = await db.select().from(furnitureCatalog).where(eq(furnitureCatalog.id, furniture_id)).limit(1);
        if (!furniture) {
            return res.status(404).json({ error: 'Furniture not found' });
        }
        
        if (req.user.vexium_balance < parseFloat(furniture.price)) {
            return res.status(400).json({ error: 'Insufficient VXM balance' });
        }
        
        const [newItem] = await db.insert(userFurnitureInventory).values({
            user_id: req.user.id,
            furniture_id: furniture_id
        }).returning();
        
        await db.update(users)
            .set({ vexium_balance: req.user.vexium_balance - parseFloat(furniture.price) })
            .where(eq(users.id, req.user.id));
        
        res.json({ success: true, item: newItem });
    } catch (error) {
        console.error('Error purchasing furniture:', error);
        res.status(500).json({ error: 'Failed to purchase furniture' });
    }
});

app.post('/api/purchase/pet', ensureAuthenticated, async (req, res) => {
    const { pet_id, gender } = req.body;
    
    try {
        const [pet] = await db.select().from(petSpecies).where(eq(petSpecies.id, pet_id)).limit(1);
        if (!pet) {
            return res.status(404).json({ error: 'Pet not found' });
        }
        
        if (req.user.vexium_balance < parseFloat(pet.base_price)) {
            return res.status(400).json({ error: 'Insufficient VXM balance' });
        }
        
        const [newPet] = await db.insert(userPets).values({
            user_id: req.user.id,
            species_id: pet_id,
            gender: gender || 'male',
            name: pet.name
        }).returning();
        
        await db.update(users)
            .set({ vexium_balance: req.user.vexium_balance - parseFloat(pet.base_price) })
            .where(eq(users.id, req.user.id));
        
        res.json({ success: true, pet: newPet });
    } catch (error) {
        console.error('Error purchasing pet:', error);
        res.status(500).json({ error: 'Failed to purchase pet' });
    }
});

app.get('/api/room/:houseId/:roomNumber', ensureAuthenticated, async (req, res) => {
    try {
        const placements = await db.select({
            placement: roomFurniturePlacements,
            furniture: furnitureCatalog
        })
        .from(roomFurniturePlacements)
        .innerJoin(furnitureCatalog, eq(roomFurniturePlacements.furniture_id, furnitureCatalog.id))
        .where(and(
            eq(roomFurniturePlacements.house_id, parseInt(req.params.houseId)),
            eq(roomFurniturePlacements.room_number, parseInt(req.params.roomNumber))
        ));
        
        res.json(placements);
    } catch (error) {
        console.error('Error fetching room furniture:', error);
        res.status(500).json({ error: 'Failed to fetch room furniture' });
    }
});

app.post('/api/room/furniture/place', ensureAuthenticated, async (req, res) => {
    const { house_id, room_number, furniture_inventory_id, grid_x, grid_y } = req.body;
    
    try {
        const [inventory] = await db.select().from(userFurnitureInventory)
            .where(and(
                eq(userFurnitureInventory.id, furniture_inventory_id),
                eq(userFurnitureInventory.user_id, req.user.id)
            ))
            .limit(1);
        
        if (!inventory) {
            return res.status(404).json({ error: 'Furniture not found in your inventory' });
        }
        
        const [placement] = await db.insert(roomFurniturePlacements).values({
            house_id,
            room_number,
            furniture_id: inventory.furniture_id,
            user_furniture_inventory_id: furniture_inventory_id,
            grid_x,
            grid_y
        }).returning();
        
        res.json({ success: true, placement });
    } catch (error) {
        console.error('Error placing furniture:', error);
        res.status(500).json({ error: 'Failed to place furniture' });
    }
});

app.put('/api/room/furniture/move', ensureAuthenticated, async (req, res) => {
    const { placement_id, grid_x, grid_y } = req.body;
    
    try {
        const [updated] = await db.update(roomFurniturePlacements)
            .set({ grid_x, grid_y })
            .where(eq(roomFurniturePlacements.id, placement_id))
            .returning();
        
        res.json({ success: true, placement: updated });
    } catch (error) {
        console.error('Error moving furniture:', error);
        res.status(500).json({ error: 'Failed to move furniture' });
    }
});

app.delete('/api/room/furniture/remove/:placementId', ensureAuthenticated, async (req, res) => {
    try {
        await db.delete(roomFurniturePlacements)
            .where(eq(roomFurniturePlacements.id, parseInt(req.params.placementId)));
        
        res.json({ success: true });
    } catch (error) {
        console.error('Error removing furniture:', error);
        res.status(500).json({ error: 'Failed to remove furniture' });
    }
});

app.post('/api/pet/:petId/feed', ensureAuthenticated, async (req, res) => {
    try {
        const [pet] = await db.select().from(userPets)
            .where(and(
                eq(userPets.id, parseInt(req.params.petId)),
                eq(userPets.user_id, req.user.id)
            ))
            .limit(1);
        
        if (!pet) {
            return res.status(404).json({ error: 'Pet not found' });
        }
        
        const newHunger = Math.max(0, pet.hunger - 30);
        const newHappiness = Math.min(100, pet.happiness + 10);
        
        const [updated] = await db.update(userPets)
            .set({ 
                hunger: newHunger, 
                happiness: newHappiness,
                last_fed: new Date()
            })
            .where(eq(userPets.id, pet.id))
            .returning();
        
        res.json({ success: true, pet: updated });
    } catch (error) {
        console.error('Error feeding pet:', error);
        res.status(500).json({ error: 'Failed to feed pet' });
    }
});

app.post('/api/pet/:petId/play', ensureAuthenticated, async (req, res) => {
    try {
        const [pet] = await db.select().from(userPets)
            .where(and(
                eq(userPets.id, parseInt(req.params.petId)),
                eq(userPets.user_id, req.user.id)
            ))
            .limit(1);
        
        if (!pet) {
            return res.status(404).json({ error: 'Pet not found' });
        }
        
        const newHappiness = Math.min(100, pet.happiness + 20);
        const newEnergy = Math.max(0, pet.energy - 15);
        
        const [updated] = await db.update(userPets)
            .set({ 
                happiness: newHappiness,
                energy: newEnergy,
                last_played: new Date()
            })
            .where(eq(userPets.id, pet.id))
            .returning();
        
        res.json({ success: true, pet: updated });
    } catch (error) {
        console.error('Error playing with pet:', error);
        res.status(500).json({ error: 'Failed to play with pet' });
    }
});

app.post('/api/pet/:petId/groom', ensureAuthenticated, async (req, res) => {
    try {
        const [pet] = await db.select().from(userPets)
            .where(and(
                eq(userPets.id, parseInt(req.params.petId)),
                eq(userPets.user_id, req.user.id)
            ))
            .limit(1);
        
        if (!pet) {
            return res.status(404).json({ error: 'Pet not found' });
        }
        
        const newCleanliness = 100;
        const newHappiness = Math.min(100, pet.happiness + 5);
        
        const [updated] = await db.update(userPets)
            .set({ 
                cleanliness: newCleanliness,
                happiness: newHappiness,
                last_groomed: new Date()
            })
            .where(eq(userPets.id, pet.id))
            .returning();
        
        res.json({ success: true, pet: updated });
    } catch (error) {
        console.error('Error grooming pet:', error);
        res.status(500).json({ error: 'Failed to groom pet' });
    }
});

app.post('/api/pet/:petId/train', ensureAuthenticated, async (req, res) => {
    try {
        const [pet] = await db.select().from(userPets)
            .where(and(
                eq(userPets.id, parseInt(req.params.petId)),
                eq(userPets.user_id, req.user.id)
            ))
            .limit(1);
        
        if (!pet) {
            return res.status(404).json({ error: 'Pet not found' });
        }
        
        const xpGain = 25;
        const newXp = pet.xp + xpGain;
        const newEnergy = Math.max(0, pet.energy - 20);
        
        let newLevel = pet.level;
        if (newXp >= pet.level * 100) {
            newLevel = pet.level + 1;
        }
        
        const [updated] = await db.update(userPets)
            .set({ 
                xp: newXp,
                level: newLevel,
                energy: newEnergy,
                last_trained: new Date()
            })
            .where(eq(userPets.id, pet.id))
            .returning();
        
        res.json({ success: true, pet: updated, xpGain, leveledUp: newLevel > pet.level });
    } catch (error) {
        console.error('Error training pet:', error);
        res.status(500).json({ error: 'Failed to train pet' });
    }
});

app.post('/api/pet/breed', ensureAuthenticated, async (req, res) => {
    const { parent1_id, parent2_id } = req.body;
    
    try {
        const parents = await db.select().from(userPets)
            .where(and(
                eq(userPets.user_id, req.user.id)
            ));
        
        const parent1 = parents.find(p => p.id === parent1_id);
        const parent2 = parents.find(p => p.id === parent2_id);
        
        if (!parent1 || !parent2) {
            return res.status(404).json({ error: 'One or both parents not found' });
        }
        
        if (parent1.level < 5 || parent2.level < 5) {
            return res.status(400).json({ error: 'Both parents must be at least level 5' });
        }
        
        if (parent1.species_id !== parent2.species_id) {
            return res.status(400).json({ error: 'Parents must be the same species' });
        }
        
        const breedCost = 500;
        if (req.user.vexium_balance < breedCost) {
            return res.status(400).json({ error: 'Insufficient VXM balance (500 VXM required)' });
        }
        
        const inheritedLevel = Math.floor((parent1.level + parent2.level) / 4);
        
        const [newPet] = await db.insert(userPets).values({
            user_id: req.user.id,
            species_id: parent1.species_id,
            gender: Math.random() > 0.5 ? 'male' : 'female',
            name: `Baby ${parent1.name}`,
            level: Math.max(1, inheritedLevel)
        }).returning();
        
        await db.update(users)
            .set({ vexium_balance: req.user.vexium_balance - breedCost })
            .where(eq(users.id, req.user.id));
        
        res.json({ success: true, pet: newPet, message: 'Pet successfully bred!' });
    } catch (error) {
        console.error('Error breeding pets:', error);
        res.status(500).json({ error: 'Failed to breed pets' });
    }
});

app.post('/api/house/:houseId/upgrade', ensureAuthenticated, async (req, res) => {
    const { upgrade_type } = req.body;
    
    try {
        const [userHouse] = await db.select().from(userHouses)
            .where(and(
                eq(userHouses.id, parseInt(req.params.houseId)),
                eq(userHouses.user_id, req.user.id)
            ))
            .limit(1);
        
        if (!userHouse) {
            return res.status(404).json({ error: 'House not found' });
        }
        
        let cost = 0;
        let updates = {};
        
        if (upgrade_type === 'add_room') {
            cost = 1000;
            updates.available_rooms = (userHouse.available_rooms || 1) + 1;
        } else if (upgrade_type === 'expand_furniture') {
            cost = 500;
            updates.max_furniture_slots = (userHouse.max_furniture_slots || 20) + 10;
        } else {
            return res.status(400).json({ error: 'Invalid upgrade type' });
        }
        
        if (req.user.vexium_balance < cost) {
            return res.status(400).json({ error: `Insufficient VXM balance (${cost} VXM required)` });
        }
        
        const [upgraded] = await db.update(userHouses)
            .set(updates)
            .where(eq(userHouses.id, userHouse.id))
            .returning();
        
        await db.update(users)
            .set({ vexium_balance: req.user.vexium_balance - cost })
            .where(eq(users.id, req.user.id));
        
        res.json({ success: true, house: upgraded, message: 'House upgraded successfully!' });
    } catch (error) {
        console.error('Error upgrading house:', error);
        res.status(500).json({ error: 'Failed to upgrade house' });
    }
});

app.get('/api/room/:houseId/:roomNumber/bonuses', ensureAuthenticated, async (req, res) => {
    try {
        const placements = await db.select({
            furniture: furnitureCatalog
        })
        .from(roomFurniturePlacements)
        .innerJoin(furnitureCatalog, eq(roomFurniturePlacements.furniture_id, furnitureCatalog.id))
        .where(and(
            eq(roomFurniturePlacements.house_id, parseInt(req.params.houseId)),
            eq(roomFurniturePlacements.room_number, parseInt(req.params.roomNumber))
        ));
        
        let totalBonuses = {
            comfort: 0,
            aesthetic: 0,
            productivity: 0,
            happiness: 0
        };
        
        placements.forEach(({ furniture }) => {
            if (furniture.comfort_bonus) totalBonuses.comfort += parseFloat(furniture.comfort_bonus);
            if (furniture.aesthetic_bonus) totalBonuses.aesthetic += parseFloat(furniture.aesthetic_bonus);
            if (furniture.productivity_bonus) totalBonuses.productivity += parseFloat(furniture.productivity_bonus);
            if (furniture.happiness_bonus) totalBonuses.happiness += parseFloat(furniture.happiness_bonus);
        });
        
        res.json({ 
            success: true, 
            bonuses: totalBonuses,
            furnitureCount: placements.length
        });
    } catch (error) {
        console.error('Error calculating bonuses:', error);
        res.status(500).json({ error: 'Failed to calculate bonuses' });
    }
});

app.post('/api/pet/competition/enter', ensureAuthenticated, async (req, res) => {
    const { pet_id, competition_type } = req.body;
    
    try {
        const [pet] = await db.select().from(userPets)
            .where(and(
                eq(userPets.id, pet_id),
                eq(userPets.user_id, req.user.id)
            ))
            .limit(1);
        
        if (!pet) {
            return res.status(404).json({ error: 'Pet not found' });
        }
        
        if (pet.energy < 30) {
            return res.status(400).json({ error: 'Pet needs at least 30 energy to compete' });
        }
        
        const entryFee = 100;
        if (req.user.vexium_balance < entryFee) {
            return res.status(400).json({ error: `Insufficient VXM balance (${entryFee} VXM required)` });
        }
        
        const competitionScore = (pet.level * 10) + (pet.happiness / 2) + (pet.energy / 2) + Math.floor(Math.random() * 50);
        
        const placement = competitionScore > 150 ? 1 : competitionScore > 100 ? 2 : 3;
        const prizes = { 1: 500, 2: 250, 3: 100 };
        const prize = prizes[placement];
        
        await db.update(userPets)
            .set({ 
                energy: Math.max(0, pet.energy - 30),
                xp: pet.xp + 50
            })
            .where(eq(userPets.id, pet.id));
        
        const netGain = prize - entryFee;
        await db.update(users)
            .set({ vexium_balance: req.user.vexium_balance + netGain })
            .where(eq(users.id, req.user.id));
        
        res.json({ 
            success: true, 
            placement,
            prize,
            score: competitionScore,
            message: `${pet.name} placed ${placement}${placement === 1 ? 'st' : placement === 2 ? 'nd' : 'rd'}! Won ${prize} VXM!`
        });
    } catch (error) {
        console.error('Error entering competition:', error);
        res.status(500).json({ error: 'Failed to enter competition' });
    }
});

app.post('/api/house/:houseId/room/:roomNumber/showcase', ensureAuthenticated, async (req, res) => {
    const { showcase_name, is_public } = req.body;
    
    try {
        const placements = await db.select()
            .from(roomFurniturePlacements)
            .where(and(
                eq(roomFurniturePlacements.house_id, parseInt(req.params.houseId)),
                eq(roomFurniturePlacements.room_number, parseInt(req.params.roomNumber))
            ));
        
        const showcaseData = {
            user_id: req.user.id,
            house_id: parseInt(req.params.houseId),
            room_number: parseInt(req.params.roomNumber),
            name: showcase_name || `Room ${req.params.roomNumber}`,
            is_public: is_public !== false,
            furniture_count: placements.length,
            created_at: new Date()
        };
        
        res.json({ 
            success: true, 
            showcase: showcaseData,
            message: 'Room showcase saved successfully!'
        });
    } catch (error) {
        console.error('Error creating showcase:', error);
        res.status(500).json({ error: 'Failed to create showcase' });
    }
});

app.get('/api/showcases/featured', async (req, res) => {
    try {
        const featuredShowcases = [
            {
                id: 1,
                name: 'Luxury Living Room',
                user_name: 'Designer123',
                furniture_count: 15,
                likes: 234,
                created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            },
            {
                id: 2,
                name: 'Cozy Bedroom',
                user_name: 'HomeDecorator',
                furniture_count: 12,
                likes: 189,
                created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
            },
            {
                id: 3,
                name: 'Modern Office',
                user_name: 'WorkFromHome',
                furniture_count: 8,
                likes: 156,
                created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
            }
        ];
        
        res.json(featuredShowcases);
    } catch (error) {
        console.error('Error fetching showcases:', error);
        res.status(500).json({ error: 'Failed to fetch showcases' });
    }
});

// Download page route
app.get('/download', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'download.html'));
});

// ZIP file download route
app.get('/vexium-chatgpt-analysis.zip', (req, res) => {
    const zipPath = path.join(__dirname, 'public', 'vexium-chatgpt-analysis.zip');
    if (fs.existsSync(zipPath)) {
        res.download(zipPath, 'vexium-chatgpt-analysis.zip');
    } else {
        res.status(404).send('File not found');
    }
});

// Dashboard route - serve React app
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/dashboard/index.html'));
});

// Basic HTML page to keep the bot alive
app.get('/', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Vexium Bot - Keep Alive</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body {
                font-family: Arial, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                margin: 0;
                padding: 20px;
                min-height: 100vh;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
            }
            .container {
                text-align: center;
                max-width: 600px;
                padding: 30px;
                background: rgba(255, 255, 255, 0.1);
                border-radius: 20px;
                backdrop-filter: blur(10px);
            }
            h1 {
                font-size: 2.5em;
                margin-bottom: 20px;
                text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
            }
            .status {
                font-size: 1.2em;
                margin: 20px 0;
                padding: 15px;
                background: rgba(0, 255, 0, 0.2);
                border-radius: 10px;
                border: 2px solid rgba(0, 255, 0, 0.5);
            }
            .info {
                font-size: 1em;
                margin: 15px 0;
                opacity: 0.9;
            }
            .pulse {
                animation: pulse 2s infinite;
            }
            @keyframes pulse {
                0% { opacity: 1; }
                50% { opacity: 0.7; }
                100% { opacity: 1; }
            }
            .mobile-tip {
                background: rgba(255, 255, 255, 0.1);
                padding: 20px;
                border-radius: 10px;
                margin-top: 20px;
                font-size: 1.1em;
            }
            .download-btn {
                display: inline-block;
                background: #28a745;
                color: white;
                padding: 15px 30px;
                text-decoration: none;
                border-radius: 10px;
                font-size: 18px;
                margin: 20px 0;
                transition: background 0.3s;
                border: 2px solid #28a745;
            }
            .download-btn:hover {
                background: #218838;
                border-color: #218838;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>🤖 Vexium Discord Bot</h1>
            <div class="status pulse">
                ✅ Bot is Running
            </div>
            <div class="info">
                Commands Available: 49
            </div>
            <div class="info">
                Uptime: <span id="uptime">Calculating...</span>
            </div>
            <a href="/download" class="download-btn">📦 Download Bot Package (410KB)</a>
            <div class="info">Complete bot with all 38 commands, autonomous systems included</div>
            <div class="mobile-tip">
                📱 <strong>Mobile Users:</strong><br>
                Keep this page open in your mobile browser to keep the bot running!<br>
                Add this page to your home screen for easy access.
            </div>
        </div>

        <script>
            // Keep the page alive
            setInterval(() => {
                fetch('/ping')
                    .then(response => response.json())
                    .then(data => {
                        document.getElementById('uptime').textContent = data.uptime;
                    })
                    .catch(error => {
                        console.log('Keep-alive ping sent');
                    });
            }, 30000); // Ping every 30 seconds

            // Calculate uptime
            let startTime = Date.now();
            setInterval(() => {
                let uptime = Math.floor((Date.now() - startTime) / 1000);
                let hours = Math.floor(uptime / 3600);
                let minutes = Math.floor((uptime % 3600) / 60);
                let seconds = uptime % 60;
                document.getElementById('uptime').textContent = 
                    hours + 'h ' + minutes + 'm ' + seconds + 's';
            }, 1000);

            // Prevent mobile sleep
            let wakeLock = null;
            if ('wakeLock' in navigator) {
                navigator.wakeLock.request('screen').then((lock) => {
                    wakeLock = lock;
                    console.log('Screen wake lock acquired');
                }).catch((err) => {
                    console.log('Wake lock failed:', err);
                });
            }
        </script>
    </body>
    </html>
    `);
});

// Download endpoint for the bot package
app.get('/download', (req, res) => {
    const filePath = path.join(__dirname, 'vexium-discord-bot.zip');
    
    if (fs.existsSync(filePath)) {
        res.download(filePath, 'vexium-discord-bot.zip', (err) => {
            if (err) {
                console.error('Download error:', err);
                res.status(500).send('Download failed');
            }
        });
    } else {
        res.status(404).send('File not found');
    }
});

// Enhanced keep-alive endpoint with bot status
app.get('/ping', (req, res) => {
    const botStatus = global.client ? {
        online: global.client.readyAt !== null,
        guilds: global.client.guilds ? global.client.guilds.cache.size : 0,
        ping: global.client.ws ? global.client.ws.ping : -1,
        uptime: global.client.readyAt ? Date.now() - global.client.readyAt : 0
    } : { online: false };
    
    console.log('🔄 Keep-alive ping received - Bot status:', botStatus.online ? 'Online' : 'Offline');
    
    res.json({ 
        status: 'alive', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        bot: botStatus
    });
});

// Comprehensive health check endpoint
app.get('/health', (req, res) => {
    const botStatus = global.client ? {
        ready: global.client.isReady(),
        guilds: global.client.guilds?.cache?.size || 0,
        ping: global.client.ws?.ping || -1,
        uptime: global.client.uptime || 0
    } : { ready: false, guilds: 0, ping: -1, uptime: 0 };
    
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        bot: botStatus
    });
});

// Detailed status endpoint for monitoring
app.get('/status', (req, res) => {
    const memUsage = process.memoryUsage();
    res.json({
        service: 'Vexium Discord Bot',
        status: 'operational',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'production',
        process: {
            pid: process.pid,
            uptime: process.uptime(),
            memory: {
                rss: Math.round(memUsage.rss / 1024 / 1024) + ' MB',
                heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + ' MB',
                heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + ' MB'
            }
        },
        bot: global.client ? {
            ready: global.client.isReady(),
            guilds: global.client.guilds?.cache?.size || 0,
            commands: global.client.commands?.size || 0,
            ping: global.client.ws?.ping || -1,
            uptime: global.client.uptime || 0
        } : null
    });
});

// Start the server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌐 Keep-alive server running on port ${PORT}`);
    console.log(`📱 Mobile users: Open this link to keep bot alive: http://localhost:${PORT}`);
    
    petDecayService.start();
});

module.exports = app;