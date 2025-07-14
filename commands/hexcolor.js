const SafeInteractionHandler = require("../utils/safeInteraction");
const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('hexcolor')
        .setDescription('Get hex color picker tools for profile customization'),
    
    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('🎨 Hex Color Picker')
            .setDescription('Professional color picker tools for profile customization')
            .addFields(
                { 
                    name: 'Recommended Tools', 
                    value: '[HTML Color Picker](https://www.w3schools.com/colors/colors_picker.asp)\n' +
                           '[Adobe Color](https://color.adobe.com/create/color-wheel)\n' +
                           '[Coolors.co](https://coolors.co/)\n' +
                           '[Color Hunt](https://colorhunt.co/)', 
                    inline: true 
                },
                { 
                    name: 'Usage', 
                    value: '1. Select a color picker tool\n' +
                           '2. Choose your desired color\n' +
                           '3. Copy the hex code (e.g., #9945ff)\n' +
                           '4. Use `/profile customize` and click Color\n' +
                           '5. Paste the hex code in the modal', 
                    inline: true 
                },
                { 
                    name: 'Common Colors', 
                    value: 'Purple: `#9945ff`\n' +
                           'Blue: `#007bff`\n' +
                           'Green: `#28a745`\n' +
                           'Red: `#dc3545`\n' +
                           'Orange: `#fd7e14`\n' +
                           'Pink: `#e83e8c`', 
                    inline: false 
                }
            )
            .setColor('#9945ff')
            .setImage('https://i.imgur.com/nVfJpPE.png')
            .setFooter({ text: 'Hex format: #RRGGBB (6 characters, 0-9 and A-F)' })
            .setTimestamp();

        try {
            await SafeInteractionHandler.safeReply(interaction, { embeds: [embed] });
        } catch (error) {
            console.error('Error in hexcolor command:', error);
            await SafeInteractionHandler.safeReply(interaction, { content: 'Error loading color picker. Please try again.', ephemeral: true });
        }
    }
};