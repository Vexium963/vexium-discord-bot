const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const { storage } = require('../server/storage');
const { rateLimiter } = require('../utils/security');

// Cooldown tracker for quick tips (1 hour cooldown)
const tipCooldowns = new Map();

// Import the access control function from interactionCreate.js
async function checkUserAccess(userId, commandName) {
    try {
        // Always allow help and admin commands
        const alwaysAllowed = ['help', 'admin', 'configure', 'testmode', 'start', 'purge'];
        if (alwaysAllowed.includes(commandName)) {
            return { allowed: true };
        }
        
        // Check if user has started (has profile)
        const user = await storage.getUserByDiscordId(userId);
        if (!user) {
            return {
                allowed: false,
                message: '🚫 You must first create your identity using `,start` before accessing Vexium features.'
            };
        }
        
        const profile = await storage.getProfile(user.id);
        if (!profile) {
            return {
                allowed: false,
                message: '🚫 You must first create your identity using `,start` before accessing Vexium features.'
            };
        }
        
        // Check onboarding progress for progressive unlocking
        const onboardingProgress = await storage.getOnboardingProgress(user.id);
        const currentStep = onboardingProgress ? onboardingProgress.currentStep : 0;
        const isOnboardingComplete = onboardingProgress && onboardingProgress.isCompleted;
        
        // Allow onboarding commands if profile exists
        if (commandName === 'onboarding') {
            return { allowed: true };
        }
        
        // Simplified step-based unlocking
        const commandUnlockSteps = {
            // Step 1: Daily unlocks after onboarding start
            'daily': 1,
            // Step 2: Work unlocks after daily
            'work': 2,
            // Step 3: Banking unlocks after work
            'acc': 3,
            'deposit': 3,
            'withdraw': 3,
            'bankvisualization': 3,
            'interest': 3,
            // Step 4: Advanced banking unlocks after acc
            'dep': 4,
            'depall': 4,
            'loan': 4,
            'repay': 4,
            'invest': 4,
            'stake': 4,
            'investmentsell': 4,
            'stakesell': 4,
            // Step 5: Marketplace and advanced features unlock
            'marketplace': 5,
            'rob': 5,
            'launder': 5,
            'slut': 5,
            'heist': 5,
            'steal': 5,
            'jail': 5,
            'leaderboard': 5,
            'leaderboards': 5,
            'market': 5,
            'realestate': 5,
            'portfolio': 5,
            'nft': 5,
            'nftmarketplace': 5,
            'treasury': 5,
            'economy': 5,
            'progression': 5,
            'badgeshowcase': 5,
            'badgedemo': 5,
            'estimate': 5,
            'hexcolor': 5,
            'createtoken': 5,
            'soundtest': 5,
            'demo': 5,
            'skeleton': 5,
            'reset-onboarding': 5
        };
        
        // Always allow wallet linking, profile, and vitality commands (core features)
        const alwaysAllowedAfterProfile = ['linkwallet', 'unlinkwallet', 'walletbalance', 'profile', 'purge', 'vitals', 'hospital'];
        if (alwaysAllowedAfterProfile.includes(commandName)) {
            return { allowed: true };
        }
        
        // Check if command requires specific onboarding step
        const requiredStep = commandUnlockSteps[commandName];
        if (requiredStep) {
            if (currentStep < requiredStep) {
                const stepNames = {
                    1: 'onboarding start (use `,onboarding start`)',
                    2: 'daily command (use `,daily`)',
                    3: 'work command (use `,work`)',
                    4: 'bank account (use `,acc`)',
                    5: 'all onboarding steps'
                };
                
                return {
                    allowed: false,
                    message: `🔒 This command unlocks after completing ${stepNames[requiredStep]}. Use \`,onboarding progress\` to see your next step.`
                };
            }
        }
        
        return { allowed: true };
        
    } catch (error) {
        console.error('Error checking user access:', error);
        return { allowed: true }; // Default to allow if error
    }
}

