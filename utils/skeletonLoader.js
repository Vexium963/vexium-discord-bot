const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

class SkeletonLoader {
    constructor() {
        this.skeletonChars = {
            line: '█',
            fade: ['░', '▒', '▓', '█'],
            dots: ['⚪', '⚫', '🔘', '⚪'],
            bars: ['▁', '▂', '▃', '▄', '▅', '▆', '▇', '█'],
            waves: ['▬', '▭', '▮', '▯']
        };
        this.animationFrame = 0;
    }

    /**
     * Create a skeleton placeholder for command loading
     */
    createCommandSkeleton(title = 'Loading...', description = null) {
        const skeletonDescription = description || this.createTextSkeleton(2, 40);
        
        return new EmbedBuilder()
            .setTitle(`⏳ ${title}`)
            .setDescription(skeletonDescription)
            .setColor('#36393f')
            .setTimestamp();
    }

    /**
     * Create skeleton for economy commands (balance, daily, work)
     */
    createEconomySkeleton() {
        const balanceLine = this.createLineSkeleton(15, '💰');
        const rewardLine = this.createLineSkeleton(20, '🎁');
        const statusLine = this.createLineSkeleton(12, '⚡');
        
        return new EmbedBuilder()
            .setTitle('💼 Loading Economy Data')
            .setDescription('Fetching your financial information...')
            .addFields(
                { name: '💰 Balance', value: balanceLine, inline: true },
                { name: '🎁 Rewards', value: rewardLine, inline: true },
                { name: '⚡ Status', value: statusLine, inline: true }
            )
            .setColor('#36393f')
            .setTimestamp();
    }

    /**
     * Create skeleton for profile commands
     */
    createProfileSkeleton() {
        const nameLine = this.createLineSkeleton(18, '👤');
        const levelLine = this.createLineSkeleton(8, '📊');
        const badgesLine = this.createLineSkeleton(25, '🏆');
        
        return new EmbedBuilder()
            .setTitle('👤 Loading Profile')
            .setDescription('Retrieving user profile information...')
            .addFields(
                { name: '👤 User Info', value: nameLine, inline: false },
                { name: '📊 Level', value: levelLine, inline: true },
                { name: '🏆 Badges', value: badgesLine, inline: true }
            )
            .setColor('#36393f')
            .setTimestamp();
    }

    /**
     * Create skeleton for marketplace commands
     */
    createMarketplaceSkeleton() {
        const items = [];
        for (let i = 0; i < 3; i++) {
            items.push({
                name: `${this.createLineSkeleton(15, '🛍️')}`,
                value: `${this.createLineSkeleton(20, '💎')}`,
                inline: true
            });
        }
        
        return new EmbedBuilder()
            .setTitle('🛒 Loading Marketplace')
            .setDescription('Fetching available items and listings...')
            .addFields(items)
            .setColor('#36393f')
            .setTimestamp();
    }

    /**
     * Create skeleton for NFT commands
     */
    createNFTSkeleton() {
        const collectionLine = this.createLineSkeleton(22, '🎨');
        const floorLine = this.createLineSkeleton(12, '💎');
        const volumeLine = this.createLineSkeleton(16, '📈');
        
        return new EmbedBuilder()
            .setTitle('🎨 Loading NFT Data')
            .setDescription('Fetching collection and marketplace information...')
            .addFields(
                { name: '🎨 Collection', value: collectionLine, inline: false },
                { name: '💎 Floor Price', value: floorLine, inline: true },
                { name: '📈 Volume', value: volumeLine, inline: true }
            )
            .setColor('#36393f')
            .setTimestamp();
    }

    /**
     * Create skeleton for banking commands
     */
    createBankingSkeleton() {
        const accountLine = this.createLineSkeleton(18, '🏦');
        const balanceLine = this.createLineSkeleton(15, '💰');
        const interestLine = this.createLineSkeleton(10, '📊');
        const loanLine = this.createLineSkeleton(12, '💳');
        
        return new EmbedBuilder()
            .setTitle('🏦 Loading Banking Data')
            .setDescription('Accessing your financial accounts...')
            .addFields(
                { name: '🏦 Account', value: accountLine, inline: false },
                { name: '💰 Balance', value: balanceLine, inline: true },
                { name: '📊 Interest', value: interestLine, inline: true },
                { name: '💳 Loans', value: loanLine, inline: true }
            )
            .setColor('#36393f')
            .setTimestamp();
    }

    /**
     * Create skeleton for leaderboard commands
     */
    createLeaderboardSkeleton() {
        const positions = [];
        for (let i = 1; i <= 5; i++) {
            const medal = i === 1 ? '🥇' : i === 2 ? '🥈' : i === 3 ? '🥉' : '🏅';
            positions.push({
                name: `${medal} Position ${i}`,
                value: this.createLineSkeleton(20, '👤'),
                inline: false
            });
        }
        
        return new EmbedBuilder()
            .setTitle('🏆 Loading Leaderboard')
            .setDescription('Calculating rankings and statistics...')
            .addFields(positions)
            .setColor('#36393f')
            .setTimestamp();
    }

