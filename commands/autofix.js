const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const SafeInteractionHandler = require('../utils/safeInteraction');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('autofix')
        .setDescription('🔧 View auto-fix system status and recent fixes')
        .addSubcommand(subcommand =>
            subcommand
                .setName('status')
                .setDescription('View auto-fix system status')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('report')
                .setDescription('Get detailed error and fix report')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('clear')
                .setDescription('Clear error logs (admin only)')
        ),

    async execute(interaction) {
        const subcommand = interaction.options.getSubcommand();
        const autoFixer = interaction.client.autoFixer;
        
        if (!autoFixer) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ Auto-fix system is not available.',
                ephemeral: true
            });
        }

        switch (subcommand) {
            case 'status':
                await this.showStatus(interaction, autoFixer);
                break;
            case 'report':
                await this.showReport(interaction, autoFixer);
                break;
            case 'clear':
                await this.clearLogs(interaction, autoFixer);
                break;
        }
    },

    async showStatus(interaction, autoFixer) {
        const report = autoFixer.getErrorReport();
        
        const statusEmbed = new EmbedBuilder()
            .setTitle('🔧 Auto-Fix System Status')
            .setDescription('Real-time monitoring and automatic error fixing')
            .setColor('#00ff00')
            .addFields(
                {
                    name: '📊 System Health',
                    value: `✅ **Status:** Active\n🔄 **Monitoring:** All Commands\n⚡ **Response Time:** <15s`,
                    inline: true
                },
                {
                    name: '📈 Recent Activity',
                    value: `🚨 **Recent Errors:** ${report.recentErrors.length}\n🔧 **Fix Attempts:** ${report.fixAttempts.length}\n✅ **Success Rate:** ${this.calculateSuccessRate(report)}%`,
                    inline: true
                },
                {
                    name: '🛠️ Auto-Fix Features',
                    value: `• Command timeout detection\n• Interaction error handling\n• Database connection fixes\n• Token manager recovery\n• Automatic reconnection`,
                    inline: false
                }
            )
            .setFooter({ text: 'Auto-Fix System • Keeping your bot stable 24/7' })
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [statusEmbed] });
    },

    async showReport(interaction, autoFixer) {
        const report = autoFixer.getErrorReport();
        
        const reportEmbed = new EmbedBuilder()
            .setTitle('📋 Auto-Fix Report')
            .setDescription('Detailed analysis of recent errors and fixes')
            .setColor('#ffa500');

        if (report.recentErrors.length > 0) {
            const errorList = report.recentErrors.slice(-5).map(error => 
                `• **${error.type}:** ${error.message.substring(0, 50)}...`
            ).join('\n');
            
            reportEmbed.addFields({
                name: '🚨 Recent Errors (Last 5)',
                value: errorList || 'No recent errors',
                inline: false
            });
        }

        if (report.fixAttempts.length > 0) {
            const fixList = report.fixAttempts.slice(-5).map(([key, data]) => 
                `• **${key}:** ${data.attempts} attempts`
            ).join('\n');
            
            reportEmbed.addFields({
                name: '🔧 Recent Fixes',
                value: fixList || 'No recent fixes',
                inline: false
            });
        }

        reportEmbed.addFields({
            name: '💡 System Recommendations',
            value: this.generateRecommendations(report),
            inline: false
        });

        await SafeInteractionHandler.safeReply(interaction, { embeds: [reportEmbed], ephemeral: true });
    },

    async clearLogs(interaction, autoFixer) {
        // Check if user is bot owner or admin
        if (interaction.user.id !== process.env.OWNER_ID && !interaction.member.permissions.has('ADMINISTRATOR')) {
            return await SafeInteractionHandler.safeReply(interaction, {
                content: '❌ You need administrator permissions to clear logs.',
                ephemeral: true
            });
        }

        // Clear the error logs
        autoFixer.errorLog = [];
        autoFixer.fixAttempts.clear();
        autoFixer.commandErrors.clear();

        const clearEmbed = new EmbedBuilder()
            .setTitle('🗑️ Logs Cleared')
            .setDescription('All error logs and fix attempts have been cleared.')
            .setColor('#57f287')
            .setTimestamp();

        await SafeInteractionHandler.safeReply(interaction, { embeds: [clearEmbed], ephemeral: true });
    },

    calculateSuccessRate(report) {
        if (report.fixAttempts.length === 0) return 100;
        
        const successfulFixes = report.fixAttempts.filter(([key, data]) => data.attempts <= 2).length;
        return Math.round((successfulFixes / report.fixAttempts.length) * 100);
    },

    generateRecommendations(report) {
        const recommendations = [];
        
        if (report.recentErrors.length > 10) {
            recommendations.push('• Consider checking for systematic issues causing repeated errors');
        }
        
        if (report.fixAttempts.length > 5) {
            recommendations.push('• Multiple fix attempts detected - may need manual intervention');
        }
        
        const timeoutErrors = report.recentErrors.filter(e => e.type === 'TIMEOUT').length;
        if (timeoutErrors > 3) {
            recommendations.push('• High timeout rate - consider optimizing command performance');
        }
        
        if (recommendations.length === 0) {
            recommendations.push('• System running smoothly - no recommendations at this time');
        }
        
        return recommendations.join('\n');
    }
};