# Vexium Housing & Pets System v2.0
## Superior Implementation vs. Tatsu Bot

---

## 🎯 EXECUTIVE SUMMARY

This document outlines Vexium's advanced housing and pet system, designed to surpass Tatsu bot's implementation with:
- **Visual-first design**: Every item has hosted image URLs
- **Free-form placement**: Grid-based coordinates (not slot-limited)
- **Deep integration**: Furniture/pets provide vitality bonuses, XP multipliers, passive income
- **Web dashboard**: Visual drag-and-drop customization
- **Advanced features**: Pet breeding, evolution, furniture crafting, room themes

---

## 📊 TATSU vs VEXIUM COMPARISON

| Feature | Tatsu | Vexium v2.0 |
|---------|-------|-------------|
| **Houses** | 6 types, 1-4 rooms | 12 types, 1-8 rooms, custom layouts |
| **Furniture Items** | 1,000+ | 2,000+ with categories |
| **Placement** | 9 fixed slots/room | Free-form 16x16 grid per room |
| **Visual Assets** | In-bot renders only | Hosted image URLs + web dashboard |
| **Pet Species** | 110+ | 200+ with evolution chains |
| **Pet Attributes** | 4 (fullness, affection, dirtiness, fatigue) | 5 (hunger, happiness, health, energy, cleanliness) |
| **Furniture Effects** | Cosmetic only | Stat bonuses, passive income, XP boosts |
| **Customization** | Wallpaper/flooring | Wallpaper/flooring/lighting/themes/sound |
| **Trading** | Basic item trading | Advanced marketplace with auctions |
| **Breeding** | Not available | Full breeding system with genetics |
| **Web Dashboard** | Basic view only | Full drag-and-drop editor |

---

## 🏗️ SYSTEM ARCHITECTURE

### **1. HOUSING SYSTEM**

#### **House Types (12 Total)**

**Starter Tier ($0 - $100)**
1. **Studio Apartment** - FREE - 1 room, 8x8 grid
2. **One Bedroom Apartment** - $50 - 2 rooms, 10x10 grid
3. **Loft Apartment** - $100 - 2 rooms, 12x12 grid

**Mid Tier ($200 - $800)**
4. **Two Bedroom Apartment** - $200 - 3 rooms, 12x12 grid
5. **Townhouse** - $400 - 4 rooms, 14x14 grid
6. **Duplex** - $600 - 5 rooms, 14x14 grid
7. **Suburban Home** - $800 - 5 rooms, 16x16 grid

**Premium Tier ($1,500 - $5,000)**
8. **Luxury Condo** - $1,500 - 6 rooms, 16x16 grid
9. **Beach House** - $2,500 - 6 rooms, 16x16 grid + outdoor
10. **Villa** - $3,500 - 7 rooms, 16x16 grid + pool

**Ultra Tier ($8,000+)**
11. **Mansion** - $8,000 - 8 rooms, 20x20 grid + grounds
12. **Estate** - $15,000 - 10 rooms, 24x24 grid + multiple outdoor areas

#### **Room Types**

Each house has customizable room purposes:
- **Living Room**: +5% social XP, furniture displays
- **Bedroom**: +10% sleep vitality regeneration
- **Kitchen**: -20% food consumption costs
- **Bathroom**: +8% hygiene vitality regeneration
- **Home Office**: +15% work command payouts
- **Game Room**: +10% entertainment value
- **Gym**: +12% energy regeneration
- **Outdoor/Patio**: +5% mental health regeneration
- **Pet Room**: +20% pet happiness, reduces care frequency
- **Storage**: Increase furniture inventory capacity

#### **Furniture Catalog (2,000+ Items)**

**Categories:**
1. **Flooring** (200+ types)
   - Hardwood (Oak, Walnut, Cherry, Bamboo, Teak)
   - Tile (Ceramic, Marble, Granite, Mosaic)
   - Carpet (Shag, Berber, Plush, Persian Rugs)
   - Specialty (Heated floors, Glass panels, LED)
   