    /**
     * Create skeleton for list-based commands
     */
    createListSkeleton(title, itemCount = 5, emoji = '📋') {
        const items = [];
        for (let i = 0; i < itemCount; i++) {
            items.push({
                name: `${emoji} Item ${i + 1}`,
                value: this.createLineSkeleton(Math.floor(Math.random() * 20) + 10),
                inline: true
            });
        }
        
        return new EmbedBuilder()
            .setTitle(`⏳ ${title}`)
            .setDescription('Loading information...')
            .addFields(items)
            .setColor('#36393f')
            .setTimestamp();
    }

    /**
     * Create animated skeleton with moving elements
     */
    createAnimatedSkeleton(title, duration = 2000) {
        const frames = [];
        const frameCount = 8;
        
        for (let i = 0; i < frameCount; i++) {
            const progress = (i / frameCount) * 100;
            const progressBar = this.createProgressSkeleton(progress);
            
            frames.push(new EmbedBuilder()
                .setTitle(`⏳ ${title}`)
                .setDescription(`Processing... ${Math.round(progress)}%`)
                .addFields(
                    { name: '📊 Progress', value: progressBar, inline: false },
                    { name: '⚡ Status', value: this.createWaveSkeleton(i), inline: true }
                )
                .setColor('#36393f')
                .setTimestamp());
        }
        
        return frames;
    }

    /**
     * Create skeleton buttons that show loading states
     */
    createSkeletonButtons(buttonCount = 3) {
        const buttons = [];
        for (let i = 0; i < buttonCount; i++) {
            buttons.push(
                new ButtonBuilder()
                    .setCustomId(`skeleton_button_${i}`)
                    .setLabel(`⏳ Loading...`)
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(true)
            );
        }
        
        return new ActionRowBuilder().addComponents(buttons);
    }

    /**
     * Create text skeleton with varying line lengths
     */
    createTextSkeleton(lines = 3, maxLength = 50) {
        const skeletonLines = [];
        for (let i = 0; i < lines; i++) {
            const length = Math.floor(Math.random() * maxLength) + 10;
            skeletonLines.push(this.createLineSkeleton(length));
        }
        return skeletonLines.join('\n');
    }

    /**
     * Create a single line skeleton
     */
    createLineSkeleton(length, prefix = '') {
        const fadeIndex = this.animationFrame % this.skeletonChars.fade.length;
        const char = this.skeletonChars.fade[fadeIndex];
        const line = char.repeat(length);
        return prefix ? `${prefix} ${line}` : line;
    }

    /**
     * Create progress bar skeleton
     */
    createProgressSkeleton(percentage) {
        const totalBars = 20;
        const filledBars = Math.floor((percentage / 100) * totalBars);
        const emptyBars = totalBars - filledBars;
        
        const filled = this.skeletonChars.bars[7].repeat(filledBars);
        const empty = this.skeletonChars.bars[0].repeat(emptyBars);
        
        return `${filled}${empty} ${Math.round(percentage)}%`;
    }

    /**
     * Create wave animation skeleton
     */
    createWaveSkeleton(frame) {
        const wave = this.skeletonChars.waves[frame % this.skeletonChars.waves.length];
        return wave.repeat(15);
    }

    /**
     * Create pulsing dots skeleton
     */
    createDotsSkeleton(frame) {
        const dots = [];
        for (let i = 0; i < 5; i++) {
            const dotIndex = (frame + i) % this.skeletonChars.dots.length;
            dots.push(this.skeletonChars.dots[dotIndex]);
        }
        return dots.join(' ');
    }

    /**
     * Create skeleton for table/grid layouts
     */
    createTableSkeleton(columns = 3, rows = 4) {
        const table = [];
        for (let row = 0; row < rows; row++) {
            const rowData = [];
            for (let col = 0; col < columns; col++) {
                rowData.push(this.createLineSkeleton(8 + Math.floor(Math.random() * 5)));
            }
            table.push(rowData.join(' | '));
        }
        return table.join('\n');
    }

    /**
     * Create skeleton for card-based layouts
     */
    createCardSkeleton(cardCount = 3) {
        const cards = [];
        for (let i = 0; i < cardCount; i++) {
            cards.push({
                name: `${this.createLineSkeleton(15, '🎴')}`,
                value: `${this.createLineSkeleton(25)}\n${this.createLineSkeleton(18)}\n${this.createLineSkeleton(12)}`,
                inline: true
            });
        }
        return cards;
    }

