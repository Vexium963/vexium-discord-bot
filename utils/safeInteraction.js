/**
 * Safe Interaction Handler - Prevents InteractionAlreadyReplied errors
 * Auto-Fixer System Component
 */

class SafeInteractionHandler {
    static async safeReply(interaction, options) {
        try {
            // Use interaction deduplication system if available
            if (interaction.client && interaction.client.interactionDeduplication) {
                return await interaction.client.interactionDeduplication.safeReply(interaction, options);
            }
            
            // Fallback to original logic
            if (!interaction.replied && !interaction.deferred) {
                return await interaction.reply(options);
            } else if (interaction.deferred) {
                return await interaction.editReply(options);
            } else {
                return await interaction.followUp({ ...options, flags: 64 }); // 64 = ephemeral flag
            }
        } catch (error) {
            console.error('Safe interaction reply failed:', error);
            
            // Handle specific error cases
            if (error.message.includes('already been acknowledged') || 
                error.message.includes('already replied') ||
                error.message.includes('already been sent or deferred') ||
                error.message.includes('Unknown interaction')) {
                
                // Don't throw on these errors, just log them
                if (interaction.client && interaction.client.autoFixer) {
                    interaction.client.autoFixer.logError(
                        `Safe reply failed: ${error.message}`,
                        'SAFE_REPLY_ERROR'
                    );
                }
                return null;
            }
            
            // Log to auto-fixer if available
            if (interaction.client && interaction.client.autoFixer) {
                interaction.client.autoFixer.logError(
                    `Safe reply failed: ${error.message}`,
                    'SAFE_REPLY_ERROR'
                );
            }
            throw error;
        }
    }

    static async safeUpdate(interaction, options) {
        try {
            // Use interaction deduplication system if available
            if (interaction.client && interaction.client.interactionDeduplication) {
                return await interaction.client.interactionDeduplication.safeUpdate(interaction, options);
            }
            
            // Fallback to original logic
            if (!interaction.replied && !interaction.deferred) {
                return await interaction.update(options);
            } else {
                return await interaction.editReply(options);
            }
        } catch (error) {
            console.error('Safe interaction update failed:', error);
            
            // Handle specific error cases
            if (error.message.includes('already been acknowledged') || 
                error.message.includes('already replied') ||
                error.message.includes('already been sent or deferred') ||
                error.message.includes('Unknown interaction')) {
                
                // Don't throw on these errors, just log them
                if (interaction.client && interaction.client.autoFixer) {
                    interaction.client.autoFixer.logError(
                        `Safe update failed: ${error.message}`,
                        'SAFE_UPDATE_ERROR'
                    );
                }
                return null;
            }
            
            if (interaction.client && interaction.client.autoFixer) {
                interaction.client.autoFixer.logError(
                    `Safe update failed: ${error.message}`,
                    'SAFE_UPDATE_ERROR'
                );
            }
            throw error;
        }
    }

    static async safeFollowUp(interaction, options) {
        try {
            return await interaction.followUp(options);
        } catch (error) {
            console.error('Safe interaction followUp failed:', error);
            if (interaction.client && interaction.client.autoFixer) {
                interaction.client.autoFixer.logError(
                    `Safe followUp failed: ${error.message}`,
                    'SAFE_FOLLOWUP_ERROR'
                );
            }
            throw error;
        }
    }

    static async safeDefer(interaction, options = {}) {
        try {
            if (!interaction.replied && !interaction.deferred) {
                return await interaction.deferReply(options);
            }
            // If already deferred or replied, return silently
            return;
        } catch (error) {
            console.error('Safe interaction defer failed:', error);
            if (interaction.client && interaction.client.autoFixer) {
                interaction.client.autoFixer.logError(
                    `Safe defer failed: ${error.message}`,
                    'SAFE_DEFER_ERROR'
                );
            }
            throw error;
        }
    }

    static async safeEditReply(interaction, options) {
        try {
            if (interaction.deferred || interaction.replied) {
                return await interaction.editReply(options);
            } else {
                return await interaction.reply(options);
            }
        } catch (error) {
            console.error('Safe interaction editReply failed:', error);
            if (interaction.client && interaction.client.autoFixer) {
                interaction.client.autoFixer.logError(
                    `Safe editReply failed: ${error.message}`,
                    'SAFE_EDITREPLY_ERROR'
                );
            }
            throw error;
        }
    }
}

module.exports = SafeInteractionHandler;