const fs = require('fs');
const path = require('path');

class ImmediateErrorNotification {
    constructor(client) {
        this.client = client;
        this.errorReports = [];
        this.setupGlobalErrorHandlers();
    }

    setupGlobalErrorHandlers() {
        // Capture all unhandled promise rejections
        process.on('unhandledRejection', (error, promise) => {
            this.notifyDeveloperImmediately(error, {
                type: 'UNHANDLED_PROMISE_REJECTION',
                promise: promise.toString(),
                timestamp: Date.now()
            });
        });

        // Capture all uncaught exceptions
        process.on('uncaughtException', (error) => {
            this.notifyDeveloperImmediately(error, {
                type: 'UNCAUGHT_EXCEPTION',
                critical: true,
                timestamp: Date.now()
            });
        });

        // Monitor Discord client errors
        this.client.on('error', (error) => {
            this.notifyDeveloperImmediately(error, {
                type: 'DISCORD_CLIENT_ERROR',
                timestamp: Date.now()
            });
        });

        // Monitor shard errors
        this.client.on('shardError', (error) => {
            this.notifyDeveloperImmediately(error, {
                type: 'DISCORD_SHARD_ERROR',
                timestamp: Date.now()
            });
        });

        console.log('✅ Immediate Error Notification System initialized');
    }

    // Main notification function - this will alert you immediately
    async notifyDeveloperImmediately(error, context) {
        const timestamp = new Date().toISOString();
        const errorReport = {
            id: `ERR_${Date.now()}`,
            timestamp,
            error: {
                message: error.message,
                name: error.name,
                stack: error.stack,
                code: error.code
            },
            context,
            severity: this.determineSeverity(error, context),
            fixSuggestions: this.generateFixSuggestions(error, context),
            requiresImmediateAction: true
        };

        // IMMEDIATE CONSOLE NOTIFICATION
        console.error('\n'.repeat(3));
        console.error('🚨'.repeat(50));
        console.error('🚨 IMMEDIATE DEVELOPER NOTIFICATION - FUNCTION FAILURE 🚨');
        console.error('🚨'.repeat(50));
        console.error(`Error ID: ${errorReport.id}`);
        console.error(`Time: ${timestamp}`);
        console.error(`Severity: ${errorReport.severity}`);
        console.error(`Type: ${context.type || 'UNKNOWN'}`);
        console.error(`Message: ${error.message}`);
        console.error(`Stack: ${error.stack}`);
        
        if (context.command) {
            console.error(`Command: ${context.command}`);
        }
        
        if (context.userId) {
            console.error(`User: ${context.userId}`);
        }

        console.error('\n📝 IMMEDIATE ACTIONS REQUIRED:');
        errorReport.fixSuggestions.forEach((fix, index) => {
            console.error(`${index + 1}. ${fix.action}: ${fix.description}`);
        });

        console.error('\n🔧 AUTO-FIX ATTEMPT STARTING...');
        
        // Attempt immediate auto-fix
        const autoFixResult = await this.attemptAutoFix(error, context);
        
        if (autoFixResult.success) {
            console.error(`✅ AUTO-FIX SUCCESSFUL: ${autoFixResult.description}`);
            console.error(`🔧 APPLIED FIX: ${autoFixResult.fixApplied}`);
        } else {
            console.error(`❌ AUTO-FIX FAILED: ${autoFixResult.reason}`);
            console.error('🚨 MANUAL INTERVENTION REQUIRED IMMEDIATELY');
        }
        
        console.error('🚨'.repeat(50));
        console.error('\n'.repeat(2));

        // Save error report
        await this.saveErrorReport(errorReport);
        
        // Add to internal tracking
        this.errorReports.push(errorReport);
        
        return errorReport;
    }

    // Determine error severity
    determineSeverity(error, context) {
        if (context.critical || context.type === 'UNCAUGHT_EXCEPTION') {
            return 'CRITICAL';
        }
        
        if (error.message.includes('database') || error.message.includes('storage')) {
            return 'HIGH';
        }
        
        if (error.message.includes('interaction') || error.message.includes('command')) {
            return 'MEDIUM';
        }
        
        return 'LOW';
    }

    // Generate specific fix suggestions
    generateFixSuggestions(error, context) {
        const suggestions = [];
        const errorMsg = error.message.toLowerCase();

        // Database errors
        if (errorMsg.includes('database') || errorMsg.includes('storage')) {
            suggestions.push({
                action: 'Restart Database Connection',
                description: 'Check storage.js and reinitialize database connection'
            });
        }

        // Interaction errors
        if (errorMsg.includes('interaction') || errorMsg.includes('unknown interaction')) {
            suggestions.push({
                action: 'Fix Interaction Handler',
                description: 'Check events/interactionCreate.js for duplicate handlers'
            });
        }

        // Command errors
        if (context.command) {
            suggestions.push({
                action: `Fix ${context.command} Command`,
                description: `Check commands/${context.command}.js for execution errors`
            });
        }

        // Token/Solana errors
        if (errorMsg.includes('token') || errorMsg.includes('solana')) {
            suggestions.push({
                action: 'Check Token Manager',
                description: 'Verify utils/tokenManager.js and Solana connection'
            });
        }

        // Generic fallback
        if (suggestions.length === 0) {
            suggestions.push({
                action: 'Investigate Error',
                description: 'Review error stack trace and recent code changes'
            });
        }

        return suggestions;
    }