2. **Wallpaper** (300+ types)
   - Solid colors (500 variations)
   - Patterns (Geometric, Floral, Abstract)
   - Textures (Brick, Wood paneling, Stone)
   - Animated (Moving clouds, Rain, Stars)

3. **Wall Furniture** (400+ items)
   - Shelves, Paintings, Mirrors, Clocks
   - TVs (32", 50", 75", 100" 8K)
   - Wall-mounted aquariums
   - Interactive displays

4. **Floor Furniture** (800+ items)
   - Tables (Coffee, Dining, Desk, End tables)
   - Seating (Sofas, Chairs, Recliners, Bean bags)
   - Storage (Dressers, Cabinets, Bookshelves)
   - Electronics (Gaming consoles, PCs, Sound systems)
   - Appliances (Fridges, Stoves, Dishwashers)
   - Beds (Twin, Queen, King, California King, Canopy)

5. **Lighting** (200+ items)
   - Ceiling (Chandeliers, Track lighting, Fans)
   - Floor lamps, Table lamps, String lights
   - RGB smart lights with color customization
   - Natural (Skylights, Windows with views)

6. **Decorations** (400+ items)
   - Plants (Ferns, Succulents, Trees, Flowers)
   - Statues, Sculptures, Collectibles
   - Holiday/Seasonal items
   - Pet accessories (Beds, Toys, Feeders)

**Furniture Attributes:**
```javascript
{
  id: "furniture_001",
  name: "Premium Oak Hardwood Flooring",
  category: "flooring",
  subcategory: "hardwood",
  imageUrl: "https://vexium.gg/assets/furniture/flooring/oak_premium.png",
  price: 150,  // USD
  vxmPrice: 150000,  // Auto-calculated
  description: "Beautiful premium oak with natural grain patterns",
  size: "full_room",  // or 1x1, 2x1, 2x2, 3x2, etc.
  rotation: false,  // Can't rotate flooring
  rarity: "uncommon",  // common, uncommon, rare, epic, legendary
  bonuses: {
    vitalityRegen: { sleep: 2 },  // +2% sleep regen
    xpBoost: 1.05,  // +5% XP in this room
    resaleValue: 0.8  // Sells for 80% of purchase price
  },
  tradeable: true,
  craftable: false,
  requiredLevel: 10
}
```

#### **Placement System**

**Grid-Based Free-Form:**
- Each room has configurable grid (8x8 to 24x24 depending on house)
- Furniture placed at X,Y coordinates
- Collision detection prevents overlap
- Rotation support (0°, 90°, 180°, 270°)
- Layering system (floor → furniture → wall → ceiling)

**Visual Rendering:**
```javascript
// Room layout stored as:
{
  roomId: "room_001",
  userId: 123,
  houseId: 456,
  roomType: "living_room",
  gridSize: { width: 16, height: 16 },
  flooring: "furniture_001",
  wallpaper: "furniture_305",
  lighting: "furniture_702",
  furniture: [
    {
      furnitureId: "furniture_450",  // Gaming sofa
      position: { x: 4, y: 8 },
      rotation: 180,
      layer: 1
    },
    {
      furnitureId: "furniture_523",  // 75" 8K TV
      position: { x: 4, y: 4 },
      rotation: 0,
      layer: 2
    }
  ],
  theme: "modern_gaming",
  backgroundMusic: "lofi_beats"
}
```

---

### **2. PET SYSTEM**

#### **Pet Species (200+)**

**Categories:**
1. **Dogs** (50 breeds)
   - Small: Chihuahua, Pomeranian, Yorkshire Terrier
   - Medium: Beagle, Corgi, Shiba Inu
   - Large: Golden Retriever, German Shepherd, Husky
   - Giant: Great Dane, Mastiff, Saint Bernard

2. **Cats** (40 breeds)
   - Domestic: Tabby, Calico, Tuxedo
   - Purebred: Persian, Siamese, Maine Coon, Bengal
   - Exotic: Savannah, Sphynx, Scottish Fold

3. **Birds** (30 species)
   - Small: Parakeet, Canary, Finch
   - Medium: Cockatiel, Lovebird, Conure
   - Large: Macaw, Cockatoo, African Grey

