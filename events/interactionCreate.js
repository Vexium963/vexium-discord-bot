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
        
        // Handle identity creation buttons
        if (customId === 'create_identity') {
            await handleCreateIdentity(interaction);
            return;
        }
        
        if (customId === 'confirm_name') {
            await handleConfirmName(interaction);
            return;
        }
        
        if (customId === 'confirm_age') {
            await handleConfirmAge(interaction);
            return;
        }
        
        if (customId === 'confirm_gender') {
            await handleConfirmGender(interaction);
            return;
        }
        
        if (customId === 'confirm_race') {
            await handleConfirmRace(interaction);
            return;
        }
        
        if (customId === 'confirm_location') {
            await handleConfirmLocation(interaction);
            return;
        }
        
        if (customId === 'complete_identity') {
            await handleCompleteIdentity(interaction);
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
            await handleVerificationModal(interaction);
            return;
        }
        
        // Handle wallet address modal
        if (customId === 'phantom_address_modal') {
            await handlePhantomAddressModal(interaction);
            return;
        }
        
        // Handle identity creation modals
        if (customId === 'name_modal') {
            await handleNameModal(interaction);
            return;
        }
        
        if (customId === 'age_modal') {
            await handleAgeModal(interaction);
            return;
        }
        
        if (customId === 'gender_modal') {
            await handleGenderModal(interaction);
            return;
        }
        
        if (customId === 'race_modal') {
            await handleRaceModal(interaction);
            return;
        }
        
        if (customId === 'location_modal') {
            await handleLocationModal(interaction);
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

async function handleStartVerification(interaction) {
    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
    
    const modal = new ModalBuilder()
        .setCustomId('verification_modal')
        .setTitle('🔒 Account Verification');

    const fullNameInput = new TextInputBuilder()
        .setCustomId('full_name')
        .setLabel('Full Name (First & Last)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your full name')
        .setRequired(true);

    const ageInput = new TextInputBuilder()
        .setCustomId('age')
        .setLabel('Age')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your age')
        .setRequired(true);

    const genderInput = new TextInputBuilder()
        .setCustomId('gender')
        .setLabel('Gender')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your gender')
        .setRequired(true);

    const raceInput = new TextInputBuilder()
        .setCustomId('race')
        .setLabel('Race/Ethnicity')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your race/ethnicity')
        .setRequired(true);

    const locationInput = new TextInputBuilder()
        .setCustomId('location')
        .setLabel('Location (City, State/Country)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your location')
        .setRequired(true);

    const firstActionRow = new ActionRowBuilder().addComponents(fullNameInput);
    const secondActionRow = new ActionRowBuilder().addComponents(ageInput);
    const thirdActionRow = new ActionRowBuilder().addComponents(genderInput);
    const fourthActionRow = new ActionRowBuilder().addComponents(raceInput);
    const fifthActionRow = new ActionRowBuilder().addComponents(locationInput);

    modal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow, fifthActionRow);

    await interaction.showModal(modal);
}

async function handleCloseTicket(interaction) {
    try {
        const ticket = await storage.getTicket(interaction.channel.id);
        
        if (!ticket) {
            return await interaction.reply({
                content: '❌ This is not a valid ticket channel.',
                ephemeral: true
            });
        }

        await storage.updateTicket(interaction.channel.id, {
            status: 'closed'
        });

        await interaction.reply({
            content: '🎫 Ticket closed. This channel will be deleted in 5 seconds.',
            ephemeral: false
        });

        setTimeout(async () => {
            try {
                await interaction.channel.delete();
            } catch (error) {
                console.error('Error deleting ticket channel:', error);
            }
        }, 5000);

    } catch (error) {
        console.error('Error closing ticket:', error);
        await interaction.reply({
            content: '❌ An error occurred while closing the ticket.',
            ephemeral: true
        });
    }
}

