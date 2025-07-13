const { Client, GatewayIntentBits, Collection } = require('discord.js');
const { readdirSync } = require('fs');
const { join } = require('path');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages
    ]
});

// Initialize collections
client.commands = new Collection();
client.cooldowns = new Collection();
client.userSessions = new Collection();
client.linkingSessions = new Collection();
client.deletionSessions = new Collection();

// Set bot prefix
client.prefix = ',';

// Load commands
const commandFiles = readdirSync('./commands').filter(file => file.endsWith('.js'));
for (const file of commandFiles) {
    const command = require(`./commands/${file}`);
    client.commands.set(command.data.name, command);
}

// Load events
const eventFiles = readdirSync('./events').filter(file => file.endsWith('.js'));
for (const file of eventFiles) {
    const event = require(`./events/${file}`);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
    } else {
        client.on(event.name, (...args) => event.execute(...args));
    }
}

// Initialize NFT Handler
const NFTHandler = require('./handlers/nftHandler');
client.nftHandler = new NFTHandler(client);

// Initialize Price Service
const PriceService = require('./services/priceService');
client.priceService = new PriceService();

// Initialize Token Manager
const TokenManager = require('./utils/tokenManager');
client.tokenManager = new TokenManager(client);

// Initialize Custom Emoji Manager
const CustomEmojiManager = require('./utils/customEmojis');
client.customEmojis = new CustomEmojiManager();

// Initialize Emoji Manager
const EmojiManager = require('./utils/emojiManager');
client.emojiManager = new EmojiManager(client);

// Initialize Micro-Interaction Manager
const MicroInteractionManager = require('./utils/microInteractions');
client.microInteractionManager = new MicroInteractionManager(client);

// Initialize Skeleton Loader
const SkeletonLoader = require('./utils/skeletonLoader');
client.skeletonLoader = new SkeletonLoader();

// Initialize Onboarding Service
const OnboardingService = require('./services/onboardingService');
client.onboardingService = new OnboardingService(client);

// Initialize Progression Service
const ProgressionService = require('./services/progressionService');
client.progressionService = new ProgressionService(client);

// Initialize Sound Effects System
const SoundEffects = require('./utils/soundEffects');
client.soundEffects = new SoundEffects();

// Initialize Animation Manager
const AnimationManager = require('./utils/animations');
client.animationManager = new AnimationManager();

// Initialize Sparkle Effects System
const SparkleEffects = require('./utils/sparkleEffects');
client.sparkleEffects = new SparkleEffects(client.emojiManager);

// Initialize Interest Service
const InterestService = require('./services/interestService');
client.interestService = new InterestService(client);

// Start interest processing after bot is ready
client.once('ready', () => {
    // Start automatic interest processing
    client.interestService.startInterestProcessing();
});

// Enhanced error handling for bot stability
process.on('unhandledRejection', error => {
    console.error('Unhandled promise rejection:', error);
    // Don't exit, just log the error
});

process.on('uncaughtException', error => {
    console.error('Uncaught exception:', error);
    // Don't exit immediately, give bot a chance to recover
    setTimeout(() => {
        process.exit(1);
    }, 5000);
});

// Keep-alive mechanism (logs every 10 minutes)
setInterval(() => {
    console.log('🤖 Bot keep-alive: Still running with', client.guilds.cache.size, 'servers');
}, 600000);

// Start the web server for mobile keep-alive
const server = require('./server');

// Login
client.login(process.env.DISCORD_TOKEN);

module.exports = client;
