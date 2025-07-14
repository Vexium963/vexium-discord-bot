// Interaction deduplication utility to prevent duplicate responses
class InteractionDeduplication {
    constructor(client) {
        this.client = client;
        this.processedInteractions = new Set();
        this.interactionTimeouts = new Map();
        
        // Clean up old interactions every 5 minutes
        setInterval(() => {
            this.processedInteractions.clear();
            this.interactionTimeouts.clear();
        }, 300000);
    }
    
    // Check if an interaction has already been processed
    isProcessed(interaction) {
        const interactionKey = this.getInteractionKey(interaction);
        return this.processedInteractions.has(interactionKey);
    }
    
    // Mark an interaction as processed
    markAsProcessed(interaction) {
        const interactionKey = this.getInteractionKey(interaction);
        this.processedInteractions.add(interactionKey);
        
        // Set a timeout to clean up this specific interaction
        setTimeout(() => {
            this.processedInteractions.delete(interactionKey);
        }, 300000); // 5 minutes
    }
    
    // Generate a unique key for an interaction
    getInteractionKey(interaction) {
        if (interaction.isCommand && interaction.isCommand()) {
            return `${interaction.user.id}_${interaction.commandName}_${interaction.id}`;
        } else if (interaction.isButton && interaction.isButton()) {
            return `${interaction.user.id}_${interaction.customId}_${interaction.id}`;
        } else if (interaction.isStringSelectMenu && interaction.isStringSelectMenu()) {
            return `${interaction.user.id}_${interaction.customId}_${interaction.id}`;
        } else {
            return `${interaction.user.id}_${interaction.type}_${interaction.id}`;
        }
    }
    
    // Safe interaction response that prevents duplicates
    async safeReply(interaction, options) {
        if (this.isProcessed(interaction)) {
            console.log(`⚠️ Skipping duplicate interaction response for ${this.getInteractionKey(interaction)}`);
            // Send to channel as fallback for duplicates
            if (interaction.channel && !options.ephemeral) {
                try {
                    return await interaction.channel.send(options);
                } catch (channelError) {
                    console.log('Channel send failed:', channelError.message);
                    return null;
                }
            }
            return null;
        }
        
        try {
            if (interaction.replied || interaction.deferred) {
                console.log(`⚠️ Interaction already replied/deferred, sending to channel instead`);
                // Don't use followUp, send to channel directly
                if (interaction.channel && !options.ephemeral) {
                    const result = await interaction.channel.send(options);
                    this.markAsProcessed(interaction);
                    return result;
                } else {
                    this.markAsProcessed(interaction);
                    return null;
                }
            } else {
                const result = await interaction.reply(options);
                this.markAsProcessed(interaction);
                return result;
            }
        } catch (error) {
            // For any interaction error, fallback to channel send
            if (interaction.channel && !options.ephemeral) {
                try {
                    const result = await interaction.channel.send(options);
                    this.markAsProcessed(interaction);
                    return result;
                } catch (channelError) {
                    console.error('Channel fallback failed:', channelError.message);
                    return null;
                }
            } else {
                console.error('Interaction reply failed and no channel fallback available:', error.message);
                return null;
            }
        }
    }
    
    // Safe interaction update that prevents duplicates
    async safeUpdate(interaction, options) {
        if (this.isProcessed(interaction)) {
            console.log(`⚠️ Skipping duplicate interaction update for ${this.getInteractionKey(interaction)}`);
            return null;
        }
        
        try {
            if (interaction.deferred) {
                const result = await interaction.editReply(options);
                this.markAsProcessed(interaction);
                return result;
            } else {
                const result = await interaction.update(options);
                this.markAsProcessed(interaction);
                return result;
            }
        } catch (error) {
            if (error.message.includes('already been acknowledged') || 
                error.message.includes('already replied') ||
                error.message.includes('already been sent or deferred')) {
                console.log(`⚠️ Interaction already acknowledged, attempting editReply`);
                try {
                    const result = await interaction.editReply(options);
                    this.markAsProcessed(interaction);
                    return result;
                } catch (editError) {
                    console.error(`❌ Failed to edit reply:`, editError);
                    return null;
                }
            } else {
                throw error;
            }
        }
    }
}

module.exports = InteractionDeduplication;