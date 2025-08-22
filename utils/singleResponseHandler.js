/**
 * Single Response Handler - Prevents duplicate interaction responses
 * This ensures each Discord interaction gets exactly one response
 */

class SingleResponseHandler {
    constructor() {
        this.processedInteractions = new Set();
        this.cleanupInterval = 300000; // Clean up after 5 minutes
        
        // Periodically clean up old interaction IDs to prevent memory leaks
        setInterval(() => {
            this.processedInteractions.clear();
        }, this.cleanupInterval);
    }
    
    /**
     * Safely responds to an interaction, preventing duplicates
     */
    async safeRespond(interaction, responseData) {
        const interactionId = interaction.id;
        
        // Check if this interaction was already processed
        if (this.processedInteractions.has(interactionId)) {
            console.log(`⚠️ Duplicate interaction blocked: ${interactionId}`);
            return { success: false, reason: 'Already processed' };
        }
        
        // Mark as processed immediately to prevent race conditions
        this.processedInteractions.add(interactionId);
        
        try {
            // Determine the best response method
            if (interaction.replied || interaction.deferred) {
                // Use followUp for already replied interactions
                await interaction.followUp(responseData);
            } else {
                // Use reply for new interactions
                await interaction.reply(responseData);
            }
            
            console.log(`✅ Safe response sent for interaction: ${interactionId}`);
            return { success: true };
            
        } catch (error) {
            console.error(`❌ Safe response failed for ${interactionId}:`, error.message);
            
            // If primary response fails, try alternative methods
            try {
                if (error.code === 40060) { // Interaction already acknowledged
                    console.log(`🔄 Attempting followUp for already acknowledged interaction: ${interactionId}`);
                    await interaction.followUp(responseData);
                    return { success: true, method: 'followUp' };
                }
                
                // For other errors, try channel message as last resort
                if (interaction.channel && !responseData.ephemeral) {
                    console.log(`🔄 Sending to channel as fallback for: ${interactionId}`);
                    const channelData = { ...responseData };
                    delete channelData.flags; // Remove ephemeral flag for channel messages
                    await interaction.channel.send(channelData);
                    return { success: true, method: 'channel' };
                }
                
            } catch (fallbackError) {
                console.error(`❌ All fallback methods failed for ${interactionId}:`, fallbackError.message);
            }
            
            return { success: false, error: error.message };
        }
    }
    
    /**
     * Check if an interaction was already processed
     */
    isProcessed(interactionId) {
        return this.processedInteractions.has(interactionId);
    }
    
    /**
     * Force mark an interaction as processed (for special cases)
     */
    markProcessed(interactionId) {
        this.processedInteractions.add(interactionId);
    }
    
    /**
     * Get stats about processed interactions
     */
    getStats() {
        return {
            processedCount: this.processedInteractions.size,
            cleanupInterval: this.cleanupInterval
        };
    }
}

// Export singleton instance
module.exports = new SingleResponseHandler();