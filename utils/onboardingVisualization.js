const { EmbedBuilder } = require('discord.js');

/**
 * Onboarding Progress Visualization Utility
 * Creates personalized visual progress charts and milestone tracking
 */
class OnboardingVisualization {
    constructor() {
        this.progressSymbols = {
            completed: '🟢',
            current: '🔵',
            upcoming: '⚪',
            milestone: '🌟',
            reward: '🎁'
        };
        
        this.badgeRarityColors = {
            common: '#95a5a6',
            uncommon: '#27ae60',
            rare: '#3498db',
            epic: '#9b59b6',
            legendary: '#f39c12'
        };
        
        this.stepCategories = {
            setup: { icon: '⚙️', color: '#34495e' },
            economy: { icon: '💰', color: '#e67e22' },
            social: { icon: '👥', color: '#3498db' },
            advanced: { icon: '🚀', color: '#9b59b6' }
        };
    }

    /**
     * Create visual progress timeline
     */
    createProgressTimeline(progress) {
        const timeline = [];
        const totalSteps = progress.totalSteps || 8;
        const completedSteps = progress.completedCount || 0;
        
        for (let i = 0; i < totalSteps; i++) {
            let symbol;
            if (i < completedSteps) {
                symbol = this.progressSymbols.completed;
            } else if (i === completedSteps) {
                symbol = this.progressSymbols.current;
            } else {
                symbol = this.progressSymbols.upcoming;
            }
            
            timeline.push(symbol);
        }
        
        return timeline.join('─');
    }

    /**
     * Create milestone progress visualization
     */
    createMilestoneChart(progress, earnedBadges) {
        const milestones = [
            { step: 2, name: 'Getting Started', reward: 'First Steps Badge' },
            { step: 4, name: 'Economy Explorer', reward: 'Trader Badge' },
            { step: 6, name: 'Social Connector', reward: 'Community Badge' },
            { step: 8, name: 'Vexium Master', reward: 'Completion Badge' }
        ];
        
        const chart = [];
        const completedCount = progress.completedCount || 0;
        
        milestones.forEach(milestone => {
            const isCompleted = completedCount >= milestone.step;
            const symbol = isCompleted ? this.progressSymbols.milestone : this.progressSymbols.upcoming;
            const status = isCompleted ? '✅' : '⏳';
            
            chart.push(`${symbol} **${milestone.name}** (${milestone.step}/8 steps) ${status}`);
            chart.push(`   ${this.progressSymbols.reward} ${milestone.reward}`);
        });
        
        return chart.join('\n');
    }

    /**
     * Create achievement progress visualization
     */
    createAchievementProgress(earnedBadges, totalBadges = 16) {
        const progressBar = this.createProgressBar(earnedBadges.length, totalBadges, 20);
        const percentage = Math.round((earnedBadges.length / totalBadges) * 100);
        
        return {
            bar: progressBar,
            percentage,
            stats: `${earnedBadges.length}/${totalBadges} badges earned (${percentage}%)`
        };
    }

    /**
     * Create visual progress bar
     */
    createProgressBar(current, total, length = 15) {
        const filled = Math.round((current / total) * length);
        const empty = length - filled;
        
        return '▰'.repeat(filled) + '▱'.repeat(empty);
    }

    /**
     * Create personalized journey map
     */
    createJourneyMap(progress, earnedBadges) {
        const journeySteps = [
            { id: 0, name: 'Welcome', category: 'setup', description: 'Account creation' },
            { id: 1, name: 'Profile Setup', category: 'setup', description: 'Personal information' },
            { id: 2, name: 'First Daily', category: 'economy', description: 'Claim rewards' },
            { id: 3, name: 'Work Experience', category: 'economy', description: 'Earn tokens' },
            { id: 4, name: 'Banking', category: 'economy', description: 'Open account' },
            { id: 5, name: 'Profile Customize', category: 'social', description: 'Personalize profile' },
            { id: 6, name: 'Explore Features', category: 'advanced', description: 'Discover tools' },
            { id: 7, name: 'Graduation', category: 'advanced', description: 'Complete journey' }
        ];
        
        const map = [];
        const completedSteps = progress.stepsCompleted || [];
        
        journeySteps.forEach(step => {
            const isCompleted = completedSteps.includes(step.id);
            const category = this.stepCategories[step.category];
            const symbol = isCompleted ? '✅' : '⏳';
            
            map.push(`${category.icon} **${step.name}** ${symbol}`);
            map.push(`   ${step.description}`);
        });
        
        return map.join('\n');
    }

    /**
     * Create badge collection visualization
     */
    createBadgeCollection(earnedBadges) {
        if (earnedBadges.length === 0) {
            return '🎯 No badges earned yet - start your journey!';
        }
        
        const groupedBadges = {};
        earnedBadges.forEach(badge => {
            const rarity = badge.rarity || 'common';
            if (!groupedBadges[rarity]) {
                groupedBadges[rarity] = [];
            }
            groupedBadges[rarity].push(badge);
        });
        
        const collection = [];
        Object.entries(groupedBadges).forEach(([rarity, badges]) => {
            const color = this.badgeRarityColors[rarity];
            collection.push(`**${rarity.toUpperCase()}** (${badges.length})`);
            badges.forEach(badge => {
                collection.push(`  ${badge.emoji || '🏆'} ${badge.name}`);
            });
        });
        
        return collection.join('\n');
    }

