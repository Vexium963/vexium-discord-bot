const { EmbedBuilder } = require('discord.js');
const { storage } = require('../server/storage');
const { rateLimiter } = require('../utils/security');

module.exports = {
    name: 'interactionCreate',
    async execute(interaction) {
        // Handle slash commands
        if (interaction.isChatInputCommand()) {
            await handleSlashCommand(interaction);
        }
        
        // Handle button interactions
        if (interaction.isButton()) {
            await handleButtonInteraction(interaction);
        }
        
        // Handle modal submissions
        if (interaction.isModalSubmit()) {
            await handleModalSubmit(interaction);
        }
        
        // Handle select menu interactions
        if (interaction.isStringSelectMenu()) {
            await handleSelectMenu(interaction);
        }
    }
};

async function handleSlashCommand(interaction) {
    const command = interaction.client.commands.get(interaction.commandName);
    
    if (!command) {
        console.error(`No command matching ${interaction.commandName} was found.`);
        return;
    }
    
    try {
        // Check rate limiting
        const userId = interaction.user.id;
        const commandName = interaction.commandName;
        
        if (!rateLimiter.isAllowed(userId, 'command')) {
            const timeLeft = rateLimiter.getTimeUntilReset(userId, 'command');
            const timeLeftSeconds = Math.ceil(timeLeft / 1000);
            
            return await interaction.reply({
                content: `⏰ You're being rate limited. Please wait ${timeLeftSeconds} seconds before using commands again.`,
                ephemeral: true
            });
        }
        
        // Check if user exists in database for certain commands
        const protectedCommands = ['economy', 'profile', 'marketplace', 'banking', 'risk'];
        if (protectedCommands.includes(commandName)) {
            let user = await storage.getUserByDiscordId(userId);
            if (!user) {
                user = await storage.createUser({
                    discordId: userId,
                    username: interaction.user.username,
                    discriminator: interaction.user.discriminator,
                    avatarUrl: interaction.user.displayAvatarURL()
                });
            }
        }
        
        // Execute command
        await command.execute(interaction);
        
        // Log command usage
        console.log(`${interaction.user.tag} used /${commandName} in ${interaction.guild?.name || 'DM'}`);
        
    } catch (error) {
        console.error('Error executing command:', error);
        
        const errorEmbed = new EmbedBuilder()
            .setTitle('❌ Command Error')
            .setDescription('An error occurred while executing this command.')
            .setColor('#ff0000')
            .setTimestamp();
        
        if (error.message && error.message.length < 1000) {
            errorEmbed.addFields({ name: 'Error Details', value: error.message });
        }
        
        try {
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            }
        } catch (followUpError) {
            console.error('Error sending error message:', followUpError);
        }
    }
}

async function handleButtonInteraction(interaction) {
    const customId = interaction.customId;
    
    try {
        // Handle ticket system buttons
        if (customId.startsWith('start_verification') || customId.startsWith('close_ticket')) {
            if (interaction.client.ticketHandler) {
                await interaction.client.ticketHandler.handleTicketButton(interaction);
            }
            return;
        }
        
        // Handle wallet linking buttons
        if (customId.startsWith('enter_phantom_address') || customId.startsWith('submit_signature') || customId.startsWith('cancel_linking')) {
            if (interaction.client.walletHandler) {
                await handleWalletButtons(interaction);
            }
            return;
        }
        
        // Handle marketplace buttons
        if (customId.startsWith('buy_') || customId.startsWith('bid_')) {
            await handleMarketplaceButtons(interaction);
            return;
        }
        
        // Handle pagination buttons
        if (customId.startsWith('marketplace_prev') || customId.startsWith('marketplace_next')) {
            await handlePaginationButtons(interaction);
            return;
        }
        
        // Default response for unknown buttons
        await interaction.reply({
            content: '❌ Unknown button interaction.',
            ephemeral: true
        });
        
    } catch (error) {
        console.error('Error handling button interaction:', error);
        
        try {
            await interaction.reply({
                content: '❌ An error occurred while processing your request.',
                ephemeral: true
            });
        } catch (replyError) {
            console.error('Error sending button error message:', replyError);
        }
    }
}

