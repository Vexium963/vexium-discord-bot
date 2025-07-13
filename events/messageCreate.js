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
                { name: '🎫 Need Help?', value: 'Use `/help` in a server to see all available commands.' },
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
                { name: '🔧 Commands', value: 'Use `/help` to see all available commands.' },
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
