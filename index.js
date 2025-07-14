const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages
    ],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction]
});

// Initialize collections
client.commands = new Collection();
client.cooldowns = new Collection();
client.userSessions = new Collection();
client.linkingSessions = new Collection();
client.deletionSessions = new Collection();

// Set bot prefix
client.prefix = ',';

// Load Slash Commands from /commands/
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const command = require(`./commands/${file}`);
    if (command.data && command.execute) {
        client.commands.set(command.data.name, command);
    }
}

// Load events
const eventFiles = fs.readdirSync('./events').filter(file => file.endsWith('.js'));
for (const file of eventFiles) {
    const event = require(`./events/${file}`);
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
    } else {
        client.on(event.name, (...args) => event.execute(...args));
    }
}

// Handle Slash Command Execution with Auto-Fixer Integration
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    // Track command execution with auto-fixer
    if (client.autoFixer) {
        client.autoFixer.trackCommandExecution(interaction);
    }

    try {
        await command.execute(interaction);
        
        // Clear timeout on successful execution
        if (client.autoFixer) {
            client.autoFixer.clearCommandTimeout(interaction);
        }
    } catch (error) {
        console.error(`❌ Error in ${interaction.commandName}:`, error);
        
        // Clear timeout on error
        if (client.autoFixer) {
            client.autoFixer.clearCommandTimeout(interaction);
            client.autoFixer.handleCommandError(interaction, error);
        } else {
            // Fallback error handling
            try {
                if (!interaction.replied && !interaction.deferred) {
                    await interaction.reply({ 
                        content: '❌ There was an error executing this command. The issue has been logged.',
                        ephemeral: true 
                    });
                }
            } catch (replyError) {
                console.error('Failed to send error reply:', replyError);
            }
        }
    }
});

// Handle Button, Modal, and Select Menu Logic for Custom Profile Support
client.on('interactionCreate', async interaction => {
    const { customId, user, client } = interaction;

    if (interaction.isButton()) {
        if (customId === 'confirm_account_deletion') {
            const session = client.deletionSessions?.get(user.id);
            if (!session) {
                return interaction.reply({ content: '❌ Session expired. Please try again.', ephemeral: true });
            }

            try {
                const { storage } = require('./server/storage');
                console.log(`[DELETION] Deleting user data for userId: ${session.userId}`);
                await storage.deleteUserData(session.userId);
                client.deletionSessions.delete(user.id);
                
                const design = new (require('./utils/unifiedDesign'))();
                const embed = design.createSuccessEmbed(
                    'Account Deleted',
                    'Your account and all associated data have been permanently deleted.'
                );
                
                return interaction.reply({ embeds: [embed], ephemeral: true });
            } catch (error) {
                console.error('[DELETION] Error deleting user data:', error);
                return interaction.reply({ 
                    content: '❌ An error occurred while deleting your account. Please try again or contact support.',
                    ephemeral: true 
                });
            }
        }

        if (customId === 'cancel_account_deletion') {
            client.deletionSessions?.delete(user.id);
            
            const design = new (require('./utils/unifiedDesign'))();
            const embed = design.createInfoEmbed(
                'Deletion Canceled',
                'Your account deletion has been canceled. Your data is safe.'
            );
            
            return interaction.reply({ embeds: [embed], ephemeral: true });
        }

        // You can add more customId checks here for customize buttons, etc.
    }

    if (interaction.isStringSelectMenu()) {
        // Handle things like theme selection menus
    }

    if (interaction.isModalSubmit()) {
        // Handle profile modals like 'create_profile_modal', 'edit_profile_modal'
    }
});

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

// Initialize Confetti Cannon
const ConfettiCannon = require('./utils/confettiCannon');
client.confettiCannon = new ConfettiCannon(client);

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

// Initialize Auto-Fixer System
const AutoFixer = require('./utils/autoFixer');
client.autoFixer = new AutoFixer(client);

// Initialize Interaction Deduplication System
const InteractionDeduplication = require('./utils/interactionDeduplication');
client.interactionDeduplication = new InteractionDeduplication(client);

// Initialize Interest Service
const InterestService = require('./services/interestService');
client.interestService = new InterestService(client);

// Initialize Market Dynamics Service
const MarketDynamicsService = require('./services/marketDynamicsService');
client.marketDynamics = new MarketDynamicsService();

