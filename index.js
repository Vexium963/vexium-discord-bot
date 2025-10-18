const fs = require('fs');
const path = require('path');
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
require('dotenv').config();

// ✅ Bot token consistency - pulls from DISCORD_TOKEN or TOKEN
const BOT_TOKEN = process.env.DISCORD_TOKEN || process.env.TOKEN;

if (!BOT_TOKEN) {
    console.error('❌ Bot token not found! Please set DISCORD_TOKEN or TOKEN in your environment variables.');
    process.exit(1);
}

// ✅ Once utility to prevent duplicate event registration
const registeredEvents = new Set();
function once(id, fn) {
    if (registeredEvents.has(id)) {
        console.warn(`⚠️ Event ${id} already registered, skipping duplicate`);
        return;
    }
    registeredEvents.add(id);
    fn();
}

// ✅ Safe initialization wrapper for services
async function safeInit(serviceName, initFunction) {
    try {
        console.log(`🔄 Initializing ${serviceName}...`);
        const service = await initFunction();
        
        // Check if service has async init method
        if (service && typeof service.init === 'function') {
            await service.init();
        }
        
        console.log(`✅ ${serviceName} initialized successfully`);
        return service;
    } catch (error) {
        console.error(`❌ Failed to initialize ${serviceName}:`, error.message);
        console.error('Stack:', error.stack);
        
        // Return null service instead of crashing
        return null;
    }
}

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
client.unlinkingSessions = new Map();

// Set bot prefix
client.prefix = ',';

// ✅ Safer command loader with proper error handling
const commandsPath = path.join(__dirname, 'commands');
console.log('🔄 Loading commands...');

try {
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));
    
    for (const file of commandFiles) {
        try {
            const command = require(`./commands/${file}`);
            
            // ✅ Check for required properties
            if (!command.data) {
                console.warn(`⚠️ Command ${file} is missing 'data' property, skipping`);
                continue;
            }
            
            if (!command.execute) {
                console.warn(`⚠️ Command ${file} is missing 'execute' property, skipping`);
                continue;
            }
            
            client.commands.set(command.data.name, command);
            console.log(`✅ Loaded command: ${command.data.name}`);
        } catch (error) {
            console.error(`❌ Failed to load command ${file}:`, error.message);
        }
    }
    
    console.log(`✅ Successfully loaded ${client.commands.size} commands`);
} catch (error) {
    console.error('❌ Failed to read commands directory:', error.message);
    process.exit(1);
}

// ✅ Safer event loader with proper error handling
try {
    const eventFiles = fs.readdirSync('./events').filter(file => file.endsWith('.js'));
    
    for (const file of eventFiles) {
        try {
            const event = require(`./events/${file}`);
            
            if (!event.name || !event.execute) {
                console.warn(`⚠️ Event ${file} is missing required properties, skipping`);
                continue;
            }
            
            if (event.once) {
                once(`once_${event.name}`, () => {
                    client.once(event.name, (...args) => event.execute(...args));
                });
            } else {
                once(`on_${event.name}`, () => {
                    client.on(event.name, (...args) => event.execute(...args));
                });
            }
            
            console.log(`✅ Loaded event: ${event.name}`);
        } catch (error) {
            console.error(`❌ Failed to load event ${file}:`, error.message);
        }
    }
} catch (error) {
    console.error('❌ Failed to read events directory:', error.message);
}