4. **Reptiles** (25 species)
   - Lizards: Bearded Dragon, Gecko, Iguana
   - Snakes: Ball Python, Corn Snake, Boa
   - Turtles: Red-Eared Slider, Box Turtle

5. **Aquatic** (30 species)
   - Freshwater Fish: Betta, Goldfish, Guppy
   - Saltwater Fish: Clownfish, Tang, Angelfish
   - Exotic: Axolotl, Jellyfish, Seahorse

6. **Exotics** (25 species)
   - Mammals: Ferret, Hedgehog, Sugar Glider
   - Fantasy: Dragon (rare), Phoenix (legendary), Unicorn

**Pet Attributes System:**

```javascript
{
  petId: "pet_12345",
  userId: 123,
  speciesId: "dog_golden_retriever",
  name: "Buddy",
  nickname: "Golden Boy",
  level: 15,
  experience: 3500,
  rarity: "uncommon",  // common, uncommon, rare, epic, legendary, mythic
  gender: "male",
  age: 180,  // Days since adoption
  attributes: {
    hunger: 75,      // 0-100, decreases 2/hour
    happiness: 90,   // 0-100, decreases 1/hour
    health: 100,     // 0-100, decreases with neglect
    energy: 60,      // 0-100, used for activities
    cleanliness: 85  // 0-100, decreases 3/hour
  },
  genetics: {
    coat: "golden",
    eyeColor: "brown",
    size: "large",
    temperament: "friendly",
    intelligence: 8,  // 1-10
    loyalty: 9        // 1-10
  },
  cosmetics: {
    collar: "diamond_collar",
    accessory: "sunglasses",
    outfit: "sweater_red"
  },
  abilities: ["fetch", "sit", "roll_over", "play_dead"],
  imageUrl: "https://vexium.gg/assets/pets/dog_golden_retriever_male.png",
  bonuses: {
    vitalityDecay: { mental: -15 },  // Reduces mental decay by 15%
    xpBoost: 1.08,  // +8% XP boost when active
    workPayout: 1.05  // +5% work earnings
  },
  evolvesTo: "dog_golden_retriever_adult",  // Evolution chain
  evolvesAtLevel: 25,
  breedable: true,
  tradeable: false,  // Becomes untradeable after naming
  adoptedAt: "2025-10-19T00:00:00Z",
  lastFed: "2025-10-19T10:30:00Z",
  lastPlayed: "2025-10-19T09:15:00Z",
  lastGroomed: "2025-10-19T08:00:00Z"
}
```

#### **Pet Activities**

**Care Actions:**
1. **Feed** - Costs 50 VXM, +20 hunger, -10 energy
2. **Play** - Costs 20 energy, +15 happiness, +10 XP
3. **Groom** - Costs 30 VXM, +25 cleanliness, +5 happiness
4. **Rest** - Pet sleeps, +30 energy, +10 health over 2 hours
5. **Visit Vet** - Costs 200 VXM, restore full health

**Earning Activities:**
1. **Walk** - Costs 15 energy, earn 100-500 VXM, find items, +15 XP
2. **Train** - Costs 20 energy, +30 XP, unlock abilities
3. **Perform Tricks** - Costs 10 energy, earn 200-800 VXM
4. **Compete** - Costs 30 energy, prize pools, leaderboard rewards
5. **Work** - Costs 25 energy/hour, passive income based on pet level

**Social Activities:**
1. **Visit Friends** - View other users' pets
2. **Playdate** - Both pets gain happiness
3. **Breeding** - Create offspring with genetics

#### **Breeding System**

**Requirements:**
- Both pets must be level 20+
- Same species (Dog + Dog, Cat + Cat, etc.)
- Different genders OR breeding potion ($500)
- Costs 5,000 VXM per breeding
- 48-hour gestation period

**Offspring Genetics:**
- Inherits traits from both parents
- 10% chance of rare mutation (color, pattern, size)
- 1% chance of legendary trait
- Stats calculated from parent averages + randomness

