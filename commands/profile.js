const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { storage } = require('../server/storage');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('profile')
        .setDescription('Profile management commands')
        .addSubcommand(subcommand =>
            subcommand
                .setName('view')
                .setDescription('View a user profile')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to view profile of')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('edit')
                .setDescription('Edit your profile information')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('create')
                .setDescription('Create your profile')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const targetUser = interaction.options.getUser('user') || interaction.user;

        // Check if user exists, create if not
        let user = await storage.getUserByDiscordId(targetUser.id);
        if (!user) {
            user = await storage.createUser({
                discordId: targetUser.id,
                username: targetUser.username,
                discriminator: targetUser.discriminator,
                avatarUrl: targetUser.displayAvatarURL()
            });
        }

        switch (subcommand) {
            case 'view':
                const profile = await storage.getProfile(user.id);
                
                if (!profile) {
                    if (targetUser.id === interaction.user.id) {
                        return await interaction.reply({
                            content: '❌ You don\'t have a profile yet. Use `/profile create` to create one.',
                            ephemeral: true
                        });
                    } else {
                        return await interaction.reply({
                            content: '❌ This user doesn\'t have a profile yet.',
                            ephemeral: true
                        });
                    }
                }

                const profileEmbed = new EmbedBuilder()
                    .setTitle(`👤 ${targetUser.username}'s Profile`)
                    .setThumbnail(targetUser.displayAvatarURL())
                    .setColor('#0099ff')
                    .addFields(
                        { name: 'Name', value: `${profile.firstName || 'Not set'} ${profile.lastName || ''}`.trim() || 'Not set', inline: true },
                        { name: 'Age', value: profile.age?.toString() || 'Not set', inline: true },
                        { name: 'Gender', value: profile.gender || 'Not set', inline: true },
                        { name: 'Race', value: profile.race || 'Not set', inline: true },
                        { name: 'Location', value: profile.location || 'Not set', inline: true },
                        { name: 'Verified', value: user.isVerified ? '✅ Yes' : '❌ No', inline: true }
                    )
                    .setTimestamp();

                if (profile.biography) {
                    profileEmbed.addFields({ name: 'Biography', value: profile.biography });
                }

                await interaction.reply({ embeds: [profileEmbed] });
                break;

            case 'create':
                const existingProfile = await storage.getProfile(user.id);
                if (existingProfile) {
                    return await interaction.reply({
                        content: '❌ You already have a profile. Use `/profile edit` to modify it.',
                        ephemeral: true
                    });
                }

                const createModal = new ModalBuilder()
                    .setCustomId('create_profile_modal')
                    .setTitle('Create Your Profile');

                const firstNameInput = new TextInputBuilder()
                    .setCustomId('first_name')
                    .setLabel('First Name')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setRequired(true);

                const lastNameInput = new TextInputBuilder()
                    .setCustomId('last_name')
                    .setLabel('Last Name')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setRequired(true);

                const ageInput = new TextInputBuilder()
                    .setCustomId('age')
                    .setLabel('Age')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(3)
                    .setRequired(true);

                const genderInput = new TextInputBuilder()
                    .setCustomId('gender')
                    .setLabel('Gender')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(20)
                    .setRequired(true);

                const raceInput = new TextInputBuilder()
                    .setCustomId('race')
                    .setLabel('Race/Ethnicity')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setRequired(true);

                const firstActionRow = new ActionRowBuilder().addComponents(firstNameInput);
                const secondActionRow = new ActionRowBuilder().addComponents(lastNameInput);
                const thirdActionRow = new ActionRowBuilder().addComponents(ageInput);
                const fourthActionRow = new ActionRowBuilder().addComponents(genderInput);
                const fifthActionRow = new ActionRowBuilder().addComponents(raceInput);

                createModal.addComponents(firstActionRow, secondActionRow, thirdActionRow, fourthActionRow, fifthActionRow);

                await interaction.showModal(createModal);
                break;

            case 'edit':
                const userProfile = await storage.getProfile(user.id);
                if (!userProfile) {
                    return await interaction.reply({
                        content: '❌ You don\'t have a profile yet. Use `/profile create` to create one first.',
                        ephemeral: true
                    });
                }

                const editModal = new ModalBuilder()
                    .setCustomId('edit_profile_modal')
                    .setTitle('Edit Your Profile');

                const editFirstNameInput = new TextInputBuilder()
                    .setCustomId('first_name')
                    .setLabel('First Name')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setValue(userProfile.firstName || '')
                    .setRequired(false);

                const editLastNameInput = new TextInputBuilder()
                    .setCustomId('last_name')
                    .setLabel('Last Name')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(50)
                    .setValue(userProfile.lastName || '')
                    .setRequired(false);

                const editLocationInput = new TextInputBuilder()
                    .setCustomId('location')
                    .setLabel('Location')
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength(100)
                    .setValue(userProfile.location || '')
                    .setRequired(false);

                const editBioInput = new TextInputBuilder()
                    .setCustomId('biography')
                    .setLabel('Biography')
                    .setStyle(TextInputStyle.Paragraph)
                    .setMaxLength(1000)
                    .setValue(userProfile.biography || '')
                    .setRequired(false);

                const editFirstActionRow = new ActionRowBuilder().addComponents(editFirstNameInput);
                const editSecondActionRow = new ActionRowBuilder().addComponents(editLastNameInput);
                const editThirdActionRow = new ActionRowBuilder().addComponents(editLocationInput);
                const editFourthActionRow = new ActionRowBuilder().addComponents(editBioInput);

                editModal.addComponents(editFirstActionRow, editSecondActionRow, editThirdActionRow, editFourthActionRow);

                await interaction.showModal(editModal);
                break;
        }
    }
};
