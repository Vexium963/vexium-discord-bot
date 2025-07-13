const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const NumberFormatter = require('./numberFormatter');

class ChartGenerator {
    constructor() {
        this.chartTypes = {
            BALANCE_GROWTH: 'balance_growth',
            INTEREST_TIMELINE: 'interest_timeline',
            PROJECTED_EARNINGS: 'projected_earnings'
        };
    }

    /**
     * Generate ASCII chart for bank balance growth
     */
    generateBalanceGrowthChart(currentBalance, depositDate, days = 365) {
        const chart = [];
        const depositTime = new Date(depositDate);
        const now = new Date();
        const daysPassed = Math.floor((now - depositTime) / (1000 * 60 * 60 * 24));
        
        // Generate chart data points
        const dataPoints = [];
        for (let day = 0; day <= days; day += 30) {
            let balance = currentBalance;
            
            // Add 5% bonus at day 180 if reached
            if (day >= 180) {
                balance = currentBalance * 1.05;
            }
            
            dataPoints.push({
                day: day,
                balance: balance,
                reached: day <= daysPassed
            });
        }

        // Create ASCII chart
        const maxBalance = Math.max(...dataPoints.map(p => p.balance));
        const chartHeight = 8;
        const chartWidth = 24;
        
        // Chart header
        chart.push('```');
        chart.push('📊 Bank Balance Growth Timeline');
        chart.push('');
        
        // Y-axis labels and chart
        for (let row = chartHeight; row >= 0; row--) {
            const value = (row / chartHeight) * maxBalance;
            const valueStr = this.formatBalance(value).padStart(8);
            
            let line = `${valueStr} │`;
            
            for (let col = 0; col < dataPoints.length; col++) {
                const point = dataPoints[col];
                const normalizedValue = (point.balance / maxBalance) * chartHeight;
                
                if (Math.abs(normalizedValue - row) < 0.5) {
                    if (point.reached) {
                        line += point.day === 180 ? '🎯' : '●';
                    } else {
                        line += point.day === 180 ? '⭐' : '○';
                    }
                } else {
                    line += ' ';
                }
            }
            
            chart.push(line);
        }
        
        // X-axis
        chart.push('        └' + '─'.repeat(chartWidth));
        
        // X-axis labels
        let xLabels = '         ';
        for (let i = 0; i < dataPoints.length; i++) {
            const point = dataPoints[i];
            if (i % 2 === 0) {
                xLabels += `${point.day}d`.padEnd(3);
            }
        }
        chart.push(xLabels);
        
        chart.push('');
        chart.push('Legend: ● Current | ○ Future | 🎯 Bonus Day | ⭐ Bonus Target');
        chart.push('```');
        
        return chart.join('\n');
    }

    /**
     * Generate interest timeline visualization
     */
    generateInterestTimeline(currentBalance, depositDate) {
        const timeline = [];
        const depositTime = new Date(depositDate);
        const now = new Date();
        const daysPassed = Math.floor((now - depositTime) / (1000 * 60 * 60 * 24));
        const daysRemaining = Math.max(0, 180 - daysPassed);
        
        timeline.push('```');
        timeline.push('⏰ Interest Timeline Progress');
        timeline.push('');
        
        // Progress bar
        const progressWidth = 20;
        const progress = Math.min(daysPassed / 180, 1);
        const filledBars = Math.floor(progress * progressWidth);
        const emptyBars = progressWidth - filledBars;
        
        const progressBar = '█'.repeat(filledBars) + '░'.repeat(emptyBars);
        timeline.push(`Progress: [${progressBar}] ${(progress * 100).toFixed(1)}%`);
        timeline.push('');
        
        // Timeline milestones
        const milestones = [
            { day: 0, label: 'Deposit Made', icon: '🏦' },
            { day: 30, label: '1 Month', icon: '📅' },
            { day: 60, label: '2 Months', icon: '📅' },
            { day: 90, label: '3 Months', icon: '📅' },
            { day: 120, label: '4 Months', icon: '📅' },
            { day: 150, label: '5 Months', icon: '📅' },
            { day: 180, label: '5% BONUS!', icon: '🎯' }
        ];
        
        milestones.forEach(milestone => {
            const status = daysPassed >= milestone.day ? '✅' : '⏳';
            const daysUntil = milestone.day - daysPassed;
            const timeInfo = daysPassed >= milestone.day 
                ? 'Completed' 
                : `${daysUntil} days remaining`;
            
            timeline.push(`${status} Day ${milestone.day}: ${milestone.icon} ${milestone.label} (${timeInfo})`);
        });
        
        timeline.push('');
        
        if (daysRemaining > 0) {
            timeline.push(`💰 Bonus Amount: ${NumberFormatter.formatVexium(currentBalance * 0.05)}`);
            timeline.push(`🕐 Days Until Bonus: ${NumberFormatter.formatDuration(daysRemaining)}`);
        } else {
            timeline.push(`🎉 Bonus Eligible! Claim your ${NumberFormatter.formatVexium(currentBalance * 0.05)} bonus!`);
        }
        
        timeline.push('```');
        
        return timeline.join('\n');
    }

