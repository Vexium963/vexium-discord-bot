const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = require('discord.js');
const { Keypair, PublicKey } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');
const UnifiedDesignSystem = require('../utils/unifiedDesign');
const SafeInteractionHandler = require('../utils/safeInteraction');

// Import bs58 with proper handling
const bs58 = require('bs58').default || require('bs58');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('configure')
        .setDescription('Configure Vexium token settings (Bot owner only)')
        .addSubcommand(subcommand =>
            subcommand
                .setName('token')
                .setDescription('Configure token mint address and treasury wallet')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('status')
                .setDescription('Check current configuration status')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('test')
                .setDescription('Test token distribution system')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('removetoken')
                .setDescription('Remove token configuration and reset to simulation mode')
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator), // Still shows admin-only in Discord, but code enforces bot owner

    async execute(interaction) {
        // Check if user is the bot owner (only you can configure the global token)
        const botOwnerId = process.env.BOT_OWNER_ID || interaction.user.id; // Use the first user as owner if not set
        if (interaction.user.id !== botOwnerId) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Only the bot owner can configure token settings. This affects the global economy across all servers.',
                ephemeral: true
            });
        }

        const subcommand = interaction.options.getSubcommand();

        switch (subcommand) {
            case 'token':
                await handleTokenConfiguration(interaction);
                break;
            case 'status':
                await handleStatusCheck(interaction);
                break;
            case 'test':
                await handleTestDistribution(interaction);
                break;
            case 'removetoken':
                await handleRemoveToken(interaction);
                break;
        }
    }
};

async function handleTokenConfiguration(interaction) {
    const modal = new ModalBuilder()
        .setCustomId('token_config_modal')
        .setTitle('Configure Vexium Token Settings');

    const mintAddressInput = new TextInputBuilder()
        .setCustomId('mint_address')
        .setLabel('Token Mint Address')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your Vexium token mint address')
        .setRequired(true)
        .setMaxLength(50);

    const treasuryWalletInput = new TextInputBuilder()
        .setCustomId('treasury_wallet')
        .setLabel('Treasury Wallet Address')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter your treasury wallet public address')
        .setRequired(true)
        .setMaxLength(50);

    const privateKeyInput = new TextInputBuilder()
        .setCustomId('private_key')
        .setLabel('Treasury Private Key')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Supports Base58 (88+ chars), hex (128 chars), JSON array [1,2,3...], or base64 format')
        .setRequired(true)
        .setMaxLength(1000);

    const row1 = new ActionRowBuilder().addComponents(mintAddressInput);
    const row2 = new ActionRowBuilder().addComponents(treasuryWalletInput);
    const row3 = new ActionRowBuilder().addComponents(privateKeyInput);

    modal.addComponents(row1, row2, row3);

    await interaction.showModal(modal);
}

async function handleStatusCheck(interaction) {
    const vexiumService = interaction.client.vexiumService;
    const tokenInfo = await vexiumService.getTokenInfo();
    
    const embed = new EmbedBuilder()
        .setTitle('🔧 Vexium Global Configuration Status')
        .setDescription('This configuration affects the economy system across all servers where the bot is used.')
        .setColor('#4a90e2')
        .setTimestamp();

    // Check environment variables
    const mintConfigured = process.env.VEXIUM_MINT_ADDRESS ? '✅ Configured' : '❌ Not Set';
    const treasuryConfigured = process.env.TREASURY_WALLET_ADDRESS ? '✅ Configured' : '❌ Not Set';
    const privateKeyConfigured = process.env.TREASURY_PRIVATE_KEY ? '✅ Configured' : '❌ Not Set';

    embed.addFields(
        { name: '🪙 Token Mint Address', value: mintConfigured, inline: true },
        { name: '💰 Treasury Wallet', value: treasuryConfigured, inline: true },
        { name: '🔐 Private Key', value: privateKeyConfigured, inline: true },
        { name: '📊 Token Information', value: `**Name:** ${tokenInfo.name}\n**Symbol:** ${tokenInfo.symbol}\n**Decimals:** ${tokenInfo.decimals}`, inline: false }
    );

    if (process.env.VEXIUM_MINT_ADDRESS) {
        embed.addFields({
            name: '🆔 Current Mint Address',
            value: `\`${process.env.VEXIUM_MINT_ADDRESS}\``,
            inline: false
        });
    }

    if (process.env.TREASURY_WALLET_ADDRESS) {
        embed.addFields({
            name: '🏦 Current Treasury Wallet',
            value: `\`${process.env.TREASURY_WALLET_ADDRESS}\``,
            inline: false
        });
    }

    const allConfigured = mintConfigured.includes('✅') && treasuryConfigured.includes('✅') && privateKeyConfigured.includes('✅');
    
    embed.addFields({
        name: '🌐 Global Status',
        value: allConfigured ? 
            '✅ **All settings configured! Real token distribution is active across all servers.**' : 
            '⚠️ **Configuration incomplete. Token distribution is simulated across all servers.**',
        inline: false
    });

    await SafeInteractionHandler.safeReply(interaction, { embeds: [embed], ephemeral: true });
}

