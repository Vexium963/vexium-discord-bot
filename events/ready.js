const { ActivityType } = require('discord.js');
const { storage } = require('../server/storage');
const VexiumService = require('../services/vexiumService');
const BankingService = require('../services/bankingService');
const MarketplaceService = require('../services/marketplaceService');
const BlockchainHandler = require('../handlers/blockchainHandler');

module.exports = {
    name: 'ready',
    once: true,
    async execute(client) {
        console.log(`Ready! Logged in as ${client.user.tag}`);
        
        // Set bot activity
        client.user.setActivity('Vexium Economy', { type: ActivityType.Playing });
        
        // Initialize services
        try {
            console.log('Initializing services...');
            
            // Initialize Vexium service
            const vexiumService = new VexiumService();
            // Initialize Vexium token system
        await vexiumService.initializeToken();
            client.vexiumService = vexiumService;
            
            // Initialize Banking service
            const bankingService = new BankingService();
            bankingService.startInterestCalculation();
            client.bankingService = bankingService;
            
            // Initialize Marketplace service
            const marketplaceService = new MarketplaceService();
            marketplaceService.startAuctionMonitoring();
            client.marketplaceService = marketplaceService;
            
            // Initialize Blockchain handler
            const blockchainHandler = new BlockchainHandler();
            blockchainHandler.startMonitoring();
            client.blockchainHandler = blockchainHandler;
            
            // Initialize price service
            await client.priceService.initialize();
            
            console.log('All services initialized successfully!');
            
        } catch (error) {
            console.error('Error initializing services:', error);
        }
        
        // Initialize handlers
        try {
            console.log('Initializing handlers...');
            
            // Initialize existing handlers
            const TicketHandler = require('../handlers/ticketHandler');
            const WalletHandler = require('../handlers/walletHandler');
            
            client.ticketHandler = new TicketHandler(client);
            client.walletHandler = new WalletHandler(client);
            
            console.log('All handlers initialized successfully!');
            
        } catch (error) {
            console.error('Error initializing handlers:', error);
        }

        // Initialize emoji.gg integration
        try {
            console.log('🎨 Initializing emoji.gg custom emojis...');
            const emojiGGIntegration = require('../utils/EmojiGGIntegration');
            const curatedEmojis = require('../utils/CuratedEmojiService');
            
            const mainGuild = client.guilds.cache.first();
            if (mainGuild) {
                const emojiCodes = await emojiGGIntegration.fetchAndAddEmojis(mainGuild);
                curatedEmojis.setEmojiGGEmojis(emojiCodes);
                console.log(`✅ Loaded ${Object.keys(emojiCodes).length} emoji.gg custom emojis`);
            }
        } catch (error) {
            console.error('⚠️ Failed to load emoji.gg emojis, using fallbacks:', error.message);
        }
        
        // Set up periodic tasks
        try {
            console.log('Setting up periodic tasks...');
            
            // Update bot statistics every 5 minutes
            setInterval(async () => {
                try {
                    const guilds = client.guilds.cache.size;
                    const users = client.users.cache.size;
                    
                    client.user.setActivity(`${guilds} servers | ${users} users`, { 
                        type: ActivityType.Watching 
                    });
                } catch (error) {
                    console.error('Error updating bot statistics:', error);
                }
            }, 300000); // 5 minutes
            
            // Clean up expired sessions every 30 minutes
            setInterval(async () => {
                try {
                    if (client.walletHandler) {
                        client.walletHandler.cleanup();
                    }
                    console.log('Cleaned up expired sessions');
                } catch (error) {
                    console.error('Error cleaning up sessions:', error);
                }
            }, 1800000); // 30 minutes
            
            // Sync guild count and update presence
            setInterval(async () => {
                try {
                    const guildCount = client.guilds.cache.size;
                    const userCount = client.users.cache.size;
                    
                    console.log(`Bot is in ${guildCount} guilds with ${userCount} users`);
                    
                    // Update presence with current stats
                    client.user.setActivity(`${guildCount} servers | /help for commands`, { 
                        type: ActivityType.Playing 
                    });
                } catch (error) {
                    console.error('Error updating presence:', error);
                }
            }, 600000); // 10 minutes
            
            console.log('Periodic tasks set up successfully!');
            
        } catch (error) {
            console.error('Error setting up periodic tasks:', error);
        }
        
        // Log startup statistics
        try {
            const guilds = client.guilds.cache.size;
            const users = client.users.cache.size;
            const channels = client.channels.cache.size;
            
            console.log('=== Bot Statistics ===');
            console.log(`Guilds: ${guilds}`);
            console.log(`Users: ${users}`);
            console.log(`Channels: ${channels}`);
            console.log(`Commands: ${client.commands.size}`);
            console.log('=====================');
            
            // Log available custom emojis
            console.log('=== Available Custom Emojis ===');
            client.guilds.cache.forEach(guild => {
                console.log(`Guild: ${guild.name}`);
                if (guild.emojis.cache.size > 0) {
                    guild.emojis.cache.forEach(emoji => {
                        console.log(`  ${emoji.name}: <${emoji.animated ? 'a' : ''}:${emoji.name}:${emoji.id}>`);
                    });
                } else {
                    console.log('  No custom emojis found');
                }
            });
            console.log('===============================');
            
        } catch (error) {
            console.error('Error logging startup statistics:', error);
        }
        
        // Test database connection
        try {
            console.log('Testing database connection...');
            
            // Try to get a server (this will test the database connection)
            const testGuild = client.guilds.cache.first();
            if (testGuild) {
                const serverData = await storage.getServer(testGuild.id);
                console.log('Database connection test successful!');
            }
            
        } catch (error) {
            console.error('Database connection test failed:', error);
            console.error('Bot may not function properly without database access');
        }
        
        // Initialize command cooldowns
        if (!client.cooldowns) {
            client.cooldowns = new Map();
        }
        
        // Initialize user sessions
        if (!client.userSessions) {
            client.userSessions = new Map();
        }
        
        // Initialize emoji manager after bot is ready
        if (client.emojiManager) {
            client.emojiManager.initialize();
        }
        
        console.log('Bot is fully ready and operational!');
    }
};