// Initialize Social Trading Service
const SocialTradingService = require('./services/socialTradingService');
client.socialTrading = new SocialTradingService();

// Initialize Gamification Service  
const GamificationService = require('./services/gamificationService');
client.gamification = new GamificationService();

// Initialize Marketplace Security Service
const MarketplaceSecurity = require('./services/marketplaceSecurity');
client.marketplaceSecurity = new MarketplaceSecurity();

// Initialize unlinking sessions map (linkingSessions already exists)
client.unlinkingSessions = new Map();

// Start services after bot is ready
client.once('ready', () => {
    // Start automatic interest processing
    client.interestService.startInterestProcessing();
    
    // Initialize advanced services
    client.marketDynamics.initialize();
    client.socialTrading.initialize();
    client.gamification.initialize();
    client.marketplaceSecurity.initialize();
    
    // Set up real-time notifications
    setupRealTimeNotifications();
});

// Setup real-time notifications
function setupRealTimeNotifications() {
    // Market event notifications
    client.marketDynamics.on('marketEvent', (event) => {
        broadcastMarketEvent(event);
    });
    
    // Price alerts
    client.marketDynamics.on('priceAlert', (alert) => {
        sendPriceAlert(alert);
    });
    
    // Gamification notifications
    client.gamification.on('milestoneAchieved', (milestone) => {
        broadcastMilestone(milestone);
    });
    
    client.gamification.on('eventStarted', (event) => {
        broadcastGameEvent(event);
    });
    
    // Social trading notifications
    client.socialTrading.on('competitionEnded', (competition) => {
        broadcastCompetitionResults(competition);
    });
}

// Broadcast functions for real-time notifications
async function broadcastMarketEvent(event) {
    const guilds = client.guilds.cache;
    for (const guild of guilds.values()) {
        const channel = guild.channels.cache.find(ch => ch.name === 'market-alerts' || ch.name === 'general');
        if (channel) {
            const embed = {
                title: `📢 ${event.title}`,
                description: event.description,
                color: 0x5865F2,
                timestamp: new Date().toISOString(),
                footer: { text: 'Market Alert' }
            };
            
            try {
                await channel.send({ embeds: [embed] });
            } catch (error) {
                console.error('Failed to send market event notification:', error);
            }
        }
    }
}

async function sendPriceAlert(alert) {
    try {
        const user = await client.users.fetch(alert.userId);
        if (user) {
            const embed = {
                title: '🔔 Price Alert',
                description: `${alert.alert.category} has reached your target of ${alert.alert.threshold}!\nCurrent value: ${alert.currentValue.toFixed(4)}`,
                color: 0xFEE75C,
                timestamp: new Date().toISOString()
            };
            
            await user.send({ embeds: [embed] });
        }
    } catch (error) {
        console.error('Failed to send price alert:', error);
    }
}

async function broadcastMilestone(milestone) {
    try {
        const user = await client.users.fetch(milestone.userId);
        if (user) {
            const embed = {
                title: `🏆 Milestone Achievement!`,
                description: `Congratulations! You've achieved **${milestone.milestone.title}**!\n\n${milestone.milestone.emoji} Reward: ${milestone.reward.toLocaleString()} Vexium`,
                color: 0xFFD700,
                timestamp: new Date().toISOString()
            };
            
            await user.send({ embeds: [embed] });
        }
    } catch (error) {
        console.error('Failed to send milestone notification:', error);
    }
}

async function broadcastGameEvent(event) {
    const guilds = client.guilds.cache;
    for (const guild of guilds.values()) {
        const channel = guild.channels.cache.find(ch => ch.name === 'events' || ch.name === 'general');
        if (channel) {
            const embed = {
                title: `🎉 ${event.name}`,
                description: event.description,
                color: 0x9945FF,
                timestamp: new Date().toISOString(),
                footer: { text: 'Limited Time Event' }
            };
            
            try {
                await channel.send({ embeds: [embed] });
            } catch (error) {
                console.error('Failed to send game event notification:', error);
            }
        }
    }
}