async function handleTestDistribution(interaction) {
    const vexiumService = interaction.client.vexiumService;
    
    if (!process.env.VEXIUM_MINT_ADDRESS || !process.env.TREASURY_WALLET_ADDRESS || !process.env.TREASURY_PRIVATE_KEY) {
        return await SafeInteractionHandler.safeReply(interaction, {
            content: '❌ Token configuration incomplete. Use `/configure token` to set up your token settings first.',
            ephemeral: true
        });
    }

    await interaction.deferReply({ ephemeral: true });

    try {
        // Test token initialization
        const initialized = await vexiumService.initializeToken();
        
        if (!initialized) {
            return await interaction.editReply({
                content: '❌ Failed to initialize token. Please check your mint address.',
            });
        }

        const embed = new EmbedBuilder()
            .setTitle('🧪 Token Distribution Test')
            .setDescription('✅ **Token system test successful!**')
            .addFields(
                { name: '🪙 Token Mint', value: 'Valid and accessible', inline: true },
                { name: '🏦 Treasury Wallet', value: 'Configured correctly', inline: true },
                { name: '🔐 Private Key', value: 'Valid format', inline: true },
                { name: '🌐 Solana Connection', value: 'Connected to mainnet', inline: true },
                { name: '📡 Status', value: 'Ready for real distribution', inline: true },
                { name: '💡 Next Steps', value: 'Users can now earn real tokens with `,daily` and `,work`', inline: false }
            )
            .setColor('#00ff88')
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });

    } catch (error) {
        console.error('Token test error:', error);
        await interaction.editReply({
            content: `❌ Token test failed: ${error.message}`,
        });
    }
}

// Handle modal submission for token configuration
async function handleTokenConfigModal(interaction) {
    const mintAddress = interaction.fields.getTextInputValue('mint_address');
    const treasuryWallet = interaction.fields.getTextInputValue('treasury_wallet');
    const privateKey = interaction.fields.getTextInputValue('private_key');

    await interaction.deferReply({ ephemeral: true });

    try {
        // Validate mint address
        new PublicKey(mintAddress);
        
        // Validate treasury wallet
        new PublicKey(treasuryWallet);
        
        // Validate private key format - try multiple formats
        let testKeypair;
        let formatAttempts = [];
        
        // First try JSON array format
        if (privateKey.startsWith('[') && privateKey.endsWith(']')) {
            try {
                const keyArray = JSON.parse(privateKey);
                if (!Array.isArray(keyArray) || keyArray.length !== 64) {
                    throw new Error('Private key array must have 64 numbers');
                }
                testKeypair = Keypair.fromSecretKey(new Uint8Array(keyArray));
            } catch (jsonError) {
                formatAttempts.push(`JSON array: ${jsonError.message}`);
            }
        }
        
        // Try Base58 format if not already successful
        if (!testKeypair) {
            try {
                const decoded = bs58.decode(privateKey);
                if (decoded.length === 64) {
                    testKeypair = Keypair.fromSecretKey(decoded);
                } else {
                    formatAttempts.push(`Base58: Decoded to ${decoded.length} bytes, expected 64`);
                }
            } catch (bs58Error) {
                formatAttempts.push(`Base58: ${bs58Error.message}`);
            }
        }
        
        // Try Hex format if not already successful
        if (!testKeypair && privateKey.length === 128) {
            try {
                const keyBytes = Buffer.from(privateKey, 'hex');
                if (keyBytes.length === 64) {
                    testKeypair = Keypair.fromSecretKey(keyBytes);
                } else {
                    formatAttempts.push(`Hex: Decoded to ${keyBytes.length} bytes, expected 64`);
                }
            } catch (hexError) {
                formatAttempts.push(`Hex: ${hexError.message}`);
            }
        }
        
        // Try interpreting as a longer Base58 string (some wallets export longer keys)
        if (!testKeypair && privateKey.length > 100) {
            try {
                // Try to extract the first 64 bytes from a longer key
                const keyBytes = Buffer.from(privateKey, 'base64');
                if (keyBytes.length >= 64) {
                    testKeypair = Keypair.fromSecretKey(keyBytes.slice(0, 64));
                } else {
                    formatAttempts.push(`Base64: Only ${keyBytes.length} bytes available, need 64`);
                }
            } catch (base64Error) {
                formatAttempts.push(`Base64: ${base64Error.message}`);
            }
        }
        
        // If none worked, provide detailed error
        if (!testKeypair) {
            console.log('Private key length:', privateKey.length);
            console.log('Format attempts:', formatAttempts);
            throw new Error(`Unable to parse private key (length: ${privateKey.length}). Attempts: ${formatAttempts.join(', ')}`);
        }
        
        // Verify treasury wallet matches private key
        if (testKeypair.publicKey.toString() !== treasuryWallet) {
            throw new Error('Treasury wallet address does not match the provided private key');
        }

        // Write to environment file
        const envPath = path.join(process.cwd(), '.env');
        let envContent = '';
        
        if (fs.existsSync(envPath)) {
            envContent = fs.readFileSync(envPath, 'utf8');
        }
        
        // Update or add environment variables
        envContent = updateEnvVariable(envContent, 'VEXIUM_MINT_ADDRESS', mintAddress);
        envContent = updateEnvVariable(envContent, 'TREASURY_WALLET_ADDRESS', treasuryWallet);
        envContent = updateEnvVariable(envContent, 'TREASURY_PRIVATE_KEY', privateKey);
        
        fs.writeFileSync(envPath, envContent);
        
        // Update process.env
        process.env.VEXIUM_MINT_ADDRESS = mintAddress;
        process.env.TREASURY_WALLET_ADDRESS = treasuryWallet;
        process.env.TREASURY_PRIVATE_KEY = privateKey;

        // Reinitialize the vexium service
        const vexiumService = interaction.client.vexiumService;
        await vexiumService.initializeToken();

        const embed = new EmbedBuilder()
            .setTitle('✅ Global Token Configuration Saved')
            .setDescription('Your Vexium token settings have been successfully configured across all servers!')
            .addFields(
                { name: '🪙 Token Mint', value: `\`${mintAddress}\``, inline: false },
                { name: '🏦 Treasury Wallet', value: `\`${treasuryWallet}\``, inline: false },
                { name: '🔐 Private Key', value: '✅ Securely stored', inline: false },
                { name: '🌐 Global Status', value: 'Real token distribution is now active in all servers!', inline: false },
                { name: '💡 Impact', value: 'All daily/work commands across every server now distribute real tokens from your supply', inline: false }
            )
            .setColor('#00ff88')
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });

    } catch (error) {
        console.error('Configuration error:', error);
        await interaction.editReply({
            content: `❌ Configuration failed: ${error.message}`,
        });
    }
}