async function handleVerificationModal(interaction) {
    try {
        const fullName = interaction.fields.getTextInputValue('full_name');
        const age = interaction.fields.getTextInputValue('age');
        const gender = interaction.fields.getTextInputValue('gender');
        const race = interaction.fields.getTextInputValue('race');
        const location = interaction.fields.getTextInputValue('location');

        // Validate age is a number
        const ageNum = parseInt(age);
        if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
            return await interaction.reply({
                content: '❌ Please enter a valid age between 1 and 120.',
                ephemeral: true
            });
        }

        // Get user
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found. Please try again.',
                ephemeral: true
            });
        }

        // Create profile
        await storage.createProfile({
            userId: user.id,
            fullName,
            age: ageNum,
            gender,
            race,
            location,
            isVerified: false
        });

        const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

        const successEmbed = new EmbedBuilder()
            .setTitle('✅ Information Saved!')
            .setDescription('Your personal information has been saved successfully.')
            .addFields(
                { name: 'Full Name', value: fullName, inline: true },
                { name: 'Age', value: age, inline: true },
                { name: 'Gender', value: gender, inline: true },
                { name: 'Race/Ethnicity', value: race, inline: true },
                { name: 'Location', value: location, inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();

        const walletRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('enter_phantom_address')
                    .setLabel('Link Phantom Wallet')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('👛'),
                new ButtonBuilder()
                    .setCustomId('skip_wallet')
                    .setLabel('Skip Wallet Linking')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⏭️')
            );

        await interaction.reply({ 
            embeds: [successEmbed], 
            components: [walletRow]
        });

    } catch (error) {
        console.error('Error handling verification modal:', error);
        await interaction.reply({
            content: '❌ An error occurred while processing your information.',
            ephemeral: true
        });
    }
}

async function handleSkipWallet(interaction) {
    try {
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found.',
                ephemeral: true
            });
        }

        // Update profile to mark as verified without wallet
        await storage.updateProfile(user.id, {
            isVerified: true
        });

        // Create default wallet with 0 balance
        await storage.createWallet({
            userId: user.id,
            balance: '0',
            phantomAddress: null,
            isLinked: false
        });

        const { EmbedBuilder } = require('discord.js');

        const completedEmbed = new EmbedBuilder()
            .setTitle('✅ Verification Complete!')
            .setDescription('Your account has been successfully verified! You can link your Phantom wallet later using the wallet commands.')
            .addFields(
                { name: '💰 Starting Balance', value: '0 VXM', inline: true },
                { name: '🎯 Next Steps', value: 'Use `,help` to see all available commands', inline: true }
            )
            .setColor('#00ff00')
            .setTimestamp();

        await interaction.reply({ 
            embeds: [completedEmbed]
        });

        // Close the ticket after completion
        setTimeout(async () => {
            try {
                await storage.updateTicket(interaction.channel.id, {
                    status: 'closed'
                });
                await interaction.channel.delete();
            } catch (error) {
                console.error('Error closing ticket:', error);
            }
        }, 10000);

    } catch (error) {
        console.error('Error skipping wallet:', error);
        await interaction.reply({
            content: '❌ An error occurred while completing verification.',
            ephemeral: true
        });
    }
}

// Identity Creation Flow Handlers
async function handleCreateIdentity(interaction) {
    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
    
    const modal = new ModalBuilder()
        .setCustomId('name_modal')
        .setTitle('Step 1: Your Name');

    const nameInput = new TextInputBuilder()
        .setCustomId('full_name')
        .setLabel('Full Name (First and Last)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your full name')
        .setRequired(true);

    const actionRow = new ActionRowBuilder().addComponents(nameInput);
    modal.addComponents(actionRow);

    await interaction.showModal(modal);
}