**Example:**
```
Parent 1: Golden Retriever (Male, Intelligence 8, Loyalty 9)
Parent 2: Golden Retriever (Female, Intelligence 7, Loyalty 10)
Offspring: Golden Retriever (Intelligence 7-9, Loyalty 9-10, 10% chance golden_glow coat)
```

---

## 🗄️ DATABASE SCHEMA

### **Housing Tables**

```typescript
// Houses available for purchase
export const houses = pgTable('houses', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  tier: varchar('tier', { length: 20 }),  // starter, mid, premium, ultra
  price: decimal('price', { precision: 10, scale: 2 }),
  rooms: integer('rooms').default(1),
  gridSize: integer('grid_size').default(16),
  imageUrl: text('image_url'),
  description: text('description'),
  requiredLevel: integer('required_level').default(1),
  unlockable: boolean('unlockable').default(true)
});

// User-owned houses
export const userHouses = pgTable('user_houses', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  houseId: integer('house_id').references(() => houses.id).notNull(),
  isActive: boolean('is_active').default(true),
  purchasedAt: timestamp('purchased_at').defaultNow()
});

// Individual rooms in user houses
export const userRooms = pgTable('user_rooms', {
  id: serial('id').primaryKey(),
  userHouseId: integer('user_house_id').references(() => userHouses.id).notNull(),
  roomNumber: integer('room_number').notNull(),
  roomType: varchar('room_type', { length: 50 }).default('living_room'),
  flooringId: integer('flooring_id').references(() => furnitureCatalog.id),
  wallpaperId: integer('wallpaper_id').references(() => furnitureCatalog.id),
  lightingId: integer('lighting_id').references(() => furnitureCatalog.id),
  theme: varchar('theme', { length: 50 }),
  gridWidth: integer('grid_width').default(16),
  gridHeight: integer('grid_height').default(16)
});

// Furniture catalog (all available items)
export const furnitureCatalog = pgTable('furniture_catalog', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 200 }).notNull(),
  category: varchar('category', { length: 50 }).notNull(),
  subcategory: varchar('subcategory', { length: 50 }),
  imageUrl: text('image_url').notNull(),
  thumbnailUrl: text('thumbnail_url'),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  size: varchar('size', { length: 20 }),  // 1x1, 2x1, 2x2, full_room
  canRotate: boolean('can_rotate').default(true),
  rarity: varchar('rarity', { length: 20 }).default('common'),
  bonuses: jsonb('bonuses'),  // { vitalityRegen: {}, xpBoost: 1.0 }
  description: text('description'),
  tradeable: boolean('tradeable').default(true),
  craftable: boolean('craftable').default(false),
  requiredLevel: integer('required_level').default(1),
  stock: integer('stock'),  // null = unlimited
  tags: jsonb('tags')  // ["modern", "wooden", "luxury"]
});

// User furniture inventory
export const userFurnitureInventory = pgTable('user_furniture_inventory', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  furnitureId: integer('furniture_id').references(() => furnitureCatalog.id).notNull(),
  quantity: integer('quantity').default(1),
  acquiredAt: timestamp('acquired_at').defaultNow(),
  source: varchar('source', { length: 50 })  // purchase, gift, event, craft
});

// Placed furniture in rooms
export const roomFurniturePlacements = pgTable('room_furniture_placements', {
  id: serial('id').primaryKey(),
  userRoomId: integer('user_room_id').references(() => userRooms.id).notNull(),
  inventoryItemId: integer('inventory_item_id').references(() => userFurnitureInventory.id).notNull(),
  positionX: integer('position_x').notNull(),
  positionY: integer('position_y').notNull(),
  rotation: integer('rotation').default(0),  // 0, 90, 180, 270
  layer: integer('layer').default(1),
  placedAt: timestamp('placed_at').defaultNow()
});
```

### **Pet System Tables**