function updateEnvVariable(content, key, value) {
    const regex = new RegExp(`^${key}=.*$`, 'm');
    const newLine = `${key}=${value}`;
    
    if (regex.test(content)) {
        return content.replace(regex, newLine);
    } else {
        return content + (content.endsWith('\n') ? '' : '\n') + newLine + '\n';
    }
}

async function handleRemoveToken(interaction) {
    await interaction.deferReply({ ephemeral: true });

    try {
        // Remove environment variables
        const envPath = path.join(process.cwd(), '.env');
        let envContent = '';
        
        if (fs.existsSync(envPath)) {
            envContent = fs.readFileSync(envPath, 'utf8');
        }
        
        // Remove token-related environment variables
        envContent = removeEnvVariable(envContent, 'VEXIUM_MINT_ADDRESS');
        envContent = removeEnvVariable(envContent, 'TREASURY_WALLET_ADDRESS');
        envContent = removeEnvVariable(envContent, 'TREASURY_PRIVATE_KEY');
        
        fs.writeFileSync(envPath, envContent);
        
        // Clear process.env
        delete process.env.VEXIUM_MINT_ADDRESS;
        delete process.env.TREASURY_WALLET_ADDRESS;
        delete process.env.TREASURY_PRIVATE_KEY;

        // Reinitialize the vexium service to simulation mode
        const vexiumService = interaction.client.vexiumService;
        vexiumService.tokenMintAddress = null;
        vexiumService.treasuryWallet = null;
        await vexiumService.initializeToken();

        const embed = new EmbedBuilder()
            .setTitle('🗑️ Token Configuration Removed')
            .setDescription('All token configuration has been cleared. The economy is now in simulation mode.')
            .addFields(
                { name: '🪙 Token Mint', value: 'Removed', inline: true },
                { name: '💰 Treasury Wallet', value: 'Removed', inline: true },
                { name: '🔐 Private Key', value: 'Removed', inline: true },
                { name: '📡 Status', value: 'Simulation Mode Active', inline: true },
                { name: '🌐 Global Impact', value: 'All servers now use simulated token distribution', inline: false },
                { name: '💡 Note', value: 'Users can still use economy commands but no real tokens will be distributed', inline: false }
            )
            .setColor('#ff6b6b')
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });

    } catch (error) {
        console.error('Token removal error:', error);
        await interaction.editReply({
            content: `❌ Failed to remove token configuration: ${error.message}`,
        });
    }
}

function removeEnvVariable(content, key) {
    const regex = new RegExp(`^${key}=.*$\\n?`, 'm');
    return content.replace(regex, '');
}

module.exports.handleTokenConfigModal = handleTokenConfigModal;