// ✅ Initialize all services with safeInit wrapper
async function initializeServices() {
    console.log('🔄 Starting service initialization...');
    
    // Initialize NFT Handler
    const NFTHandler = require('./handlers/nftHandler');
    client.nftHandler = await safeInit('NFT Handler', () => new NFTHandler(client));
    
    // Initialize Price Service
    const PriceService = require('./services/priceService');
    client.priceService = await safeInit('Price Service', () => new PriceService());
    
    // Initialize Token Manager
    const TokenManager = require('./utils/tokenManager');
    client.tokenManager = await safeInit('Token Manager', () => new TokenManager(client));
    
    // Initialize Custom Emoji Manager
    const CustomEmojiManager = require('./utils/customEmojis');
    client.customEmojis = await safeInit('Custom Emoji Manager', () => new CustomEmojiManager());
    
    // Initialize Emoji Manager
    const EmojiManager = require('./utils/emojiManager');
    client.emojiManager = await safeInit('Emoji Manager', () => new EmojiManager(client));
    
    // Initialize Micro-Interaction Manager
    const MicroInteractionManager = require('./utils/microInteractions');
    client.microInteractionManager = await safeInit('Micro-Interaction Manager', () => new MicroInteractionManager(client));
    
    // Initialize Micro-Interaction Reward System
    const MicroInteractionRewardSystem = require('./utils/microInteractionRewardSystem');
    client.microInteractionRewardSystem = await safeInit('Micro-Interaction Reward System', () => new MicroInteractionRewardSystem(client));
    
    // Initialize Skeleton Loader
    const SkeletonLoader = require('./utils/skeletonLoader');
    client.skeletonLoader = await safeInit('Skeleton Loader', () => new SkeletonLoader());
    
    // Initialize Onboarding Service
    const OnboardingService = require('./services/onboardingService');
    client.onboardingService = await safeInit('Onboarding Service', () => new OnboardingService(client));
    
    // Initialize Confetti Cannon
    const ConfettiCannon = require('./utils/confettiCannon');
    client.confettiCannon = await safeInit('Confetti Cannon', () => new ConfettiCannon(client));
    
    // Initialize Progression Service
    const ProgressionService = require('./services/progressionService');
    client.progressionService = await safeInit('Progression Service', () => new ProgressionService(client));
    
    // Initialize Player Class Service (4-tier wealth system)
    const PlayerClassService = require('./services/playerClassService');
    client.playerClassService = await safeInit('Player Class Service', () => new PlayerClassService(client));
    
    // Initialize Enhanced Burn Mechanics Service (deflationary system)
    const BurnMechanicsService = require('./services/burnMechanicsService');
    client.burnMechanicsService = await safeInit('Enhanced Burn Mechanics Service', () => new BurnMechanicsService(client));
    
    // Initialize Player Vitality System (PVS)
    const { VitalityEconomy, VitalityScheduler } = require('./utils/vitality');
    const vitalityConfig = require('./config/vitality.config');
    if (vitalityConfig.enabled) {
        await safeInit('Vitality Economy', async () => {
            await VitalityEconomy.initialize(client);
            return VitalityEconomy;
        });
        
        // Start vitality scheduler for automated decay
        VitalityScheduler.start();
    } else {
        console.log('🔒 Player Vitality System disabled (ENABLE_VITALITY=false)');
    }
    
    // Initialize Sound Effects System
    const SoundEffects = require('./utils/soundEffects');
    client.soundEffects = await safeInit('Sound Effects', () => new SoundEffects());
    
    // Initialize Animation Manager
    const AnimationManager = require('./utils/animations');
    client.animationManager = await safeInit('Animation Manager', () => new AnimationManager());
    
    // Initialize Sparkle Effects System
    const SparkleEffects = require('./utils/sparkleEffects');
    client.sparkleEffects = await safeInit('Sparkle Effects', () => new SparkleEffects(client.emojiManager));
    
    // Initialize Auto-Fixer System
    const AutoFixer = require('./utils/autoFixer');
    client.autoFixer = await safeInit('Auto-Fixer System', () => new AutoFixer(client));
    
    // Initialize Immediate Error Notification System
    const ImmediateErrorNotification = require('./utils/immediateErrorNotification');
    client.immediateErrorNotifier = await safeInit('Immediate Error Notification System', () => new ImmediateErrorNotification(client));
    
    // Initialize Autonomous Agent Fixer
    const AutonomousAgentFixer = require('./utils/autonomousAgentFixer');
    client.autonomousAgentFixer = await safeInit('Autonomous Agent Fixer', () => new AutonomousAgentFixer(client));
    
    // Initialize Interaction Deduplication System
    const InteractionDeduplication = require('./utils/interactionDeduplication');
    client.interactionDeduplication = await safeInit('Interaction Deduplication', () => new InteractionDeduplication(client));
    
    // Initialize Interest Service
    const InterestService = require('./services/interestService');
    client.interestService = await safeInit('Interest Service', () => new InterestService(client));
    
    // Initialize Market Dynamics Service
    const MarketDynamicsService = require('./services/marketDynamicsService');
    client.marketDynamics = await safeInit('Market Dynamics Service', () => new MarketDynamicsService());
    
    // Initialize Social Trading Service
    const SocialTradingService = require('./services/socialTradingService');
    client.socialTrading = await safeInit('Social Trading Service', () => new SocialTradingService());
    
    // Initialize Gamification Service
    const GamificationService = require('./services/gamificationService');
    client.gamification = await safeInit('Gamification Service', () => new GamificationService());
    
    // Initialize Marketplace Security Service
    const MarketplaceSecurity = require('./services/marketplaceSecurity');
    client.marketplaceSecurity = await safeInit('Marketplace Security Service', () => new MarketplaceSecurity());
    
    console.log('✅ All services initialized successfully!');
}