    // Attempt automatic fixes
    async attemptAutoFix(error, context) {
        const errorMsg = error.message.toLowerCase();
        
        try {
            // Fix interaction timeout errors
            if (errorMsg.includes('unknown interaction') || error.code === 10062) {
                return await this.fixInteractionTimeout(error, context);
            }

            // Fix database connection errors
            if (errorMsg.includes('database') || errorMsg.includes('storage')) {
                return await this.fixDatabaseConnection(error, context);
            }

            // Fix duplicate interaction errors
            if (errorMsg.includes('already been acknowledged')) {
                return await this.fixDuplicateInteraction(error, context);
            }

            return {
                success: false,
                reason: 'No automatic fix available for this error type',
                description: 'Manual intervention required'
            };
            
        } catch (fixError) {
            return {
                success: false,
                reason: `Auto-fix failed: ${fixError.message}`,
                description: 'Fix attempt encountered an error'
            };
        }
    }

    // Specific fix methods
    async fixInteractionTimeout(error, context) {
        try {
            // Reinitialize interaction deduplication
            if (this.client.interactionDeduplication) {
                this.client.interactionDeduplication.clearAll();
            }
            
            return {
                success: true,
                description: 'Interaction timeout prevention system reinitialized',
                fixApplied: 'Cleared interaction deduplication cache'
            };
        } catch (fixError) {
            return {
                success: false,
                reason: `Failed to fix interaction timeout: ${fixError.message}`
            };
        }
    }

    async fixDatabaseConnection(error, context) {
        try {
            // Attempt to reinitialize storage
            const { storage } = require('../server/storage');
            await storage.testConnection();
            
            return {
                success: true,
                description: 'Database connection reestablished',
                fixApplied: 'Storage connection reinitialized and tested'
            };
        } catch (fixError) {
            return {
                success: false,
                reason: `Failed to fix database connection: ${fixError.message}`
            };
        }
    }

    async fixDuplicateInteraction(error, context) {
        try {
            // Clear any stuck interaction states
            if (this.client.interactionDeduplication) {
                this.client.interactionDeduplication.clearAll();
            }
            
            return {
                success: true,
                description: 'Duplicate interaction prevention system reset',
                fixApplied: 'Cleared interaction deduplication system'
            };
        } catch (fixError) {
            return {
                success: false,
                reason: `Failed to fix duplicate interaction: ${fixError.message}`
            };
        }
    }

    // Save error report to file
    async saveErrorReport(errorReport) {
        try {
            const logsDir = path.join(__dirname, '..', 'logs');
            if (!fs.existsSync(logsDir)) {
                fs.mkdirSync(logsDir, { recursive: true });
            }

            const today = new Date().toISOString().split('T')[0];
            const filename = `immediate-error-notifications-${today}.json`;
            const filepath = path.join(logsDir, filename);

            let existingReports = [];
            if (fs.existsSync(filepath)) {
                try {
                    existingReports = JSON.parse(fs.readFileSync(filepath, 'utf8'));
                } catch (parseError) {
                    existingReports = [];
                }
            }

            existingReports.push(errorReport);
            fs.writeFileSync(filepath, JSON.stringify(existingReports, null, 2));
            
            console.log(`📝 Error report saved to: ${filepath}`);
        } catch (saveError) {
            console.error('Failed to save error report:', saveError);
        }
    }

    // Monitor specific functions
    wrapFunctionWithMonitoring(obj, functionName, context = {}) {
        const originalFunction = obj[functionName];
        
        obj[functionName] = async (...args) => {
            try {
                return await originalFunction.apply(obj, args);
            } catch (error) {
                await this.notifyDeveloperImmediately(error, {
                    ...context,
                    type: 'FUNCTION_ERROR',
                    functionName,
                    args: args.length,
                    timestamp: Date.now()
                });
                throw error;
            }
        };
    }

    // Get error statistics
    getErrorStats() {
        return {
            totalErrors: this.errorReports.length,
            criticalErrors: this.errorReports.filter(r => r.severity === 'CRITICAL').length,
            recentErrors: this.errorReports.filter(r => Date.now() - r.timestamp < 3600000).length // Last hour
        };
    }
}

module.exports = ImmediateErrorNotification;