async function handleNameModal(interaction) {
    const fullName = interaction.fields.getTextInputValue('full_name');
    
    // Store temporarily in client userSessions
    if (!interaction.client.userSessions.has(interaction.user.id)) {
        interaction.client.userSessions.set(interaction.user.id, {});
    }
    interaction.client.userSessions.get(interaction.user.id).fullName = fullName;
    
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    const nameEmbed = new EmbedBuilder()
        .setTitle('✅ Step 1 Complete: Name')
        .setDescription(`**Name:** ${fullName}`)
        .addFields(
            { name: 'Next Step', value: 'Please confirm your age' }
        )
        .setColor('#00ff00')
        .setTimestamp();

    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('confirm_age')
                .setLabel('Confirm Age')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🎂')
        );

    await interaction.reply({ embeds: [nameEmbed], components: [actionRow], ephemeral: true });
}

async function handleConfirmAge(interaction) {
    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
    
    const modal = new ModalBuilder()
        .setCustomId('age_modal')
        .setTitle('Step 2: Your Age');

    const ageInput = new TextInputBuilder()
        .setCustomId('age')
        .setLabel('Age')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your age')
        .setRequired(true);

    const actionRow = new ActionRowBuilder().addComponents(ageInput);
    modal.addComponents(actionRow);

    await interaction.showModal(modal);
}

async function handleAgeModal(interaction) {
    const age = interaction.fields.getTextInputValue('age');
    const ageNum = parseInt(age);
    
    if (isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
        return await interaction.reply({
            content: '❌ Please enter a valid age between 1 and 120.',
            ephemeral: true
        });
    }
    
    // Store temporarily
    interaction.client.userSessions.get(interaction.user.id).age = ageNum;
    
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    const ageEmbed = new EmbedBuilder()
        .setTitle('✅ Step 2 Complete: Age')
        .setDescription(`**Age:** ${age}`)
        .addFields(
            { name: 'Next Step', value: 'Please confirm your gender' }
        )
        .setColor('#00ff00')
        .setTimestamp();

    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('confirm_gender')
                .setLabel('Confirm Gender')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('⚧️')
        );

    await interaction.reply({ embeds: [ageEmbed], components: [actionRow], ephemeral: true });
}

async function handleConfirmGender(interaction) {
    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
    
    const modal = new ModalBuilder()
        .setCustomId('gender_modal')
        .setTitle('Step 3: Your Gender');

    const genderInput = new TextInputBuilder()
        .setCustomId('gender')
        .setLabel('Gender')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your gender')
        .setRequired(true);

    const actionRow = new ActionRowBuilder().addComponents(genderInput);
    modal.addComponents(actionRow);

    await interaction.showModal(modal);
}

async function handleGenderModal(interaction) {
    const gender = interaction.fields.getTextInputValue('gender');
    
    // Store temporarily
    interaction.client.userSessions.get(interaction.user.id).gender = gender;
    
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    const genderEmbed = new EmbedBuilder()
        .setTitle('✅ Step 3 Complete: Gender')
        .setDescription(`**Gender:** ${gender}`)
        .addFields(
            { name: 'Next Step', value: 'Please confirm your race/ethnicity' }
        )
        .setColor('#00ff00')
        .setTimestamp();

    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('confirm_race')
                .setLabel('Confirm Race/Ethnicity')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('🌍')
        );

    await interaction.reply({ embeds: [genderEmbed], components: [actionRow], ephemeral: true });
}

async function handleConfirmRace(interaction) {
    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
    
    const modal = new ModalBuilder()
        .setCustomId('race_modal')
        .setTitle('Step 4: Your Race/Ethnicity');

    const raceInput = new TextInputBuilder()
        .setCustomId('race')
        .setLabel('Race/Ethnicity')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your race/ethnicity')
        .setRequired(true);

    const actionRow = new ActionRowBuilder().addComponents(raceInput);
    modal.addComponents(actionRow);

    await interaction.showModal(modal);
}

