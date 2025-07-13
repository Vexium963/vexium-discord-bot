const { EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const { rateLimiter } = require('../utils/security');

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
            
            await command.execute(mockInteraction);
            return;
        }
        
        // Handle linkwallet command specially for modal support
        if (commandName === 'linkwallet') {
            return await message.reply('📱 **Wallet Linking**\n\nFor the best experience with wallet linking, please use the slash command: `/linkwallet`\n\nThis ensures the wallet address input modal works correctly and provides a secure way to link your Phantom wallet.');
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
        
    } catch (error) {
        console.error('Error executing command:', error);
        await message.reply('❌ There was an error executing that command.');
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
    try {
        // Only handle messages in active tickets
        if (ticket.status !== 'open') return;
        
        // Don't respond to the ticket creator's first message
        if (ticket.userId === message.author.id) return;
        
        // If this is a staff member responding, mark them as assigned
        if (message.member && message.member.permissions.has('MANAGE_CHANNELS')) {
            await storage.updateTicket(message.channel.id, {
                staffId: message.author.id
            });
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
            
        } catch (error) {
            console.error('Error handling economy keywords:', error);
        }
    }
}