    /**
     * Create time-based progress insights
     */
    createProgressInsights(progress, earnedBadges) {
        const insights = [];
        const completedCount = progress.completedCount || 0;
        const totalSteps = progress.totalSteps || 8;
        const percentage = Math.round((completedCount / totalSteps) * 100);
        
        // Progress insights
        if (percentage === 100) {
            insights.push('🎉 Congratulations! You\'ve completed your onboarding journey!');
        } else if (percentage >= 75) {
            insights.push('🚀 You\'re almost there! Just a few more steps to go.');
        } else if (percentage >= 50) {
            insights.push('💪 Great progress! You\'re halfway through your journey.');
        } else if (percentage >= 25) {
            insights.push('🌱 Good start! Keep going to unlock more features.');
        } else {
            insights.push('🎯 Welcome to Vexium! Your journey is just beginning.');
        }
        
        // Badge insights
        const badgeCount = earnedBadges.length;
        if (badgeCount >= 5) {
            insights.push('🏆 Badge collector! You\'ve earned multiple achievements.');
        } else if (badgeCount >= 3) {
            insights.push('🌟 Badge enthusiast! You\'re building a nice collection.');
        } else if (badgeCount >= 1) {
            insights.push('⭐ First badge earned! Many more await you.');
        }
        
        return insights.join('\n');
    }

    /**
     * Create next steps recommendations
     */
    createNextStepsRecommendations(progress, earnedBadges) {
        const recommendations = [];
        const completedSteps = progress.stepsCompleted || [];
        const earnedBadgeNames = earnedBadges.map(badge => badge.name);
        
        // Step-based recommendations
        if (!completedSteps.includes(2)) {
            recommendations.push('💰 Use `/daily` to claim your first daily rewards');
        }
        if (!completedSteps.includes(3)) {
            recommendations.push('👷 Try `/work` to start earning tokens through jobs');
        }
        if (!completedSteps.includes(4)) {
            recommendations.push('🏦 Use `/acc` to open your bank account');
        }
        
        // Badge-based recommendations
        if (!earnedBadgeNames.includes('Hard Worker')) {
            recommendations.push('🎯 Complete more work tasks to earn the Hard Worker badge');
        }
        if (!earnedBadgeNames.includes('Banker')) {
            recommendations.push('💳 Open a bank account to earn the Banker badge');
        }
        if (!earnedBadgeNames.includes('Profile Creator')) {
            recommendations.push('✨ Customize your profile to earn the Profile Creator badge');
        }
        
        return recommendations.slice(0, 3); // Show top 3 recommendations
    }

    /**
     * Create comprehensive progress embed
     */
    createProgressVisualizationEmbed(userId, progress, earnedBadges) {
        const timeline = this.createProgressTimeline(progress);
        const milestoneChart = this.createMilestoneChart(progress, earnedBadges);
        const achievementProgress = this.createAchievementProgress(earnedBadges);
        const badgeCollection = this.createBadgeCollection(earnedBadges);
        const insights = this.createProgressInsights(progress, earnedBadges);
        const nextSteps = this.createNextStepsRecommendations(progress, earnedBadges);
        
        const embed = new EmbedBuilder()
            .setTitle('📊 Your Onboarding Journey')
            .setDescription(`Welcome to your personalized progress dashboard!\n\n${insights}`)
            .setColor('#3498db')
            .setTimestamp();
        
        // Progress timeline
        embed.addFields({
            name: '🛤️ Progress Timeline',
            value: `${timeline}\n**${progress.completedCount || 0}/${progress.totalSteps || 8}** steps completed`,
            inline: false
        });
        
        // Milestone chart
        embed.addFields({
            name: '🎯 Milestone Progress',
            value: milestoneChart,
            inline: false
        });
        
        // Achievement progress
        embed.addFields({
            name: '🏆 Achievement Progress',
            value: `${achievementProgress.bar}\n${achievementProgress.stats}`,
            inline: false
        });
        
        // Badge collection
        if (earnedBadges.length > 0) {
            embed.addFields({
                name: '🎖️ Your Badge Collection',
                value: badgeCollection,
                inline: false
            });
        }
        
        // Next steps
        if (nextSteps.length > 0) {
            embed.addFields({
                name: '➡️ Recommended Next Steps',
                value: nextSteps.join('\n'),
                inline: false
            });
        }
        
        return embed;
    }

    /**
     * Create step-by-step visual guide
     */
    createStepGuide(currentStep, totalSteps) {
        const guide = [];
        
        for (let i = 0; i < totalSteps; i++) {
            let line = '';
            
            if (i < currentStep) {
                line = `${this.progressSymbols.completed} Step ${i + 1} - Completed`;
            } else if (i === currentStep) {
                line = `${this.progressSymbols.current} Step ${i + 1} - Current`;
            } else {
                line = `${this.progressSymbols.upcoming} Step ${i + 1} - Upcoming`;
            }
            
            guide.push(line);
        }
        
        return guide.join('\n');
    }

    /**
     * Create animated progress celebration
     */
    createProgressCelebration(completedStep) {
        const celebrations = [
            '🎉 Amazing! You completed another step!',
            '🌟 Fantastic progress! Keep it up!',
            '🚀 You\'re on fire! Great work!',
            '💪 Outstanding! You\'re getting stronger!',
            '🏆 Excellent! Another milestone reached!'
        ];
        
        const celebration = celebrations[Math.floor(Math.random() * celebrations.length)];
        return `${celebration}\n\n**Step ${completedStep + 1}** is now complete! 🎊`;
    }
}

module.exports = OnboardingVisualization;