async function broadcastCompetitionResults(competition) {
    const guilds = client.guilds.cache;
    for (const guild of guilds.values()) {
        const channel = guild.channels.cache.find(ch => ch.name === 'competitions' || ch.name === 'general');
        if (channel) {
            const topThree = competition.standings.slice(0, 3);
            const resultsText = topThree.map((trader, index) => {
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉';
                return `${medal} ${trader.userId} - ${trader.percentage}% return`;
            }).join('\n');
            
            const embed = {
                title: `🏆 Competition Results: ${competition.competitionId}`,
                description: `Competition has ended!\n\n${resultsText}`,
                color: 0x57F287,
                timestamp: new Date().toISOString()
            };
            
            try {
                await channel.send({ embeds: [embed] });
            } catch (error) {
                console.error('Failed to send competition results:', error);
            }
        }
    }
}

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

// Enhanced keep-alive mechanism with Discord API pings
setInterval(() => {
    console.log('🤖 Bot keep-alive: Still running with', client.guilds.cache.size, 'servers');
    
    // Ping Discord API to maintain connection
    if (client.ws && client.ws.ping !== -1) {
        console.log('📡 Discord API ping:', client.ws.ping, 'ms');
    }
    
    // Update bot status to show activity
    client.user.setActivity('Economy & Trading | 24/7 Online', { type: 'PLAYING' });
}, 300000); // Every 5 minutes instead of 10

// Auto-reconnect mechanism
client.on('disconnect', () => {
    console.log('❌ Bot disconnected! Attempting to reconnect...');
    setTimeout(() => {
        client.login(process.env.DISCORD_TOKEN);
    }, 5000);
});

// Enhanced error handling for connection issues
client.on('error', (error) => {
    console.error('Discord client error:', error);
    if (error.code === 'ECONNRESET' || error.code === 'ENOTFOUND') {
        console.log('🔄 Connection error detected, attempting reconnection...');
        setTimeout(() => {
            client.login(process.env.DISCORD_TOKEN);
        }, 10000);
    }
});

// WebSocket connection monitoring
client.on('ready', () => {
    console.log('✅ Bot reconnected successfully!');
    client.user.setActivity('Economy & Trading | 24/7 Online', { type: 'PLAYING' });
});

// Heartbeat monitoring to detect connection issues
setInterval(() => {
    if (client.ws && client.ws.ping > 30000) {
        console.warn('⚠️ High latency detected:', client.ws.ping, 'ms - Connection may be unstable');
    }
}, 60000);

// Start the web server for mobile keep-alive
const server = require('./server');

// Make client globally accessible for server monitoring
global.client = client;

// Enhanced login with retry mechanism
async function loginWithRetry(maxRetries = 5) {
    let retries = 0;
    
    while (retries < maxRetries) {
        try {
            await client.login(process.env.DISCORD_TOKEN);
            console.log('✅ Successfully logged in to Discord');
            break;
        } catch (error) {
            retries++;
            console.error(`❌ Login attempt ${retries} failed:`, error.message);
            
            if (retries < maxRetries) {
                console.log(`🔄 Retrying in ${retries * 5} seconds...`);
                await new Promise(resolve => setTimeout(resolve, retries * 5000));
            } else {
                console.error('❌ Max login retries reached. Bot startup failed.');
                process.exit(1);
            }
        }
    }
}

// Start bot with retry mechanism
loginWithRetry();

// Initialize auto-fixer health monitoring after bot is ready
client.once('ready', () => {
    console.log('🔧 Auto-Fixer: Starting health monitoring...');
    
    // Log initial bot statistics
    console.log('=== Auto-Fixer Bot Health Report ===');
    console.log('Bot Status: Online');
    console.log('Guilds:', client.guilds.cache.size);
    console.log('Commands:', client.commands.size);
    console.log('Auto-Fixer: Active');
    console.log('=====================================');
});

// Self-ping to keep Replit alive (every 5 minutes)
setInterval(() => {
    try {
        const http = require('http');
        const options = {
            hostname: 'localhost',
            port: 5000,
            path: '/ping',
            method: 'GET'
        };
        
        const req = http.request(options, (res) => {
            console.log('🔄 Self-ping successful, status:', res.statusCode);
        });
        
        req.on('error', (error) => {
            console.log('Self-ping error (normal):', error.message);
        });
        
        req.end();
    } catch (error) {
        console.log('Self-ping failed:', error.message);
    }
}, 300000);

module.exports = client;
