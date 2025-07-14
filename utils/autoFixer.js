const { EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

class AutoFixer {
    constructor(client) {
        this.client = client;
        this.errorLog = [];
        this.fixAttempts = new Map();
        this.commandErrors = new Map();
        this.maxFixAttempts = 3;
        this.cooldownPeriod = 60000; // 1 minute cooldown between fixes
        
        this.initializeMonitoring();
    }

    initializeMonitoring() {
        // Monitor all command executions
        this.client.on('interactionCreate', async (interaction) => {
            if (!interaction.isChatInputCommand()) return;
            
            const commandName = interaction.commandName;
            const startTime = Date.now();
            
            // Set a timeout to detect hanging commands
            const timeout = setTimeout(() => {
                this.handleCommandTimeout(interaction, commandName);
            }, 15000); // 15 second timeout
            
            // Monitor for successful completion
            const originalReply = interaction.reply;
            const originalUpdate = interaction.update;
            const originalFollowUp = interaction.followUp;
            
            interaction.reply = async (...args) => {
                clearTimeout(timeout);
                this.logCommandSuccess(commandName, Date.now() - startTime);
                return originalReply.apply(interaction, args);
            };
            
            interaction.update = async (...args) => {
                clearTimeout(timeout);
                this.logCommandSuccess(commandName, Date.now() - startTime);
                return originalUpdate.apply(interaction, args);
            };
            
            interaction.followUp = async (...args) => {
                clearTimeout(timeout);
                return originalFollowUp.apply(interaction, args);
            };
        });

        // Monitor for unhandled errors
        process.on('unhandledRejection', (error, promise) => {
            this.handleUnhandledError(error, 'unhandledRejection');
        });

        process.on('uncaughtException', (error) => {
            this.handleUnhandledError(error, 'uncaughtException');
        });

        // Monitor Discord client errors
        this.client.on('error', (error) => {
            this.handleDiscordError(error);
        });

        // Monitor for interaction failures
        this.client.on('interactionCreate', async (interaction) => {
            if (!interaction.isChatInputCommand()) return;
            
            const originalExecute = interaction.client.commands.get(interaction.commandName)?.execute;
            if (!originalExecute) return;
            
            try {
                await originalExecute(interaction);
            } catch (error) {
                this.handleCommandError(interaction, error);
            }
        });
    }

    async handleCommandTimeout(interaction, commandName) {
        console.log(`⚠️ Command timeout detected: ${commandName}`);
        this.logError(`Command timeout: ${commandName}`, 'TIMEOUT');
        
        // Attempt to fix hanging command
        if (!interaction.replied && !interaction.deferred) {
            try {
                await interaction.reply({
                    content: '⚠️ Command processing took too long. Please try again.',
                    ephemeral: true
                });
            } catch (error) {
                console.error('Failed to send timeout message:', error);
            }
        }
        
        // Auto-fix: Restart the command if it's hanging
        this.attemptCommandFix(commandName, 'TIMEOUT');
    }

    async handleCommandError(interaction, error) {
        const commandName = interaction.commandName;
        console.log(`❌ Command error in ${commandName}:`, error);
        
        this.logError(`Command error in ${commandName}: ${error.message}`, 'COMMAND_ERROR');
        
        // Send user-friendly error message
        const errorEmbed = new EmbedBuilder()
            .setTitle('⚠️ Command Error')
            .setDescription('Something went wrong. The issue has been automatically logged and will be fixed.')
            .setColor('#ff4444')
            .addFields({
                name: 'Command', 
                value: `\`${commandName}\``,
                inline: true
            })
            .setTimestamp();
        
        try {
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
            } else {
                await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
            }
        } catch (followUpError) {
            console.error('Failed to send error message:', followUpError);
        }
        
        // Attempt automatic fix
        this.attemptCommandFix(commandName, 'COMMAND_ERROR', error);
    }

    async handleDiscordError(error) {
        console.log('❌ Discord client error:', error);
        this.logError(`Discord client error: ${error.message}`, 'DISCORD_ERROR');
        
        // Auto-fix common Discord errors
        if (error.code === 'ECONNRESET' || error.code === 'ENOTFOUND') {
            console.log('🔄 Attempting to reconnect...');
            setTimeout(() => {
                this.client.login(process.env.DISCORD_TOKEN);
            }, 5000);
        }
    }

    async handleUnhandledError(error, type) {
        console.log(`❌ Unhandled error (${type}):`, error);
        this.logError(`Unhandled error: ${error.message}`, type);
        
        // Auto-fix: Restart services if needed
        if (error.message.includes('database') || error.message.includes('connection')) {
            this.attemptDatabaseFix();
        }
    }

    async attemptCommandFix(commandName, errorType, error = null) {
        const fixKey = `${commandName}_${errorType}`;
        const now = Date.now();
        
        // Check if we've already attempted to fix this recently
        if (this.fixAttempts.has(fixKey)) {
            const lastAttempt = this.fixAttempts.get(fixKey);
            if (now - lastAttempt.timestamp < this.cooldownPeriod) {
                console.log(`🔄 Fix cooldown active for ${commandName}`);
                return;
            }
            if (lastAttempt.attempts >= this.maxFixAttempts) {
                console.log(`❌ Max fix attempts reached for ${commandName}`);
                return;
            }
        }
        
        // Record fix attempt
        const attempts = this.fixAttempts.get(fixKey)?.attempts || 0;
        this.fixAttempts.set(fixKey, { timestamp: now, attempts: attempts + 1 });
        
        console.log(`🔧 Attempting auto-fix for ${commandName} (attempt ${attempts + 1})`);
        
        // Apply specific fixes based on error type
        switch (errorType) {
            case 'TIMEOUT':
                await this.fixCommandTimeout(commandName);
                break;
            case 'COMMAND_ERROR':
                await this.fixCommandError(commandName, error);
                break;
            case 'INTERACTION_ERROR':
                await this.fixInteractionError(commandName, error);
                break;
        }
    }

    async fixCommandTimeout(commandName) {
        console.log(`🔧 Fixing timeout for ${commandName}`);
        
        // Common timeout fixes
        const fixes = [
            () => this.addInteractionStateCheck(commandName),
            () => this.addTimeoutHandling(commandName),
            () => this.optimizeCommandPerformance(commandName)
        ];
        
        for (const fix of fixes) {
            try {
                await fix();
                console.log(`✅ Applied timeout fix for ${commandName}`);
                break;
            } catch (error) {
                console.log(`❌ Timeout fix failed for ${commandName}:`, error);
            }
        }
    }

    async fixCommandError(commandName, error) {
        console.log(`🔧 Fixing command error for ${commandName}`);
        
        // Common error fixes
        if (error.message.includes('interaction')) {
            await this.fixInteractionError(commandName, error);
        } else if (error.message.includes('database')) {
            await this.attemptDatabaseFix();
        } else if (error.message.includes('token')) {
            await this.fixTokenError(commandName, error);
        }
    }

    async fixInteractionError(commandName, error) {
        console.log(`🔧 Fixing interaction error for ${commandName}`);
        
        // Add interaction state validation
        const commandPath = path.join(__dirname, '../commands', `${commandName}.js`);
        if (fs.existsSync(commandPath)) {
            try {
                let commandContent = fs.readFileSync(commandPath, 'utf8');
                
                // Add interaction state checks if missing
                if (!commandContent.includes('interaction.replied') && 
                    !commandContent.includes('interaction.deferred')) {
                    
                    // Add safety checks
                    const safetyCheck = `
                    // Auto-generated safety check
                    if (interaction.replied || interaction.deferred) {
                        return;
                    }
                    `;
                    
                    // Insert safety check before reply/update calls
                    commandContent = commandContent.replace(
                        /await interaction\.(reply|update)/g,
                        `${safetyCheck}
                        await interaction.$1`
                    );
                    
                    fs.writeFileSync(commandPath, commandContent);
                    console.log(`✅ Added interaction safety checks to ${commandName}`);
                }
            } catch (fixError) {
                console.error(`❌ Failed to fix interaction error in ${commandName}:`, fixError);
            }
        }
    }

    async addInteractionStateCheck(commandName) {
        const commandPath = path.join(__dirname, '../commands', `${commandName}.js`);
        if (fs.existsSync(commandPath)) {
            let content = fs.readFileSync(commandPath, 'utf8');
            
            // Add interaction state validation
            if (!content.includes('!interaction.replied && !interaction.deferred')) {
                content = content.replace(
                    /await interaction\.reply\(/g,
                    `if (!interaction.replied && !interaction.deferred) {
                        await interaction.reply(`
                );
                
                // Add closing brace
                content = content.replace(
                    /}\);$/gm,
                    `});
                    }`
                );
                
                fs.writeFileSync(commandPath, content);
                console.log(`✅ Added interaction state check to ${commandName}`);
            }
        }
    }

    async attemptDatabaseFix() {
        console.log('🔧 Attempting database fix...');
        
        try {
            // Test database connection
            const { storage } = require('../server/storage');
            await storage.query('SELECT 1');
            console.log('✅ Database connection restored');
        } catch (error) {
            console.log('❌ Database fix failed:', error);
            
            // Try to reinitialize database connection
            try {
                delete require.cache[require.resolve('../server/storage')];
                require('../server/storage');
                console.log('✅ Database connection reinitialized');
            } catch (reinitError) {
                console.log('❌ Database reinit failed:', reinitError);
            }
        }
    }

    async fixTokenError(commandName, error) {
        console.log(`🔧 Fixing token error for ${commandName}`);
        
        // Check if token manager is available
        if (!this.client.tokenManager) {
            console.log('🔧 Reinitializing token manager...');
            try {
                const TokenManager = require('./tokenManager');
                this.client.tokenManager = new TokenManager(this.client);
                console.log('✅ Token manager reinitialized');
            } catch (error) {
                console.log('❌ Token manager fix failed:', error);
            }
        }
    }

    logError(message, type) {
        const errorEntry = {
            timestamp: new Date().toISOString(),
            message,
            type,
            stack: new Error().stack
        };
        
        this.errorLog.push(errorEntry);
        
        // Keep only last 100 errors
        if (this.errorLog.length > 100) {
            this.errorLog.shift();
        }
        
        // Log to file
        const logPath = path.join(__dirname, '../logs/auto-fix.log');
        const logDir = path.dirname(logPath);
        
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true });
        }
        
        fs.appendFileSync(logPath, JSON.stringify(errorEntry) + '\n');
    }

    logCommandSuccess(commandName, duration) {
        console.log(`✅ Command ${commandName} completed in ${duration}ms`);
        
        // Reset error count for successful commands
        this.commandErrors.delete(commandName);
    }

    getErrorReport() {
        return {
            recentErrors: this.errorLog.slice(-10),
            fixAttempts: Array.from(this.fixAttempts.entries()),
            commandErrors: Array.from(this.commandErrors.entries())
        };
    }
}

module.exports = AutoFixer;