const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('hexcolor')
        .setDescription('Get a link to a hex color picker for profile customization'),
    
    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('🎨 Hex Color Picker')
            .setDescription('Use these tools to find the perfect hex color for your profile!')
            .addFields(
                { 
                    name: '🌈 Color Picker Tools', 
                    value: '**[HTML Color Picker](https://www.w3schools.com/colors/colors_picker.asp)**\n' +
                           '**[Adobe Color](https://color.adobe.com/create/color-wheel)**\n' +
                           '**[Coolors.co](https://coolors.co/)**\n' +
                           '**[Color Hunt](https://colorhunt.co/)**', 
                    inline: false 
                },
                { 
                    name: '📝 How to Use', 
                    value: '1. Click any link above\n' +
                           '2. Pick your favorite color\n' +
                           '3. Copy the hex code (e.g., #9945ff)\n' +
                           '4. Use `/profile customize` → Color button\n' +
                           '5. Paste the hex code', 
                    inline: false 
                },
                { 
                    name: '💡 Popular Colors', 
                    value: '• Purple: `#9945ff`\n' +
                           '• Blue: `#007bff`\n' +
                           '• Green: `#28a745`\n' +
                           '• Red: `#dc3545`\n' +
                           '• Orange: `#fd7e14`\n' +
                           '• Pink: `#e83e8c`', 
                    inline: false 
                }
            )
            .setColor('#9945ff')
            .setFooter({ text: 'Tip: Hex colors start with # and have 6 characters (0-9, A-F)' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};