module.exports = {
    name: 'messageCreate',
    async execute(message) {
        // Ignore messages from bots
        if (message.author.bot) return;
        
        // Ignore messages without content
        if (!message.content) return;
        
        try {
            // Handle DM messages
            if (message.channel.type === 'DM') {
                await handleDirectMessage(message);
                return;
            }
            
            // Handle guild messages
            if (message.guild) {
                await handleGuildMessage(message);
            }
            
        } catch (error) {
            console.error('Error handling message:', error);
            
            // 🤖 AUTONOMOUS AGENT FIXER - Prefix command error handling
            if (message.client.autonomousAgentFixer) {
                try {
                    const commandName = message.content.split(' ')[0]?.replace(',', '');
                    const errorContext = {
                        command: commandName,
                        userId: message.author.id,
                        guildId: message.guild?.id || 'DM',
                        type: 'PREFIX_COMMAND_ERROR',
                        message: message,
                        timestamp: Date.now()
                    };
                    
                    // Let autonomous agent fixer handle the error
                    await message.client.autonomousAgentFixer.handleError(error, errorContext);
                    
                } catch (fixerError) {
                    console.error('Error in autonomous agent fixer for prefix command:', fixerError);
                    
                    // Fallback response for prefix command errors
                    try {
                        await message.reply('⚠️ This command failed, but our AI fixer has been notified and is working on it.');
                    } catch (replyError) {
                        console.error('Failed to send fallback reply:', replyError);
                    }
                }
            }
            
            // IMMEDIATE ERROR NOTIFICATION FOR PREFIX COMMANDS (backup)
            if (message.client.immediateErrorNotifier) {
                try {
                    await message.client.immediateErrorNotifier.notifyDeveloperImmediately(error, {
                        type: 'PREFIX_COMMAND_ERROR',
                        command: message.content.split(' ')[0]?.replace(',', ''),
                        userId: message.author.id,
                        guildId: message.guild?.id || 'DM',
                        timestamp: Date.now()
                    });
                } catch (notifyError) {
                    console.error('Failed to send immediate error notification for prefix command:', notifyError);
                }
            }
        }
    }
};

async function handleDirectMessage(message) {
    const userId = message.author.id;
    
    // Check rate limiting for DMs
    if (!rateLimiter.isAllowed(userId, 'command')) {
        return; // Silently ignore rate limited DMs
    }
    
    try {
        // Check if user exists in database
        let user = await storage.getUserByDiscordId(userId);
        if (!user) {
            user = await storage.createUser({
                discordId: userId,
                username: message.author.username,
                discriminator: message.author.discriminator,
                avatarUrl: message.author.displayAvatarURL()
            });
        }
        
        // Auto-reply to DMs with helpful information
        const helpEmbed = new EmbedBuilder()
            .setTitle('💬 Direct Message Support')
            .setDescription('Hello! I\'m the Vexium Discord Bot.')
            .addFields(
                { name: '🎫 Need Help?', value: 'Use `/help` or `,help` in a server to see all available commands.' },
                { name: '🔧 Support', value: 'Join our support server for assistance.' },
                { name: '📖 Getting Started', value: 'Create a verification ticket in a server to get started with the economy system.' }
            )
            .setColor('#9945ff')
            .setTimestamp();
        
        await message.reply({ embeds: [helpEmbed] });
        
    } catch (error) {
        console.error('Error handling direct message:', error);
    }
}