```typescript
// Pet species catalog
export const petSpecies = pgTable('pet_species', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  category: varchar('category', { length: 50 }).notNull(),
  subcategory: varchar('subcategory', { length: 50 }),
  rarity: varchar('rarity', { length: 20 }).default('common'),
  basePrice: decimal('base_price', { precision: 10, scale: 2 }).notNull(),
  imageUrlMale: text('image_url_male'),
  imageUrlFemale: text('image_url_female'),
  description: text('description'),
  baseBonuses: jsonb('base_bonuses'),
  evolvesTo: integer('evolves_to').references(() => petSpecies.id),
  evolvesAtLevel: integer('evolves_at_level'),
  breedable: boolean('breedable').default(true),
  requiredLevel: integer('required_level').default(1)
});

// User-owned pets
export const userPets = pgTable('user_pets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  speciesId: integer('species_id').references(() => petSpecies.id).notNull(),
  name: varchar('name', { length: 50 }),
  nickname: varchar('nickname', { length: 50 }),
  gender: varchar('gender', { length: 10 }),
  level: integer('level').default(1),
  experience: integer('experience').default(0),
  age: integer('age').default(0),  // Days
  
  // Attributes (0-100)
  hunger: integer('hunger').default(100),
  happiness: integer('happiness').default(100),
  health: integer('health').default(100),
  energy: integer('energy').default(100),
  cleanliness: integer('cleanliness').default(100),
  
  // Genetics
  genetics: jsonb('genetics'),
  
  // Equipment
  collarId: integer('collar_id'),
  accessoryId: integer('accessory_id'),
  outfitId: integer('outfit_id'),
  
  // Abilities
  abilities: jsonb('abilities'),
  
  // Status
  isActive: boolean('is_active').default(false),
  isEgg: boolean('is_egg').default(false),
  tradeable: boolean('tradeable').default(true),
  
  // Timestamps
  adoptedAt: timestamp('adopted_at').defaultNow(),
  lastFed: timestamp('last_fed').defaultNow(),
  lastPlayed: timestamp('last_played'),
  lastGroomed: timestamp('last_groomed'),
  lastDecay: timestamp('last_decay').defaultNow(),
  
  // Parent tracking for breeding
  parent1Id: integer('parent1_id').references(() => userPets.id),
  parent2Id: integer('parent2_id').references(() => userPets.id)
});

// Pet inventory (food, toys, accessories)
export const petInventory = pgTable('pet_inventory', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  category: varchar('category', { length: 50 }).notNull(),
  imageUrl: text('image_url'),
  effect: jsonb('effect'),  // { hunger: +20, happiness: +10 }
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  description: text('description')
});

// User pet item inventory
export const userPetInventory = pgTable('user_pet_inventory', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id).notNull(),
  itemId: integer('item_id').references(() => petInventory.id).notNull(),
  quantity: integer('quantity').default(1),
  acquiredAt: timestamp('acquired_at').defaultNow()
});

// Pet activity log
export const petActivities = pgTable('pet_activities', {
  id: serial('id').primaryKey(),
  petId: integer('pet_id').references(() => userPets.id).notNull(),
  activityType: varchar('activity_type', { length: 50 }).notNull(),
  result: jsonb('result'),  // { xpGained: 15, itemsFound: [] }
  timestamp: timestamp('timestamp').defaultNow()
});
```

---

## 🎨 VISUAL ASSET SYSTEM

### **Image Hosting Architecture**

```
https://vexium.gg/
├── assets/
│   ├── furniture/
│   │   ├── flooring/
│   │   │   ├── oak_premium.png
│   │   │   ├── marble_white.png
│   │   │   └── ...
│   │   ├── wallpaper/
│   │   ├── wall_furniture/
│   │   ├── floor_furniture/
│   │   └── lighting/
│   └── pets/
│       ├── dogs/
│       │   ├── golden_retriever_male.png
│       │   ├── golden_retriever_female.png
│       │   └── ...
│       ├── cats/
│       ├── birds/
│       └── ...
```

### **Image Specifications**

**Furniture Images:**
- Format: PNG with transparency
- Size: 512x512px (thumbnails: 128x128px)
- Style: Isometric 3D or flat design
- Naming: `{category}_{subcategory}_{name}.png`

