const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('testmode')
        .setDescription('Enable/disable test mode for bot development')
        .addStringOption(option =>
            option.setName('action')
                .setDescription('Test mode action')
                .setRequired(true)
                .addChoices(
                    { name: 'Enable Test Mode', value: 'enable' },
                    { name: 'Disable Test Mode', value: 'disable' },
                    { name: 'Check Status', value: 'status' },
                    { name: 'Create Test Token', value: 'createtest' }
                ))
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        await interaction.deferReply();

        const action = interaction.options.getString('action');
        const fs = require('fs');
        const path = require('path');

        try {
            if (action === 'enable') {
                // Enable test mode
                process.env.TEST_MODE = 'true';
                process.env.VEXIUM_MINT_ADDRESS = 'TEST_TOKEN_MINT';
                process.env.TREASURY_WALLET_ADDRESS = interaction.user.id; // Use Discord ID as test treasury
                
                const embed = new EmbedBuilder()
                    .setTitle('🧪 Test Mode Enabled')
                    .setDescription('Bot is now in test mode with simulated token operations')
                    .addFields(
                        { name: '🔄 Token Operations', value: 'All transactions will be simulated', inline: true },
                        { name: '💰 Rewards', value: 'Users will see realistic rewards but no real tokens', inline: true },
                        { name: '📊 Analytics', value: 'All features work exactly like production', inline: true },
                        { name: '🎭 Test Treasury', value: `Discord ID: ${interaction.user.id}`, inline: false },
                        { name: '✅ Features Available', value: 'Daily, work, marketplace, banking, risk - all fully functional', inline: false }
                    )
                    .setColor('#ffeb3b')
                    .setTimestamp();

                await interaction.editReply({ embeds: [embed] });
                
            } else if (action === 'disable') {
                // Disable test mode
                delete process.env.TEST_MODE;
                delete process.env.VEXIUM_MINT_ADDRESS;
                delete process.env.TREASURY_WALLET_ADDRESS;
                
                const embed = new EmbedBuilder()
                    .setTitle('🚀 Test Mode Disabled')
                    .setDescription('Bot is now ready for production use')
                    .addFields(
                        { name: '⚠️ Next Steps', value: 'Use `/configure` to set up your real token', inline: false },
                        { name: '🪙 Token Creation', value: 'Use `/createtoken` for step-by-step token creation guide', inline: false },
                        { name: '🏦 Treasury Setup', value: 'Use `/treasury` to check funding status', inline: false }
                    )
                    .setColor('#4caf50')
                    .setTimestamp();

                await interaction.editReply({ embeds: [embed] });
                
            } else if (action === 'status') {
                // Check test mode status
                const isTestMode = process.env.TEST_MODE === 'true';
                const tokenMint = process.env.VEXIUM_MINT_ADDRESS;
                const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS;
                
                const embed = new EmbedBuilder()
                    .setTitle('🔍 Test Mode Status')
                    .setDescription(`Bot is currently in ${isTestMode ? '**TEST MODE**' : '**PRODUCTION MODE**'}`)
                    .addFields(
                        { name: '🧪 Test Mode', value: isTestMode ? '✅ Enabled' : '❌ Disabled', inline: true },
                        { name: '🪙 Token Mint', value: tokenMint || 'Not configured', inline: true },
                        { name: '🏦 Treasury', value: treasuryWallet || 'Not configured', inline: true },
                        { name: '💡 Recommendation', value: isTestMode ? 'Test all features thoroughly before going live' : 'Ready for real token distribution', inline: false }
                    )
                    .setColor(isTestMode ? '#ffeb3b' : '#4caf50')
                    .setTimestamp();

                await interaction.editReply({ embeds: [embed] });
                
            } else if (action === 'createtest') {
                // Create test token configuration
                const testTokens = [
                    { name: 'DevCoin', symbol: 'DEV', mint: 'DEV_TEST_MINT_12345' },
                    { name: 'TestToken', symbol: 'TEST', mint: 'TEST_MINT_67890' },
                    { name: 'StagingCoin', symbol: 'STAGE', mint: 'STAGE_MINT_ABCDE' }
                ];
                
                const randomToken = testTokens[Math.floor(Math.random() * testTokens.length)];
                
                process.env.TEST_MODE = 'true';
                process.env.VEXIUM_MINT_ADDRESS = randomToken.mint;
                process.env.TREASURY_WALLET_ADDRESS = interaction.user.id;
                
                const embed = new EmbedBuilder()
                    .setTitle('🎭 Test Token Created')
                    .setDescription('Generated test token configuration for development')
                    .addFields(
                        { name: '🪙 Token Name', value: randomToken.name, inline: true },
                        { name: '🏷️ Symbol', value: randomToken.symbol, inline: true },
                        { name: '🔗 Mint Address', value: `\`${randomToken.mint}\``, inline: false },
                        { name: '🏦 Treasury', value: `Discord ID: ${interaction.user.id}`, inline: false },
                        { name: '✨ Features', value: 'All bot features now fully functional in test mode', inline: false },
                        { name: '🎯 Perfect For', value: 'Testing commands, UI/UX, user experience, bot behavior', inline: false }
                    )
                    .setColor('#e91e63')
                    .setTimestamp();

                await interaction.editReply({ embeds: [embed] });
            }

        } catch (error) {
            console.error('Error in testmode command:', error);
            await interaction.editReply({
                content: 'An error occurred while managing test mode.',
                ephemeral: true
            });
        }
    }
};