async function handleModalSubmit(interaction) {
    const customId = interaction.customId;
    
    try {
        // Handle profile creation/editing modals
        if (customId === 'create_profile_modal') {
            await handleProfileCreation(interaction);
            return;
        }
        
        if (customId === 'edit_profile_modal') {
            await handleProfileEdit(interaction);
            return;
        }
        
        // Handle verification modal
        if (customId === 'verification_modal') {
            if (interaction.client.ticketHandler) {
                await interaction.client.ticketHandler.handleTicketModal(interaction);
            }
            return;
        }
        
        // Handle wallet address modal
        if (customId === 'phantom_address_modal') {
            await handlePhantomAddressModal(interaction);
            return;
        }
        
        // Default response for unknown modals
        await interaction.reply({
            content: '❌ Unknown modal submission.',
            ephemeral: true
        });
        
    } catch (error) {
        console.error('Error handling modal submission:', error);
        
        try {
            await interaction.reply({
                content: '❌ An error occurred while processing your submission.',
                ephemeral: true
            });
        } catch (replyError) {
            console.error('Error sending modal error message:', replyError);
        }
    }
}

async function handleSelectMenu(interaction) {
    const customId = interaction.customId;
    
    try {
        // Handle marketplace category selection
        if (customId === 'marketplace_category_select') {
            await handleMarketplaceCategorySelect(interaction);
            return;
        }
        
        // Handle investment type selection
        if (customId === 'investment_type_select') {
            await handleInvestmentTypeSelect(interaction);
            return;
        }
        
        // Default response for unknown select menus
        await interaction.reply({
            content: '❌ Unknown select menu interaction.',
            ephemeral: true
        });
        
    } catch (error) {
        console.error('Error handling select menu:', error);
        
        try {
            await interaction.reply({
                content: '❌ An error occurred while processing your selection.',
                ephemeral: true
            });
        } catch (replyError) {
            console.error('Error sending select menu error message:', replyError);
        }
    }
}

async function handleWalletButtons(interaction) {
    const customId = interaction.customId;
    const walletHandler = interaction.client.walletHandler;
    
    if (customId === 'enter_phantom_address') {
        // Create modal for address input
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
        
        const modal = new ModalBuilder()
            .setCustomId('phantom_address_modal')
            .setTitle('Enter Phantom Wallet Address');
        
        const addressInput = new TextInputBuilder()
            .setCustomId('phantom_address')
            .setLabel('Phantom Wallet Address')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Enter your Phantom wallet address here...')
            .setRequired(true);
        
        const firstActionRow = new ActionRowBuilder().addComponents(addressInput);
        modal.addComponents(firstActionRow);
        
        await interaction.showModal(modal);
        
    } else if (customId === 'submit_signature') {
        // Create modal for signature input
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
        
        const modal = new ModalBuilder()
            .setCustomId('signature_modal')
            .setTitle('Submit Signature');
        
        const signatureInput = new TextInputBuilder()
            .setCustomId('signature')
            .setLabel('Signature')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Paste your signature here...')
            .setRequired(true);
        
        const firstActionRow = new ActionRowBuilder().addComponents(signatureInput);
        modal.addComponents(firstActionRow);
        
        await interaction.showModal(modal);
        
    } else if (customId === 'cancel_linking') {
        await interaction.reply({
            content: '❌ Wallet linking cancelled.',
            ephemeral: true
        });
    }
}

async function handleMarketplaceButtons(interaction) {
    const customId = interaction.customId;
    const [action, listingId] = customId.split('_');
    
    if (action === 'buy') {
        // Handle buy now button
        await interaction.reply({
            content: `🛒 Processing purchase for listing ${listingId}...`,
            ephemeral: true
        });
        
        // Here you would implement the actual purchase logic
        // For now, just show a placeholder message
        
    } else if (action === 'bid') {
        // Handle bid button - show modal for bid amount
        const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
        
        const modal = new ModalBuilder()
            .setCustomId(`bid_modal_${listingId}`)
            .setTitle('Place Bid');
        
        const bidInput = new TextInputBuilder()
            .setCustomId('bid_amount')
            .setLabel('Bid Amount (VXM)')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Enter your bid amount...')
            .setRequired(true);
        
        const firstActionRow = new ActionRowBuilder().addComponents(bidInput);
        modal.addComponents(firstActionRow);
        
        await interaction.showModal(modal);
    }
}