async function handleGuildMessage(message) {
    const userId = message.author.id;
    const guildId = message.guild.id;
    
    // Check if message starts with bot prefix
    if (!message.content.startsWith(message.client.prefix)) {
        // Handle other guild message functionality (mentions, keywords, etc.)
        await handleNonCommandMessage(message);
        return;
    }
    
    // Parse command and arguments
    const args = message.content.slice(message.client.prefix.length).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();
    
    // Get command from collection
    const command = message.client.commands.get(commandName);
    if (!command) return;
    
    // Check rate limiting
    if (!rateLimiter.isAllowed(userId, 'command')) {
        return await message.reply('⏰ You are being rate limited. Please wait before using another command.');
    }
    
    // Check user access for prefix commands
    const userAccessResult = await checkUserAccess(userId, commandName);
    if (!userAccessResult.allowed) {
        return await message.reply(userAccessResult.message);
    }
    
    try {
        // Handle profile command specially for subcommands
        if (commandName === 'profile' && args.length > 0) {
            const subcommand = args[0].toLowerCase();
            
            // Create a mock interaction object for compatibility with existing commands
            const mockInteraction = {
                user: message.author,
                member: message.member,
                guild: message.guild,
                channel: message.channel,
                client: message.client,
                commandName: commandName,
                args: args,
                options: {
                    getSubcommand: () => subcommand,
                    getUser: (name) => {
                        if (name === 'user' && message.mentions.users.size > 0) {
                            return message.mentions.users.first();
                        }
                        return null;
                    }
                },
                reply: async (content) => {
                    if (typeof content === 'string') {
                        return await message.reply(content);
                    } else if (content.embeds && content.components) {
                        return await message.reply({ embeds: content.embeds, components: content.components });
                    } else if (content.embeds) {
                        return await message.reply({ embeds: content.embeds });
                    } else if (content.components) {
                        return await message.reply({ embeds: content.embeds || [], components: content.components });
                    } else if (content.content) {
                        return await message.reply(content.content);
                    } else {
                        return await message.reply(content);
                    }
                },
                deferReply: async () => {
                    return await message.channel.sendTyping();
                },
                followUp: async (content) => {
                    if (typeof content === 'string') {
                        return await message.channel.send(content);
                    } else if (content.embeds) {
                        return await message.channel.send({ embeds: content.embeds });
                    } else {
                        return await message.channel.send(content);
                    }
                },
                showModal: async (modal) => {
                    return await message.reply('❌ Modals are not supported with prefix commands. Please use `/profile` instead.');
                }
            };
            
            try {
                await command.execute(mockInteraction);
            } catch (error) {
                console.error('Error executing profile command:', error);
                await handlePrefixCommandError(message, error, commandName);
            }
            return;
        }
        
        // Handle linkwallet command specially for ticket creation
        if (commandName === 'linkwallet') {
            // Create a mock interaction for the linkwallet command to create a ticket
            const mockInteraction = {
                user: message.author,
                member: message.member,
                guild: message.guild,
                channel: message.channel,
                client: message.client,
                reply: async (content) => {
                    if (typeof content === 'string') {
                        return await message.reply(content);
                    } else if (content.embeds) {
                        return await message.reply({ embeds: content.embeds });
                    } else {
                        return await message.reply(content);
                    }
                }
            };
            
            try {
                await command.execute(mockInteraction);
            } catch (error) {
                console.error('Error executing linkwallet command:', error);
                await handlePrefixCommandError(message, error, commandName);
            }
            return;
        }
        
        // Handle unlinkwallet command 
        if (commandName === 'unlinkwallet') {
            // Create a mock interaction for the unlinkwallet command
            const mockInteraction = {
                user: message.author,
                member: message.member,
                guild: message.guild,
                channel: message.channel,
                client: message.client,
                reply: async (content) => {
                    if (typeof content === 'string') {
                        return await message.reply(content);
                    } else if (content.embeds && content.components) {
                        return await message.reply({ embeds: content.embeds, components: content.components });
                    } else if (content.embeds) {
                        return await message.reply({ embeds: content.embeds });
                    } else {
                        return await message.reply(content);
                    }
                }
            };
            
            try {
                await command.execute(mockInteraction);
            } catch (error) {
                console.error('Error executing unlinkwallet command:', error);
                await handlePrefixCommandError(message, error, commandName);
            }
            return;
        }
        
        // Handle walletbalance command
        if (commandName === 'walletbalance' || commandName === 'wallet') {
            const walletBalanceCommand = message.client.commands.get('walletbalance');
            if (walletBalanceCommand) {
                // Create a mock interaction for the walletbalance command
                const mockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    },
                    editReply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    }
                };
                
                await walletBalanceCommand.execute(mockInteraction);
                return;
            }
        }
        
        // Handle daily command
        if (commandName === 'daily') {
            const dailyCommand = message.client.commands.get('daily');
            if (dailyCommand) {
                const dailyMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    replied: false,
                    deferred: false,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    followUp: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    }
                };
                
                await dailyCommand.execute(dailyMockInteraction);
                return;
            }
        }

        // Handle dep command
        if (commandName === 'dep') {
            const depCommand = message.client.commands.get('dep');
            if (depCommand) {
                const depMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    replied: false,
                    deferred: false,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    followUp: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    },
                    options: {
                        getSubcommand: () => {
                            if (args[0] && args[0].toLowerCase() === 'all') {
                                return 'all';
                            }
                            return 'amount';
                        },
                        getNumber: (name) => {
                            if (name === 'amount') {
                                return parseFloat(args[0]) || null;
                            }
                            return null;
                        }
                    }
                };
                
                await depCommand.execute(depMockInteraction);
                return;
            }
        }

        // Handle vitals command
        if (commandName === 'vitals') {
            const vitalsCommand = message.client.commands.get('vitals');
            if (vitalsCommand) {
                const vitalsMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    replied: false,
                    deferred: false,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds && content.components) {
                            return await message.reply({ embeds: content.embeds, components: content.components });
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else if (content.components) {
                            return await message.reply({ components: content.components });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    followUp: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    },
                    options: {
                        getSubcommand: (required) => {
                            return args[0]?.toLowerCase() || 'view';
                        }
                    }
                };
                
                await vitalsCommand.execute(vitalsMockInteraction);
                return;
            }
        }
        
        // Handle purge command
        if (commandName === 'purge') {
            const purgeCommand = message.client.commands.get('purge');
            if (purgeCommand) {
                const mockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    message: message,
                    args: args,
                    deferred: false,
                    replied: false,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async (options) => {
                        // For prefix commands, just send typing
                        await message.channel.sendTyping();
                        mockInteraction.deferred = true;
                        return;
                    },
                    editReply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    }
                };
                
                await purgeCommand.execute(mockInteraction);
                return;
            }
        }
        
        // Handle work command
        if (commandName === 'work') {
            const workCommand = message.client.commands.get('work');
            if (workCommand) {
                console.log(`Work command requested by ${message.author.username} in channel ${message.channel.name}`);
                
                // Create mock interaction with work activity parameter
                const workMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    reply: async (content) => {
                        console.log(`Work command replying with: ${typeof content}`);
                        if (content.embeds) console.log(`- Embeds: ${content.embeds.length}`);
                        if (content.components) console.log(`- Components: ${content.components.length}`);
                        
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds && content.components) {
                            return await message.reply({ embeds: content.embeds, components: content.components });
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    },
                    options: {
                        getString: (name) => {
                            if (name === 'activity') return args[0] || null;
                            return null;
                        }
                    }
                };
                
                try {
                    await workCommand.execute(workMockInteraction);
                    console.log('Work command executed successfully');
                } catch (error) {
                    console.error('Work command failed:', error);
                    await message.reply('❌ Work command failed. Please try again.');
                }
                return;
            }
        }
        
        // Handle treasury command
        if (commandName === 'treasury') {
            const treasuryCommand = message.client.commands.get('treasury');
            if (treasuryCommand) {
                const treasuryMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    },
                    editReply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    }
                };
                
                await treasuryCommand.execute(treasuryMockInteraction);
                return;
            }
        }
        
        // Handle withdraw command
        if (commandName === 'withdraw') {
            const withdrawCommand = message.client.commands.get('withdraw');
            if (withdrawCommand) {
                const withdrawMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    args: args,
                    options: {
                        getSubcommand: () => {
                            if (args[0] && args[0].toLowerCase() === 'all') {
                                return 'all';
                            }
                            return 'amount';
                        },
                        getNumber: (name) => {
                            if (name === 'amount') {
                                return parseFloat(args[0]) || null;
                            }
                            return null;
                        }
                    },
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    }
                };
                
                await withdrawCommand.execute(withdrawMockInteraction, args);
                return;
            }
        }
        
        // Handle invest command
        if (commandName === 'invest') {
            const investCommand = message.client.commands.get('invest');
            if (investCommand) {
                const investMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    args: args,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    }
                };
                
                await investCommand.execute(investMockInteraction);
                return;
            }
        }
        
        // Handle stake command
        if (commandName === 'stake') {
            const stakeCommand = message.client.commands.get('stake');
            if (stakeCommand) {
                const stakeMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    args: args,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    }
                };
                
                await stakeCommand.execute(stakeMockInteraction);
                return;
            }
        }
        
        // Handle investment sell command
        if (commandName === 'investment' && args[0] === 'sell') {
            const investmentSellCommand = message.client.commands.get('investmentsell');
            if (investmentSellCommand) {
                const investmentSellMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    args: args.slice(1), // Remove 'sell' from args
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    }
                };
                
                await investmentSellCommand.execute(investmentSellMockInteraction);
                return;
            }
        }
        
        // Handle stake sell command
        if (commandName === 'stake' && args[0] === 'sell') {
            const stakeSellCommand = message.client.commands.get('stakesell');
            if (stakeSellCommand) {
                const stakeSellMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    args: args.slice(1), // Remove 'sell' from args
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    }
                };
                
                await stakeSellCommand.execute(stakeSellMockInteraction);
                return;
            }
        }
        
        // Handle economy command
        if (commandName === 'economy') {
            const economyCommand = message.client.commands.get('economy');
            if (economyCommand) {
                const economyMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    args: args,
                    options: {
                        getSubcommand: () => args[0] || 'status'
                    },
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    }
                };
                
                await economyCommand.execute(economyMockInteraction);
                return;
            }
        }
        
        // Handle estimate command
        if (commandName === 'estimate') {
            const estimateCommand = message.client.commands.get('estimate');
            if (estimateCommand) {
                const estimateMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    },
                    editReply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    },
                    options: {
                        getInteger: (name) => {
                            if (name === 'days') return parseInt(args[0]) || 30;
                            if (name === 'users') return parseInt(args[1]) || 10;
                            return null;
                        }
                    }
                };
                
                await estimateCommand.execute(estimateMockInteraction);
                return;
            }
        }
        
        // Handle createtoken command
        if (commandName === 'createtoken') {
            const createTokenCommand = message.client.commands.get('createtoken');
            if (createTokenCommand) {
                const createTokenMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    },
                    editReply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    },
                    followUp: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    },
                    options: {
                        getString: (name) => {
                            if (name === 'platform') return args[0] || 'all';
                            return null;
                        }
                    }
                };
                
                await createTokenCommand.execute(createTokenMockInteraction);
                return;
            }
        }
        
        // Handle testmode command
        if (commandName === 'testmode') {
            const testModeCommand = message.client.commands.get('testmode');
            if (testModeCommand) {
                const testModeMockInteraction = {
                    user: message.author,
                    member: message.member,
                    guild: message.guild,
                    channel: message.channel,
                    client: message.client,
                    reply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.reply(content);
                        } else if (content.embeds) {
                            return await message.reply({ embeds: content.embeds });
                        } else {
                            return await message.reply(content);
                        }
                    },
                    deferReply: async () => {
                        return await message.channel.sendTyping();
                    },
                    editReply: async (content) => {
                        if (typeof content === 'string') {
                            return await message.channel.send(content);
                        } else if (content.embeds) {
                            return await message.channel.send({ embeds: content.embeds });
                        } else {
                            return await message.channel.send(content);
                        }
                    },
                    options: {
                        getString: (name) => {
                            if (name === 'action') return args[0] || 'status';
                            return null;
                        }
                    }
                };
                
                await testModeCommand.execute(testModeMockInteraction);
                return;
            }
        }
        
        // Create a mock interaction object for compatibility with existing commands
        const mockInteraction = {
            user: message.author,
            member: message.member,
            guild: message.guild,
            channel: message.channel,
            client: message.client,
            commandName: commandName,
            args: args,
            reply: async (content) => {
                if (typeof content === 'string') {
                    return await message.reply(content);
                } else if (content.embeds) {
                    return await message.reply({ embeds: content.embeds });
                } else if (content.components) {
                    return await message.reply({ embeds: content.embeds || [], components: content.components });
                } else if (content.content) {
                    return await message.reply(content.content);
                } else {
                    return await message.reply(content);
                }
            },
            deferReply: async () => {
                return await message.channel.sendTyping();
            },
            followUp: async (content) => {
                if (typeof content === 'string') {
                    return await message.channel.send(content);
                } else if (content.embeds) {
                    return await message.channel.send({ embeds: content.embeds });
                } else {
                    return await message.channel.send(content);
                }
            },
            editReply: async (content) => {
                // For prefix commands, we'll just send a new message
                return await message.channel.send(content);
            },
            showModal: async (modal) => {
                // Cannot show modals with prefix commands
                return await message.reply('❌ This action requires using the slash command instead. Please use `/' + commandName + '` instead.');
            },
            options: {
                getString: (name) => {
                    if (name === 'action') return args[0] || null;
                    if (name === 'category') return args[0] || null;
                    if (name === 'type') return args[0] || null;
                    return args[1] || null;
                },
                getInteger: (name) => {
                    if (name === 'amount') return parseInt(args[1]) || null;
                    if (name === 'listing_id') return parseInt(args[1]) || null;
                    return parseInt(args[0]) || null;
                },
                getNumber: (name) => {
                    if (name === 'amount') return parseFloat(args[1]) || null;
                    return parseFloat(args[0]) || null;
                },
                getUser: (name) => {
                    if (name === 'target') return message.mentions.users.first() || null;
                    return message.mentions.users.first() || null;
                },
                getChannel: (name) => {
                    if (name === 'ticket_category') return message.mentions.channels.first() || null;
                    return message.mentions.channels.first() || null;
                },
                getRole: (name) => {
                    if (name === 'verified_role') return message.mentions.roles.first() || null;
                    return message.mentions.roles.first() || null;
                },
                getSubcommand: () => args[0] || null
            }
        };
        
        // Execute command
        await command.execute(mockInteraction);
        
        // Micro-interaction tracking (streak-based rewards only)
        
    } catch (error) {
        console.error('Error executing prefix command:', error);
        
        // 🤖 AUTONOMOUS AGENT FIXER - Prefix command execution error handling
        if (message.client.autonomousAgentFixer) {
            try {
                const errorContext = {
                    command: commandName,
                    userId: message.author.id,
                    guildId: message.guild?.id || 'DM',
                    type: 'PREFIX_COMMAND_EXECUTION_ERROR',
                    message: message,
                    timestamp: Date.now()
                };
                
                // Let autonomous agent fixer handle the error
                await message.client.autonomousAgentFixer.handleError(error, errorContext);
                
            } catch (fixerError) {
                console.error('Error in autonomous agent fixer for prefix command execution:', fixerError);
                
                // Fallback response
                await message.reply('⚠️ This command failed, but our AI fixer has been notified and is working on it.');
            }
        } else {
            // Legacy fallback
            await message.reply('❌ There was an error executing that command.');
        }
    }
}