async function handleRaceModal(interaction) {
    const race = interaction.fields.getTextInputValue('race');
    
    // Store temporarily
    interaction.client.userSessions.get(interaction.user.id).race = race;
    
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    const raceEmbed = new EmbedBuilder()
        .setTitle('✅ Step 4 Complete: Race/Ethnicity')
        .setDescription(`**Race/Ethnicity:** ${race}`)
        .addFields(
            { name: 'Next Step', value: 'Please confirm your location' }
        )
        .setColor('#00ff00')
        .setTimestamp();

    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('confirm_location')
                .setLabel('Confirm Location')
                .setStyle(ButtonStyle.Primary)
                .setEmoji('📍')
        );

    await interaction.reply({ embeds: [raceEmbed], components: [actionRow], ephemeral: true });
}

async function handleConfirmLocation(interaction) {
    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
    
    const modal = new ModalBuilder()
        .setCustomId('location_modal')
        .setTitle('Step 5: Your Location');

    const locationInput = new TextInputBuilder()
        .setCustomId('location')
        .setLabel('Location (City, State/Country)')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your location')
        .setRequired(true);

    const actionRow = new ActionRowBuilder().addComponents(locationInput);
    modal.addComponents(actionRow);

    await interaction.showModal(modal);
}

async function handleLocationModal(interaction) {
    const location = interaction.fields.getTextInputValue('location');
    
    // Store temporarily
    interaction.client.userSessions.get(interaction.user.id).location = location;
    
    const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
    
    const locationEmbed = new EmbedBuilder()
        .setTitle('✅ Step 5 Complete: Location')
        .setDescription(`**Location:** ${location}`)
        .addFields(
            { name: 'Final Step', value: 'Complete your identity creation' }
        )
        .setColor('#00ff00')
        .setTimestamp();

    const actionRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId('complete_identity')
                .setLabel('Complete Identity')
                .setStyle(ButtonStyle.Success)
                .setEmoji('🎉')
        );

    await interaction.reply({ embeds: [locationEmbed], components: [actionRow], ephemeral: true });
}

async function handleCompleteIdentity(interaction) {
    try {
        const userSession = interaction.client.userSessions.get(interaction.user.id);
        
        if (!userSession) {
            return await interaction.reply({
                content: '❌ Session expired. Please start over with `,start`.',
                ephemeral: true
            });
        }

        // Get user from database
        const user = await storage.getUserByDiscordId(interaction.user.id);
        if (!user) {
            return await interaction.reply({
                content: '❌ User not found. Please try again.',
                ephemeral: true
            });
        }

        // Create profile
        await storage.createProfile({
            userId: user.id,
            fullName: userSession.fullName,
            age: userSession.age,
            gender: userSession.gender,
            race: userSession.race,
            location: userSession.location,
            isVerified: true
        });

        // Create wallet
        await storage.createWallet({
            userId: user.id,
            balance: '0',
            phantomAddress: null,
            isLinked: false
        });

        // Clear session
        interaction.client.userSessions.delete(interaction.user.id);

        const { EmbedBuilder } = require('discord.js');
        
        const completedEmbed = new EmbedBuilder()
            .setTitle('🎉 Identity Created Successfully!')
            .setDescription('Your identity has been verified and you are now part of the Vexium ecosystem!')
            .addFields(
                { name: '✅ Full Name', value: userSession.fullName, inline: true },
                { name: '✅ Age', value: userSession.age.toString(), inline: true },
                { name: '✅ Gender', value: userSession.gender, inline: true },
                { name: '✅ Race/Ethnicity', value: userSession.race, inline: true },
                { name: '✅ Location', value: userSession.location, inline: true },
                { name: '💰 Starting Balance', value: '0 VXM', inline: true },
                { name: '🎯 Next Steps', value: 'Use `,linkwallet` to connect your Phantom wallet\nUse `,help` to see all available commands' }
            )
            .setColor('#00ff00')
            .setTimestamp();

        await interaction.reply({ 
            embeds: [completedEmbed],
            ephemeral: true
        });

    } catch (error) {
        console.error('Error completing identity:', error);
        await interaction.reply({
            content: '❌ An error occurred while completing your identity.',
            ephemeral: true
        });
    }
}