**Pet Images:**
- Format: PNG with transparency
- Size: 1024x1024px
- Multiple views: front, side, sitting, playing
- Naming: `{species}_{gender}_{variant}.png`

**Room Renders:**
- Format: PNG or WebP
- Size: 1920x1080px
- Dynamically generated from furniture placements
- Cached for performance

---

## 🌐 WEB DASHBOARD

### **Features**

1. **House Customization**
   - Visual drag-and-drop furniture placement
   - Real-time room preview
   - Wallpaper/flooring color picker
   - Lighting adjustment
   - Save/load room templates

2. **Pet Management**
   - View all pets with stats
   - Feed/play/groom with one click
   - Breeding interface with genetics preview
   - Training progress tracker
   - Activity history chart

3. **Marketplace**
   - Browse furniture catalog with filters
   - Pet adoption center
   - User-to-user trading
   - Auction house

4. **Showcase Gallery**
   - Share house screenshots
   - Vote on best designs
   - Featured rooms of the week
   - Design competitions

### **Tech Stack**

- **Frontend**: React + TypeScript + TailwindCSS
- **3D Rendering**: Three.js for isometric room views
- **State Management**: Zustand
- **API**: Next.js API routes → Discord bot backend
- **Authentication**: Discord OAuth

---

## 🔗 DISCORD BOT COMMANDS

### Housing Commands

```
/housing browse          - View available houses
/housing buy <house>     - Purchase a house
/housing upgrade        - Upgrade to bigger house
/housing showcase       - Display your house
/housing visit @user    - Visit another user's house
/housing room <number>  - Select room to customize
/housing place <item>   - Place furniture (guided UI)
/housing remove <slot>  - Remove furniture
/housing inventory      - View owned furniture
/housing shop           - Browse furniture catalog
/housing theme <theme>  - Apply room theme preset
/housing export         - Get shareable link to web dashboard
```

### Pet Commands

```
/pets adopt <species>    - Adopt a new pet
/pets list              - View all owned pets
/pets select <name>     - Set active pet
/pets status            - Check active pet stats
/pets feed <food>       - Feed your pet
/pets play              - Play with your pet
/pets groom             - Groom your pet
/pets walk              - Take pet on a walk (earn VXM)
/pets train             - Train pet (earn XP)
/pets breed @user       - Breed with another user's pet
/pets showcase          - Display pet card
/pets inventory         - View pet items
/pets shop              - Browse pet items
/pets abilities         - View pet abilities
/pets rename <name>     - Rename your pet
```

---

## 💰 ECONOMY INTEGRATION

### Pricing Strategy

**Houses:** $50 - $15,000 (same as real estate)
**Furniture:** $5 - $500 per item
**Pets:** $20 - $2,000 depending on rarity
**Pet Items:** $2 - $100

### Earning Opportunities

1. **Pet Walking**: 100-500 VXM per walk
2. **Pet Competitions**: 1,000-10,000 VXM prizes
3. **Furniture Resale**: 60-80% of purchase price
4. **Pet Breeding**: Sell offspring 150-300% of adoption price
5. **House Showcases**: Win 5,000 VXM weekly competitions

---

## 🎮 PROGRESSION & UNLOCKS

**Level 1-10:** Access to starter furniture, common pets
**Level 11-25:** Uncommon furniture, mid-tier houses, rare pets
**Level 26-50:** Rare furniture, premium houses, epic pets
**Level 51-75:** Epic furniture, ultra houses, legendary pets
**Level 76-100:** Legendary furniture, estates, mythic pets

---

## 📈 IMPLEMENTATION PHASES

**Phase 1 (Current):** Database schema + basic commands
**Phase 2:** Furniture catalog (500 items) + placement system
**Phase 3:** Pet system (100 species) + care mechanics
**Phase 4:** Breeding system + evolution
**Phase 5:** Web dashboard MVP
**Phase 6:** Advanced features (themes, contests, social)
**Phase 7:** Full 2,000 furniture items + 200 pets

---

**Status:** Architecture complete, ready for implementation
**Author:** Vexium Development Team
**Last Updated:** October 19, 2025
