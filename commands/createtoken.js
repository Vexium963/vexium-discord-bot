const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('createtoken')
        .setDescription('Step-by-step guide to create your Vexium token')
        .addStringOption(option =>
            option.setName('platform')
                .setDescription('Choose token creation platform')
                .setRequired(false)
                .addChoices(
                    { name: 'Pump.fun (Easiest)', value: 'pump' },
                    { name: 'Token Tool (Advanced)', value: 'tokentool' },
                    { name: 'Solana Token Creator', value: 'solana' },
                    { name: 'Show All Options', value: 'all' }
                )),

    async execute(interaction) {
        await interaction.deferReply();

        const platform = interaction.options.getString('platform') || 'all';
        const treasuryWallet = process.env.TREASURY_WALLET_ADDRESS || 'YOUR_TREASURY_WALLET_ADDRESS';

        if (platform === 'pump' || platform === 'all') {
            const pumpEmbed = new EmbedBuilder()
                .setTitle('🚀 Pump.fun - Easiest Method')
                .setDescription('**Cost: ~$2-5 | Time: 5 minutes**')
                .addFields(
                    {
                        name: '1️⃣ Visit Pump.fun',
                        value: '• Go to [pump.fun](https://pump.fun)\n• Connect your Solana wallet (Phantom recommended)',
                        inline: false
                    },
                    {
                        name: '2️⃣ Create Token',
                        value: '• Click "Create a coin"\n• Name: Vexium\n• Symbol: VEXIUM\n• Upload image/logo\n• Write description',
                        inline: false
                    },
                    {
                        name: '3️⃣ Initial Purchase',
                        value: '• Buy some of your own token (creates initial liquidity)\n• Recommend: 0.1-0.5 SOL purchase\n• This gives you tokens to transfer to treasury',
                        inline: false
                    },
                    {
                        name: '4️⃣ Transfer to Treasury',
                        value: `• Send tokens to treasury wallet:\n\`${treasuryWallet}\`\n• Keep some for trading/liquidity`,
                        inline: false
                    },
                    {
                        name: '✅ Pros',
                        value: '• Very easy and fast\n• Automatic liquidity creation\n• Low cost\n• No technical knowledge needed',
                        inline: true
                    },
                    {
                        name: '❌ Cons',
                        value: '• Less control over tokenomics\n• Must buy tokens instead of minting\n• Pump.fun takes fees',
                        inline: true
                    }
                )
                .setColor('#ff6b6b')
                .setFooter({ text: 'Recommended for beginners' });

            await interaction.editReply({ embeds: [pumpEmbed] });
        }

        if (platform === 'tokentool' || platform === 'all') {
            const tokenToolEmbed = new EmbedBuilder()
                .setTitle('🛠️ Token Tool - Full Control')
                .setDescription('**Cost: ~$50-100 | Time: 10 minutes**')
                .addFields(
                    {
                        name: '1️⃣ Visit Token Tool',
                        value: '• Go to [token-tool.app](https://token-tool.app)\n• Connect your Solana wallet',
                        inline: false
                    },
                    {
                        name: '2️⃣ Token Details',
                        value: '• Name: Vexium\n• Symbol: VEXIUM\n• Decimals: 9\n• Supply: 1,000,000,000 (1 billion)\n• Upload image/metadata',
                        inline: false
                    },
                    {
                        name: '3️⃣ Initial Distribution',
                        value: `• Mint 600M tokens to treasury:\n\`${treasuryWallet}\`\n• Mint 400M to your wallet\n• OR mint 100% to yourself then transfer`,
                        inline: false
                    },
                    {
                        name: '4️⃣ Create Liquidity (Optional)',
                        value: '• Use Raydium or Orca\n• Pair some tokens with SOL\n• Recommended: 100M tokens + 5-10 SOL',
                        inline: false
                    },
                    {
                        name: '✅ Pros',
                        value: '• Complete control over tokenomics\n• Free minting during creation\n• Professional token setup\n• Can revoke mint authority',
                        inline: true
                    },
                    {
                        name: '❌ Cons',
                        value: '• Higher cost\n• More technical\n• Manual liquidity setup\n• Requires more SOL',
                        inline: true
                    }
                )
                .setColor('#4ecdc4')
                .setFooter({ text: 'Recommended for serious projects' });

            if (platform === 'tokentool') {
                await interaction.editReply({ embeds: [tokenToolEmbed] });
            } else {
                await interaction.followUp({ embeds: [tokenToolEmbed] });
            }
        }

        if (platform === 'solana' || platform === 'all') {
            const solanaEmbed = new EmbedBuilder()
                .setTitle('⚡ Solana Token Creator')
                .setDescription('**Cost: ~$20-50 | Time: 15 minutes**')
                .addFields(
                    {
                        name: '1️⃣ Visit Solana Token Creator',
                        value: '• Go to [solana-token-creator.com](https://solana-token-creator.com)\n• Connect wallet',
                        inline: false
                    },
                    {
                        name: '2️⃣ Configure Token',
                        value: '• Token Name: Vexium\n• Symbol: VEXIUM\n• Total Supply: 1,000,000,000\n• Decimals: 9\n• Add metadata/image',
                        inline: false
                    },
                    {
                        name: '3️⃣ Mint Distribution',
                        value: `• Choose "Custom Distribution"\n• Treasury: 600,000,000 tokens\n• Address: \`${treasuryWallet}\`\n• Your wallet: 400,000,000 tokens`,
                        inline: false
                    },
                    {
                        name: '4️⃣ Set Up Trading',
                        value: '• Use Jupiter or Raydium for liquidity\n• Create trading pairs\n• Set initial price',
                        inline: false
                    },
                    {
                        name: '✅ Pros',
                        value: '• Good balance of control and ease\n• Reasonable cost\n• Multiple distribution options\n• Good documentation',
                        inline: true
                    },
                    {
                        name: '❌ Cons',
                        value: '• More complex than Pump.fun\n• Requires manual liquidity setup\n• Higher learning curve',
                        inline: true
                    }
                )
                .setColor('#9b59b6')
                .setFooter({ text: 'Good middle ground option' });

            if (platform === 'solana') {
                await interaction.editReply({ embeds: [solanaEmbed] });
            } else {
                await interaction.followUp({ embeds: [solanaEmbed] });
            }
        }

        if (platform === 'all') {
            const summaryEmbed = new EmbedBuilder()
                .setTitle('📋 Quick Comparison')
                .setDescription('Choose based on your needs and budget')
                .addFields(
                    {
                        name: '🏆 Recommended for Most Users',
                        value: '**Pump.fun** - Easiest, cheapest, fastest\nPerfect for getting started quickly',
                        inline: false
                    },
                    {
                        name: '💼 For Serious Projects',
                        value: '**Token Tool** - Full control, professional setup\nBest for long-term projects',
                        inline: false
                    },
                    {
                        name: '⚖️ Middle Ground',
                        value: '**Solana Token Creator** - Good balance\nMore control than Pump.fun, easier than Token Tool',
                        inline: false
                    },
                    {
                        name: '🔑 Remember',
                        value: `After creation, transfer tokens to your treasury wallet:\n\`${treasuryWallet}\`\nThen use \`/configure\` to set up the bot`,
                        inline: false
                    }
                )
                .setColor('#f39c12')
                .setTimestamp();

            await interaction.followUp({ embeds: [summaryEmbed] });
        }
    }
};