    /**
     * Animate skeleton loading with multiple frames
     */
    async animateSkeletonLoading(interaction, skeletonFrames, duration = 2000) {
        const frameDelay = duration / skeletonFrames.length;
        
        for (let i = 0; i < skeletonFrames.length; i++) {
            this.animationFrame = i;
            
            if (i === 0) {
                if (interaction.reply) {
                    await interaction.reply({ embeds: [skeletonFrames[i]] });
                } else if (interaction.channel) {
                    const message = await interaction.channel.send({ embeds: [skeletonFrames[i]] });
                    interaction.lastMessage = message;
                }
            } else {
                if (interaction.editReply) {
                    await interaction.editReply({ embeds: [skeletonFrames[i]] });
                } else if (interaction.lastMessage) {
                    await interaction.lastMessage.edit({ embeds: [skeletonFrames[i]] });
                }
            }
            
            if (i < skeletonFrames.length - 1) {
                await this.sleep(frameDelay);
            }
        }
    }

    /**
     * Create skeleton transition from loading to content
     */
    async createSkeletonTransition(interaction, skeletonEmbed, finalEmbed, options = {}) {
        const transitionDuration = options.duration || 1500;
        const steps = options.steps || 6;
        const stepDelay = transitionDuration / steps;
        
        // Show initial skeleton
        if (interaction.reply) {
            await interaction.reply({ embeds: [skeletonEmbed] });
        } else if (interaction.channel) {
            const message = await interaction.channel.send({ embeds: [skeletonEmbed] });
            interaction.lastMessage = message;
        }
        
        // Create transition frames
        for (let step = 1; step <= steps; step++) {
            const progress = (step / steps) * 100;
            const transitionEmbed = new EmbedBuilder(skeletonEmbed)
                .setTitle(`⏳ Loading... ${Math.round(progress)}%`)
                .setDescription(`Processing data... ${this.createProgressSkeleton(progress)}`);
            
            if (interaction.editReply) {
                await interaction.editReply({ embeds: [transitionEmbed] });
            } else if (interaction.lastMessage) {
                await interaction.lastMessage.edit({ embeds: [transitionEmbed] });
            }
            
            await this.sleep(stepDelay);
        }
        
        // Show final content
        if (interaction.editReply) {
            await interaction.editReply({ embeds: [finalEmbed] });
        } else if (interaction.lastMessage) {
            await interaction.lastMessage.edit({ embeds: [finalEmbed] });
        }
    }

    /**
     * Get skeleton for specific command types
     */
    getSkeletonForCommand(commandName) {
        const commandSkeletons = {
            // Economy commands
            'daily': () => this.createEconomySkeleton(),
            'work': () => this.createEconomySkeleton(),
            'economy': () => this.createEconomySkeleton(),
            'walletbalance': () => this.createEconomySkeleton(),
            
            // Banking commands
            'acc': () => this.createBankingSkeleton(),
            'deposit': () => this.createBankingSkeleton(),
            'withdraw': () => this.createBankingSkeleton(),
            'loan': () => this.createBankingSkeleton(),
            'invest': () => this.createBankingSkeleton(),
            'stake': () => this.createBankingSkeleton(),
            
            // Profile commands
            'profile': () => this.createProfileSkeleton(),
            'leaderboard': () => this.createLeaderboardSkeleton(),
            
            // Marketplace commands
            'marketplace': () => this.createMarketplaceSkeleton(),
            'nftmarketplace': () => this.createNFTSkeleton(),
            
            // NFT commands
            'nft': () => this.createNFTSkeleton(),
            
            // List commands
            'help': () => this.createListSkeleton('Loading Help', 8, '📖'),
            'portfolio': () => this.createListSkeleton('Loading Portfolio', 5, '📊'),
            'treasury': () => this.createListSkeleton('Loading Treasury', 3, '💰')
        };
        
        const skeletonFunction = commandSkeletons[commandName];
        return skeletonFunction ? skeletonFunction() : this.createCommandSkeleton(`Loading ${commandName}...`);
    }

    /**
     * Sleep utility for animations
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Create skeleton with shimmer effect
     */
    createShimmerSkeleton(title, fieldCount = 3) {
        const shimmerFrame = this.animationFrame % 4;
        const shimmerChars = ['░', '▒', '▓', '█'];
        
        const fields = [];
        for (let i = 0; i < fieldCount; i++) {
            const shimmerIndex = (shimmerFrame + i) % shimmerChars.length;
            const shimmerChar = shimmerChars[shimmerIndex];
            fields.push({
                name: `${shimmerChar.repeat(10)}`,
                value: `${shimmerChar.repeat(20)}`,
                inline: true
            });
        }
        
        return new EmbedBuilder()
            .setTitle(`✨ ${title}`)
            .setDescription('Loading with shimmer effect...')
            .addFields(fields)
            .setColor('#36393f')
            .setTimestamp();
    }

    /**
     * Update animation frame (call this periodically)
     */
    updateFrame() {
        this.animationFrame++;
        if (this.animationFrame > 1000) this.animationFrame = 0;
    }
}

module.exports = SkeletonLoader;