// ✅ Start services after bot is ready with proper error handling
once('ready_services', () => {
    client.once('ready', async () => {
        console.log('🔄 Initializing services...');
        
        try {
            // Start automatic interest processing
            if (client.interestService) {
                await client.interestService.startInterestProcessing();
            }
            
            // Initialize advanced services
            if (client.marketDynamics) {
                await client.marketDynamics.initialize();
            }
            
            if (client.socialTrading) {
                await client.socialTrading.initialize();
            }
            
            if (client.gamification) {
                await client.gamification.initialize();
            }
            
            if (client.marketplaceSecurity) {
                await client.marketplaceSecurity.initialize();
            }
            
            // Set up real-time notifications
            setupRealTimeNotifications();
            
            console.log('✅ All services started successfully!');
        } catch (error) {
            console.error('❌ Failed to initialize services:', error.message);
        }
    });
});

// Setup real-time notifications with safer error handling
function setupRealTimeNotifications() {
    try {
        // Market event notifications
        if (client.marketDynamics) {
            client.marketDynamics.on('marketEvent', (event) => {
                broadcastMarketEvent(event).catch(console.error);
            });
            
            client.marketDynamics.on('priceAlert', (alert) => {
                sendPriceAlert(alert).catch(console.error);
            });
        }
        
        // Gamification notifications
        if (client.gamification) {
            client.gamification.on('milestoneAchieved', (milestone) => {
                broadcastMilestone(milestone).catch(console.error);
            });
            
            // Disabled: Event broadcast spam
            // client.gamification.on('eventStarted', (event) => {
            //     broadcastGameEvent(event).catch(console.error);
            // });
        }
        
        // Social trading notifications
        if (client.socialTrading) {
            client.socialTrading.on('competitionEnded', (competition) => {
                broadcastCompetitionResults(competition).catch(console.error);
            });
        }
        
        console.log('✅ Real-time notifications initialized');
    } catch (error) {
        console.error('❌ Failed to setup real-time notifications:', error.message);
    }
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
    console.error('🚨 Unhandled promise rejection:', error);
    console.error('Stack:', error.stack);
    // Don't exit, just log the error - bot continues running
    
    // Report to error notification system if available
    if (client.immediateErrorNotification) {
        client.immediateErrorNotification.reportError(error, 'UNHANDLED_REJECTION', null);
    }
});

process.on('uncaughtException', error => {
    console.error('🚨 Uncaught exception:', error);
    console.error('Stack:', error.stack);
    
    // Report to error notification system if available
    if (client.immediateErrorNotification) {
        client.immediateErrorNotification.reportError(error, 'UNCAUGHT_EXCEPTION', null);
    }
    
    // Don't exit immediately, give bot a chance to recover
    console.log('🔄 Bot attempting to recover from uncaught exception...');
    
    // Try to restart services after a brief delay
    setTimeout(async () => {
        try {
            console.log('🔄 Attempting service recovery...');
            await initializeServices();
            console.log('✅ Service recovery successful');
        } catch (recoveryError) {
            console.error('❌ Service recovery failed:', recoveryError);
            // Only exit if recovery fails
            process.exit(1);
        }
    }, 3000);
});

// Handle process termination signals
process.on('SIGTERM', () => {
    console.log('🛑 SIGTERM received, shutting down gracefully...');
    client.destroy();
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('🛑 SIGINT received, shutting down gracefully...');
    client.destroy();
    process.exit(0);
});