    /**
     * Generate projected earnings visualization
     */
    generateProjectedEarnings(currentBalance, depositDate) {
        const projections = [];
        const depositTime = new Date(depositDate);
        const now = new Date();
        const daysPassed = Math.floor((now - depositTime) / (1000 * 60 * 60 * 24));
        
        projections.push('```');
        projections.push('💹 Projected Earnings Calculator');
        projections.push('');
        
        // Different scenarios
        const scenarios = [
            { label: 'Current Balance', amount: currentBalance, bonus: 0 },
            { label: 'With 5% Bonus', amount: currentBalance, bonus: currentBalance * 0.05 },
            { label: 'If You Deposit $100 More', amount: currentBalance + 100, bonus: (currentBalance + 100) * 0.05 },
            { label: 'If You Deposit $500 More', amount: currentBalance + 500, bonus: (currentBalance + 500) * 0.05 }
        ];
        
        scenarios.forEach(scenario => {
            const total = scenario.amount + scenario.bonus;
            const earning = scenario.bonus;
            
            projections.push(`${scenario.label}:`);
            projections.push(`  Base: ${NumberFormatter.formatVexium(scenario.amount)}`);
            projections.push(`  Bonus: ${NumberFormatter.formatVexium(earning)}`);
            projections.push(`  Total: ${NumberFormatter.formatVexium(total)}`);
            projections.push('');
        });
        
        // Best strategy recommendation
        if (daysPassed < 180) {
            projections.push('💡 Strategy Tip:');
            projections.push(`  - Keep your balance for ${NumberFormatter.formatDuration(180 - daysPassed)} more`);
            projections.push('  - Consider depositing more before the bonus period');
            projections.push('  - Avoid withdrawals to maintain bonus eligibility');
        } else {
            projections.push('🎯 You\'re eligible for the 5% bonus!');
            projections.push('  - Your bonus waiting period is complete');
            projections.push('  - Contact support to claim your bonus');
        }
        
        projections.push('```');
        
        return projections.join('\n');
    }

    /**
     * Create animated chart embed
     */
    async createAnimatedChartEmbed(chartType, currentBalance, depositDate, userId) {
        const embed = new EmbedBuilder()
            .setColor('#2ecc71')
            .setTimestamp()
            .setFooter({ text: `User ID: ${userId}` });

        switch (chartType) {
            case this.chartTypes.BALANCE_GROWTH:
                embed.setTitle('📈 Bank Balance Growth Chart')
                    .setDescription('Watch your balance grow over time with our 180-day bonus system!')
                    .addFields({
                        name: 'Interactive Growth Chart',
                        value: this.generateBalanceGrowthChart(currentBalance, depositDate),
                        inline: false
                    });
                break;

            case this.chartTypes.INTEREST_TIMELINE:
                embed.setTitle('⏰ Interest Timeline')
                    .setDescription('Track your progress toward the 5% bonus milestone')
                    .addFields({
                        name: 'Timeline Progress',
                        value: this.generateInterestTimeline(currentBalance, depositDate),
                        inline: false
                    });
                break;

            case this.chartTypes.PROJECTED_EARNINGS:
                embed.setTitle('💹 Projected Earnings')
                    .setDescription('See potential earnings and optimize your savings strategy')
                    .addFields({
                        name: 'Earnings Scenarios',
                        value: this.generateProjectedEarnings(currentBalance, depositDate),
                        inline: false
                    });
                break;
        }

        return embed;
    }

    /**
     * Create interactive chart buttons
     */
    createChartButtons() {
        return new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('chart_balance_growth')
                    .setLabel('Growth Chart')
                    .setStyle(ButtonStyle.Primary)
                    .setEmoji('📈'),
                new ButtonBuilder()
                    .setCustomId('chart_interest_timeline')
                    .setLabel('Timeline')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('⏰'),
                new ButtonBuilder()
                    .setCustomId('chart_projected_earnings')
                    .setLabel('Projections')
                    .setStyle(ButtonStyle.Success)
                    .setEmoji('💹'),
                new ButtonBuilder()
                    .setCustomId('chart_refresh')
                    .setLabel('Refresh')
                    .setStyle(ButtonStyle.Secondary)
                    .setEmoji('🔄')
            );
    }

    /**
     * Format balance for display
     */
    formatBalance(balance) {
        return NumberFormatter.formatBalanceForChart(balance);
    }

    /**
     * Create animated loading transition
     */
    async createLoadingAnimation(interaction) {
        const frames = [
            '⠋ Loading chart...',
            '⠙ Loading chart...',
            '⠹ Loading chart...',
            '⠸ Loading chart...',
            '⠼ Loading chart...',
            '⠴ Loading chart...',
            '⠦ Loading chart...',
            '⠧ Loading chart...',
            '⠇ Loading chart...',
            '⠏ Loading chart...'
        ];

        const embed = new EmbedBuilder()
            .setTitle('📊 Interest Visualization')
            .setDescription(frames[0])
            .setColor('#3498db');

        await interaction.editReply({ embeds: [embed] });

        // Animate loading
        for (let i = 1; i < frames.length; i++) {
            await new Promise(resolve => setTimeout(resolve, 100));
            embed.setDescription(frames[i]);
            try {
                await interaction.editReply({ embeds: [embed] });
            } catch (error) {
                // Ignore animation errors
                break;
            }
        }
    }
}

module.exports = ChartGenerator;