async function handleNonCommandMessage(message) {
    const userId = message.author.id;
    const guildId = message.guild.id;
    
    try {
        // Check if this is a ticket channel
        const ticket = await storage.getTicket(message.channel.id);
        if (ticket) {
            await handleTicketMessage(message, ticket);
            return;
        }
        
        // Handle special mentions
        if (message.mentions.has(message.client.user)) {
            await handleBotMention(message);
            return;
        }
        
        // Handle economy-related keywords in messages
        await handleEconomyKeywords(message);
        
    } catch (error) {
        console.error('Error handling guild message:', error);
    }
}

async function handleTicketMessage(message, ticket) {
    const { EmbedBuilder } = require('discord.js');
    
    try {
        // Only handle messages in active tickets
        if (ticket.status !== 'open') return;
        
        // Handle wallet linking ticket messages
        if (ticket.type === 'wallet_linking' && ticket.userId === message.author.id) {
            const user = await storage.getUserByDiscordId(message.author.id);
            if (!user) return;
            
            const content = message.content.trim();
            
            // Log for debugging
            console.log(`Wallet linking message from ${message.author.username}: "${content}" (length: ${content.length})`);
            
            // Check if message looks like a wallet address (32-44 characters, alphanumeric)
            if (content.length >= 32 && content.length <= 44 && /^[1-9A-HJ-NP-Za-km-z]+$/.test(content)) {
                try {
                    // Get user's wallet
                    let wallet = await storage.getWallet(user.id);
                    if (!wallet) {
                        wallet = await storage.createWallet({
                            userId: user.id,
                            balance: '0',
                            phantomAddress: null,
                            isLinked: false
                        });
                    }
                    
                    // Check if wallet is already linked
                    if (wallet.isLinked) {
                        const alreadyLinkedEmbed = new EmbedBuilder()
                            .setTitle('❌ Wallet Already Linked')
                            .setDescription(`You already have a linked Phantom wallet: \`${wallet.phantomAddress}\``)
                            .setColor('#ff0000')
                            .setTimestamp();
                        
                        await message.reply({ embeds: [alreadyLinkedEmbed] });
                        return;
                    }
                    
                    // Link the wallet
                    await storage.updateWallet(user.id, {
                        phantomAddress: content,
                        isLinked: true
                    });
                    
                    await message.reply('GUID\n\n,onboarding start');
                    
                    // Close the ticket after successful linking
                    setTimeout(async () => {
                        try {
                            await storage.updateTicket(ticket.channelId, { status: 'closed' });
                            await message.channel.send('🔒 This ticket will be closed in 30 seconds...');
                            
                            setTimeout(async () => {
                                try {
                                    await message.channel.delete();
                                } catch (error) {
                                    console.error('Error deleting wallet ticket channel:', error);
                                }
                            }, 30000);
                        } catch (error) {
                            console.error('Error closing wallet ticket:', error);
                        }
                    }, 5000);
                    
                } catch (error) {
                    console.error('Error linking wallet:', error);
                    
                    const errorEmbed = new EmbedBuilder()
                        .setTitle('❌ Wallet Linking Failed')
                        .setDescription('An error occurred while linking your wallet. Please try again.')
                        .setColor('#ff0000')
                        .setTimestamp();
                    
                    await message.reply({ embeds: [errorEmbed] });
                }
            } else if (content.length > 10) {
                // If message is long enough but doesn't match wallet format
                const invalidEmbed = new EmbedBuilder()
                    .setTitle('❌ Invalid Wallet Address')
                    .setDescription('The address you provided doesn\'t appear to be a valid Phantom wallet address.')
                    .addFields(
                        { name: '📋 Required Format', value: 'Phantom wallet addresses are 32-44 characters long and contain only letters and numbers', inline: false },
                        { name: '🔍 Example', value: '`9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM`', inline: false },
                        { name: '🔄 Try Again', value: 'Please copy your wallet address from Phantom and paste it here', inline: false }
                    )
                    .setColor('#ff9900')
                    .setTimestamp();
                
                await message.reply({ embeds: [invalidEmbed] });
            } else if (content.length > 5) {
                // Give guidance for shorter messages
                const helpEmbed = new EmbedBuilder()
                    .setTitle('💡 Wallet Address Help')
                    .setDescription('To link your wallet, please paste your complete Phantom wallet address.')
                    .addFields(
                        { name: '📱 How to find your address:', value: '1. Open Phantom wallet\n2. Click on your wallet name at the top\n3. Copy the address that appears\n4. Paste it here', inline: false },
                        { name: '📏 Address Length', value: 'Wallet addresses are typically 32-44 characters long', inline: false }
                    )
                    .setColor('#4a90e2')
                    .setTimestamp();
                
                await message.reply({ embeds: [helpEmbed] });
            }
            return;
        }
        
        // Handle verification ticket messages
        if (ticket.type === 'verification' && ticket.userId === message.author.id) {
            const user = await storage.getUserByDiscordId(message.author.id);
            if (!user) return;
            
            const content = message.content.toLowerCase().trim();
            
            // Check for verification responses
            if (content.includes('yes') || content.includes('confirm') || content.includes('verified')) {
                // Mark user as verified
                await storage.updateUser(user.id, { isVerified: true });
                
                const successEmbed = new EmbedBuilder()
                    .setTitle('✅ Verification Successful')
                    .setDescription('Your account has been verified!')
                    .addFields(
                        { name: '🎉 Welcome to Vexium!', value: 'You now have full access to all economy features.', inline: false },
                        { name: '💰 Next Steps', value: 'Use `/profile` to set up your profile\nUse `/balance` to check your VXM balance', inline: false }
                    )
                    .setColor('#00ff00')
                    .setTimestamp();
                
                await message.reply({ embeds: [successEmbed] });
            }
            return;
        }
        
        // Don't respond to the ticket creator's other messages
        if (ticket.userId === message.author.id) return;
        
        // If this is a staff member responding, mark them as assigned
        if (message.member && message.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
            try {
                await storage.updateTicket(message.channel.id, {
                    staffId: message.author.id
                });
            } catch (error) {
                console.error('Error updating ticket with staff ID:', error);
            }
        }
        
        // Log ticket activity
        console.log(`Ticket ${ticket.id} activity: ${message.author.tag} in ${message.channel.name}`);
        
    } catch (error) {
        console.error('Error handling ticket message:', error);
    }
}