async function handlePaginationButtons(interaction) {
    const customId = interaction.customId;
    
    // For now, just acknowledge the button press
    await interaction.reply({
        content: `📖 Pagination feature coming soon! (${customId})`,
        ephemeral: true
    });
}

async function handleProfileCreation(interaction) {
    const firstName = interaction.fields.getTextInputValue('first_name');
    const lastName = interaction.fields.getTextInputValue('last_name');
    const age = parseInt(interaction.fields.getTextInputValue('age'));
    const gender = interaction.fields.getTextInputValue('gender');
    const race = interaction.fields.getTextInputValue('race');
    
    // Validate age
    if (age < 13 || age > 120) {
        return await interaction.reply({
            content: '❌ Please enter a valid age between 13 and 120.',
            ephemeral: true
        });
    }
    
    try {
        // Get or create user
        let user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            user = await storage.createUser({
                discordId: interaction.user.id,
                username: interaction.user.username,
                discriminator: interaction.user.discriminator,
                avatarUrl: interaction.user.displayAvatarURL()
            });
        }
        
        // Create profile
        await storage.createProfile({
            userId: user.id,
            firstName,
            lastName,
            age,
            gender,
            race
        });
        
        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Profile Created')
            .setDescription('Your profile has been created successfully!')
            .addFields(
                { name: 'Name', value: `${firstName} ${lastName}`, inline: true },
                { name: 'Age', value: age.toString(), inline: true },
                { name: 'Gender', value: gender, inline: true },
                { name: 'Race', value: race, inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();
        
        await interaction.reply({ embeds: [successEmbed], ephemeral: true });
        
    } catch (error) {
        console.error('Error creating profile:', error);
        await interaction.reply({
            content: '❌ An error occurred while creating your profile.',
            ephemeral: true
        });
    }
}

async function handleProfileEdit(interaction) {
    const firstName = interaction.fields.getTextInputValue('first_name');
    const lastName = interaction.fields.getTextInputValue('last_name');
    const location = interaction.fields.getTextInputValue('location');
    const biography = interaction.fields.getTextInputValue('biography');
    
    try {
        // Get user
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found.',
                ephemeral: true
            });
        }
        
        // Update profile
        await storage.updateProfile(user.id, {
            firstName: firstName || undefined,
            lastName: lastName || undefined,
            location: location || undefined,
            biography: biography || undefined
        });
        
        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Profile Updated')
            .setDescription('Your profile has been updated successfully!')
            .setColor('#00ff00')
            .setTimestamp();
        
        await interaction.reply({ embeds: [successEmbed], ephemeral: true });
        
    } catch (error) {
        console.error('Error updating profile:', error);
        await interaction.reply({
            content: '❌ An error occurred while updating your profile.',
            ephemeral: true
        });
    }
}

async function handlePhantomAddressModal(interaction) {
    const phantomAddress = interaction.fields.getTextInputValue('phantom_address');
    
    if (interaction.client.walletHandler) {
        await interaction.client.walletHandler.handleAddressInput(interaction, phantomAddress);
    } else {
        await interaction.reply({
            content: '❌ Wallet handler not available.',
            ephemeral: true
        });
    }
}

async function handleMarketplaceCategorySelect(interaction) {
    const selectedCategory = interaction.values[0];
    
    await interaction.reply({
        content: `🛒 Loading ${selectedCategory} category...`,
        ephemeral: true
    });
}

async function handleInvestmentTypeSelect(interaction) {
    const selectedType = interaction.values[0];
    
    await interaction.reply({
        content: `📈 Loading ${selectedType} investment options...`,
        ephemeral: true
    });
}