// ✅ Adjusted heartbeat latency checker - logs ping every 5 minutes, warns if > 10 seconds
setInterval(() => {
    console.log('🤖 Bot keep-alive: Still running with', client.guilds.cache.size, 'servers');
    
    // Ping Discord API to maintain connection
    if (client.ws && client.ws.ping !== -1) {
        console.log('📡 Discord API ping:', client.ws.ping, 'ms');
        
        // ✅ Warn if ping exceeds 10 seconds (10,000ms)
        if (client.ws.ping > 10000) {
            console.warn('⚠️ High latency detected:', client.ws.ping, 'ms - Connection may be unstable');
        }
    }
    
    // Update bot status to show activity
    if (client.user) {
        client.user.setActivity('Economy & Trading | 24/7 Online', { type: 'PLAYING' });
    }
}, 300000); // ✅ Every 5 minutes

// ✅ Removed disconnect and error reconnect logic - Discord.js handles this automatically
// ✅ Replaced with simple shardDisconnect logger
once('shardDisconnect_logger', () => {
    client.on('shardDisconnect', (event, shardId) => {
        console.log(`📡 Shard ${shardId} disconnected with event:`, event);
    });
});

// WebSocket connection monitoring
once('ready_monitor', () => {
    client.on('ready', () => {
        console.log('✅ Bot reconnected successfully!');
        if (client.user) {
            client.user.setActivity('Economy & Trading | 24/7 Online', { type: 'PLAYING' });
        }
    });
});

// Start the web server for mobile keep-alive
const server = require('./server');

// Make client globally accessible for server monitoring
global.client = client;

// Enhanced login with retry mechanism using BOT_TOKEN
async function loginWithRetry(maxRetries = 5) {
    let retries = 0;
    
    while (retries < maxRetries) {
        try {
            await client.login(BOT_TOKEN);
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

// Initialize services and start bot
async function startBot() {
    try {
        // Initialize all services first
        await initializeServices();
        
        // Start bot with retry mechanism
        await loginWithRetry();
        
        // Initialize auto-fixer health monitoring after bot is ready
        once('ready_autofixer', () => {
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
        });
        
    } catch (error) {
        console.error('❌ Failed to start bot:', error.message);
        process.exit(1);
    }
}

// Enhanced keep-alive system for 24/7 operation
setInterval(() => {
    try {
        const http = require('http');
        const options = {
            hostname: 'localhost',
            port: 5000,
            path: '/ping',
            method: 'GET',
            timeout: 5000
        };
        
        const req = http.request(options, (res) => {
            console.log('🔄 Self-ping successful, status:', res.statusCode);
        });
        
        req.on('error', (error) => {
            console.log('Self-ping error (normal):', error.message);
        });
        
        req.on('timeout', () => {
            console.log('Self-ping timeout (normal)');
            req.abort();
        });
        
        req.end();
    } catch (error) {
        console.log('Self-ping failed:', error.message);
    }
}, 240000); // Every 4 minutes for better reliability

// Additional health check ping with enhanced monitoring
setInterval(() => {
    console.log('🤖 Bot health check: Online and operational');
    console.log('📊 Stats: Guilds:', client.guilds?.cache?.size || 0, '| Commands:', client.commands?.size || 0);
    
    // Check if bot is still connected to Discord
    if (client.ws && client.ws.status === 0) {
        console.log('✅ Discord WebSocket: Connected');
    } else {
        console.warn('⚠️ Discord WebSocket: Disconnected or unstable');
    }
    
    // Ensure bot activity is always set
    if (client.user) {
        client.user.setActivity('Economy & Trading | 24/7 Online', { type: 'PLAYING' });
    }
    
    // Memory usage check
    const memUsage = process.memoryUsage();
    console.log('💾 Memory:', Math.round(memUsage.heapUsed / 1024 / 1024), 'MB');
}, 120000); // Every 2 minutes

// Enhanced process monitoring
setInterval(() => {
    if (client.isReady()) {
        console.log('✅ Bot status: Ready and operational');
    } else {
        console.warn('⚠️ Bot status: Not ready - attempting reconnection');
        
        // Try to reconnect if bot loses connection
        setTimeout(async () => {
            try {
                if (!client.isReady()) {
                    console.log('🔄 Attempting bot reconnection...');
                    await client.destroy();
                    await new Promise(resolve => setTimeout(resolve, 5000));
                    await client.login(BOT_TOKEN);
                    console.log('✅ Bot reconnection successful');
                }
            } catch (error) {
                console.error('❌ Bot reconnection failed:', error.message);
            }
        }, 10000);
    }
}, 60000); // Every minute

// Start the bot
startBot();

module.exports = client;