async function handleBotMention(message) {
    try {
        // Check rate limiting
        if (!rateLimiter.isAllowed(message.author.id, 'command')) {
            return;
        }
        
        const helpEmbed = new EmbedBuilder()
            .setTitle('👋 Hello!')
            .setDescription('I\'m the Vexium Economy Bot!')
            .addFields(
                { name: '🔧 Commands', value: 'Use `/help` or `,help` to see all available commands.' },
                { name: '🎫 Getting Started', value: 'Create a verification ticket to access the economy system.' },
                { name: '💰 Economy', value: 'Enable the economy system with `/economy enable` (Admin only).' }
            )
            .setColor('#9945ff')
            .setTimestamp();
        
        await message.reply({ embeds: [helpEmbed] });
        
    } catch (error) {
        console.error('Error handling bot mention:', error);
    }
}

async function handleEconomyKeywords(message) {
    const content = message.content.toLowerCase();
    
    // Keywords that might indicate someone needs help
    const helpKeywords = [
        'how to start',
        'getting started',
        'need help',
        'vexium',
        'economy',
        'wallet',
        'daily',
        'work',
        'configure',
        'balance',
        'verification'
    ];
    
    const containsKeyword = helpKeywords.some(keyword => content.includes(keyword));
    
    if (containsKeyword) {
        try {
            // Check rate limiting
            if (!rateLimiter.isAllowed(message.author.id, 'command')) {
                return;
            }
            
            // Check 1-hour cooldown for quick tips
            const userId = message.author.id;
            const now = Date.now();
            const cooldownTime = 60 * 60 * 1000; // 1 hour in milliseconds
            
            if (tipCooldowns.has(userId)) {
                const lastTipTime = tipCooldowns.get(userId);
                if (now - lastTipTime < cooldownTime) {
                    return; // User is still on cooldown, don't send tip
                }
            }
            
            // Check if economy is enabled in this server
            const server = await storage.getServer(message.guild.id);
            if (!server?.economyEnabled) {
                return; // Don't respond if economy is not enabled
            }
            
            // Send helpful tip as a reply
            const tipEmbed = new EmbedBuilder()
                .setTitle('💡 Quick Tip')
                .setDescription('It looks like you might need help with the economy system!')
                .addFields(
                    { name: '🎫 New User?', value: 'Create a verification ticket to get started.' },
                    { name: '📊 Check Balance', value: 'Use `/economy balance` to check your VXM balance.' },
                    { name: '🛒 Marketplace', value: 'Use `/marketplace browse` to see available items.' },
                    { name: '🏦 Banking', value: 'Use `/banking account` to access banking services.' }
                )
                .setColor('#9945ff')
                .setFooter({ text: 'Use /help for a full list of commands' })
                .setTimestamp();
            
            await message.reply({ embeds: [tipEmbed] });
            
            // Set cooldown for this user
            tipCooldowns.set(userId, now);
            
            // Clean up old cooldowns periodically (every hour)
            if (Math.random() < 0.01) { // 1% chance each time a tip is sent
                const cutoffTime = now - cooldownTime;
                for (const [id, time] of tipCooldowns.entries()) {
                    if (time < cutoffTime) {
                        tipCooldowns.delete(id);
                    }
                }
            }
            
        } catch (error) {
            console.error('Error handling economy keywords:', error);
        }
    }
}

// Helper function to handle prefix command errors with autonomous agent fixer
async function handlePrefixCommandError(message, error, commandName) {
    // 🤖 AUTONOMOUS AGENT FIXER - Specific prefix command error handling
    if (message.client.autonomousAgentFixer) {
        try {
            const errorContext = {
                command: commandName,
                userId: message.author.id,
                guildId: message.guild?.id || 'DM',
                type: 'SPECIFIC_PREFIX_COMMAND_ERROR',
                message: message,
                timestamp: Date.now()
            };
            
            // Let autonomous agent fixer handle the error
            await message.client.autonomousAgentFixer.handleError(error, errorContext);
            
        } catch (fixerError) {
            console.error('Error in autonomous agent fixer for specific prefix command:', fixerError);
            
            // Fallback response
            try {
                await message.reply('⚠️ This command failed, but our AI fixer has been notified and is working on it.');
            } catch (replyError) {
                console.error('Failed to send fallback reply:', replyError);
            }
        }
    } else {
        // Legacy fallback
        try {
            await message.reply('❌ There was an error executing that command.');
        } catch (replyError) {
            console.error('Failed to send legacy fallback reply:', replyError);
        }
    }
}
