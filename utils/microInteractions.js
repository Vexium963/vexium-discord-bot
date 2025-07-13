const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

class MicroInteractionManager {
    constructor(client) {
        this.client = client;
        this.hoverStates = new Map(); // Track button hover states
        this.interactionCooldowns = new Map(); // Prevent spam clicks
    }

    /**
     * Create buttons with hover-like effects using disabled/enabled states
     */
    createInteractiveButton(customId, label, style = ButtonStyle.Primary, options = {}) {
        const button = new ButtonBuilder()
            .setCustomId(customId)
            .setLabel(label)
            .setStyle(style);

        if (options.emoji) button.setEmoji(options.emoji);
        if (options.disabled) button.setDisabled(options.disabled);

        return button;
    }

    /**
     * Create button with visual feedback when pressed
     */
    createPressButton(customId, label, style = ButtonStyle.Primary, options = {}) {
        const pressedLabel = options.pressedLabel || `${label} ✓`;
        const originalLabel = label;
        
        return {
            button: this.createInteractiveButton(customId, originalLabel, style, options),
            pressedState: this.createInteractiveButton(customId, pressedLabel, ButtonStyle.Success, { disabled: true })
        };
    }

    /**
     * Create hover effect by changing button appearance
     */
    async simulateHover(interaction, buttonId, hoverState = true) {
        const key = `${interaction.user.id}_${buttonId}`;
        this.hoverStates.set(key, hoverState);

        // Update button appearance to simulate hover
        const components = interaction.message.components.map(row => {
            const newRow = new ActionRowBuilder();
            row.components.forEach(component => {
                if (component.customId === buttonId) {
                    const newButton = ButtonBuilder.from(component);
                    if (hoverState) {
                        // "Hover" state - slightly different styling
                        newButton.setStyle(ButtonStyle.Secondary);
                        newButton.setLabel(`> ${component.label} <`);
                    } else {
                        // Normal state
                        newButton.setStyle(component.style || ButtonStyle.Primary);
                        newButton.setLabel(component.label.replace(/^> | <$/g, ''));
                    }
                    newRow.addComponents(newButton);
                } else {
                    newRow.addComponents(component);
                }
            });
            return newRow;
        });

        try {
            await interaction.editReply({ components });
        } catch (error) {
            console.error('Error updating hover state:', error);
        }
    }

    /**
     * Create loading button that shows progress
     */
    createLoadingButton(customId, baseLabel, loadingStates = ['⏳', '⌛', '⏳']) {
        let currentState = 0;
        
        const updateLoading = () => {
            const emoji = loadingStates[currentState % loadingStates.length];
            currentState++;
            return this.createInteractiveButton(
                customId, 
                `${emoji} ${baseLabel}`, 
                ButtonStyle.Secondary, 
                { disabled: true }
            );
        };

        return { updateLoading };
    }

    /**
     * Add ripple effect by quickly changing button states
     */
    async createRippleEffect(interaction, buttonId, duration = 500) {
        const originalComponents = interaction.message.components;
        
        try {
            // Phase 1: Press effect
            await this.updateButtonState(interaction, buttonId, ButtonStyle.Success, '✨');
            await this.sleep(duration / 3);
            
            // Phase 2: Ripple effect
            await this.updateButtonState(interaction, buttonId, ButtonStyle.Secondary, '💫');
            await this.sleep(duration / 3);
            
            // Phase 3: Return to normal
            await this.updateButtonState(interaction, buttonId, ButtonStyle.Primary, '⚡');
            await this.sleep(duration / 3);
            
            // Restore original state
            await interaction.editReply({ components: originalComponents });
        } catch (error) {
            console.error('Error creating ripple effect:', error);
        }
    }

    /**
     * Update a specific button's state
     */
    async updateButtonState(interaction, buttonId, style, emoji = null) {
        const components = interaction.message.components.map(row => {
            const newRow = new ActionRowBuilder();
            row.components.forEach(component => {
                if (component.customId === buttonId) {
                    const newButton = ButtonBuilder.from(component);
                    newButton.setStyle(style);
                    if (emoji) newButton.setEmoji(emoji);
                    newRow.addComponents(newButton);
                } else {
                    newRow.addComponents(component);
                }
            });
            return newRow;
        });

        await interaction.editReply({ components });
    }

    /**
     * Create pulsing effect with color transitions
     */
    async createPulseEffect(interaction, buttonId, pulseCount = 3) {
        const styles = [ButtonStyle.Primary, ButtonStyle.Secondary, ButtonStyle.Success];
        
        for (let i = 0; i < pulseCount; i++) {
            for (const style of styles) {
                await this.updateButtonState(interaction, buttonId, style);
                await this.sleep(200);
            }
        }
    }

    /**
     * Create typing indicator effect
     */
    createTypingEffect(text, interval = 100) {
        let currentText = '';
        let index = 0;
        
        return new Promise((resolve) => {
            const typeInterval = setInterval(() => {
                if (index < text.length) {
                    currentText += text[index];
                    index++;
                } else {
                    clearInterval(typeInterval);
                    resolve(currentText);
                }
            }, interval);
        });
    }

    /**
     * Add interaction cooldown to prevent spam
     */
    addCooldown(userId, commandName, cooldownMs = 1000) {
        const key = `${userId}_${commandName}`;
        this.interactionCooldowns.set(key, Date.now() + cooldownMs);
        
        setTimeout(() => {
            this.interactionCooldowns.delete(key);
        }, cooldownMs);
    }

    /**
     * Check if user is on cooldown
     */
    isOnCooldown(userId, commandName) {
        const key = `${userId}_${commandName}`;
        const cooldownEnd = this.interactionCooldowns.get(key);
        return cooldownEnd && Date.now() < cooldownEnd;
    }

    /**
     * Create embed with subtle animation-like effects
     */
    createAnimatedEmbed(title, description, options = {}) {
        const embed = new EmbedBuilder()
            .setTitle(title)
            .setDescription(description)
            .setColor(options.color || '#4a90e2')
            .setTimestamp();

        // Add animated field with changing content
        if (options.animatedField) {
            embed.addFields({
                name: '✨ Status',
                value: options.animatedField,
                inline: true
            });
        }

        // Add progress bar
        if (options.progress !== undefined) {
            const progressBar = this.createProgressBar(options.progress);
            embed.addFields({
                name: '📊 Progress',
                value: progressBar,
                inline: false
            });
        }

        return embed;
    }

    /**
     * Create ASCII progress bar
     */
    createProgressBar(percentage, length = 20) {
        const filled = Math.round((percentage / 100) * length);
        const empty = length - filled;
        
        const filledBar = '█'.repeat(filled);
        const emptyBar = '░'.repeat(empty);
        
        return `${filledBar}${emptyBar} ${percentage}%`;
    }

    /**
     * Create slide-in effect for embeds
     */
    async createSlideEffect(interaction, embeds, direction = 'right') {
        const slideFrames = direction === 'right' ? ['▶️', '▷', '▶️'] : ['◀️', '◁', '◀️'];
        
        for (let i = 0; i < slideFrames.length; i++) {
            const frameEmbed = new EmbedBuilder(embeds[0])
                .setTitle(`${slideFrames[i]} ${embeds[0].data.title}`);
            
            if (i === 0) {
                await interaction.reply({ embeds: [frameEmbed] });
            } else {
                await interaction.editReply({ embeds: [frameEmbed] });
            }
            
            await this.sleep(200);
        }
        
        // Show final embed
        await interaction.editReply({ embeds });
    }

    /**
     * Sleep utility for animations
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Create interactive button carousel with hover effects
     */
    createButtonCarousel(items, currentIndex = 0, options = {}) {
        const prefix = options.prefix || 'carousel';
        const maxButtons = Math.min(items.length, 5);
        
        const buttons = [];
        
        // Previous button
        if (items.length > 1) {
            buttons.push(
                this.createInteractiveButton(
                    `${prefix}_prev_${currentIndex}`,
                    '◀️ Previous',
                    ButtonStyle.Secondary,
                    { disabled: currentIndex === 0 }
                )
            );
        }
        
        // Current item button (highlighted)
        buttons.push(
            this.createInteractiveButton(
                `${prefix}_current_${currentIndex}`,
                `✨ ${items[currentIndex].name || items[currentIndex]}`,
                ButtonStyle.Success,
                { disabled: true }
            )
        );
        
        // Next button
        if (items.length > 1) {
            buttons.push(
                this.createInteractiveButton(
                    `${prefix}_next_${currentIndex}`,
                    'Next ▶️',
                    ButtonStyle.Secondary,
                    { disabled: currentIndex === items.length - 1 }
                )
            );
        }
        
        return new ActionRowBuilder().addComponents(buttons);
    }

    /**
     * Create notification with fade-in effect
     */
    async createNotification(interaction, message, type = 'info', duration = 3000) {
        const colors = {
            info: '#4a90e2',
            success: '#00ff88',
            warning: '#ff9900',
            error: '#ff6b6b'
        };

        const emojis = {
            info: 'ℹ️',
            success: '✅',
            warning: '⚠️',
            error: '❌'
        };

        const embed = new EmbedBuilder()
            .setTitle(`${emojis[type]} Notification`)
            .setDescription(message)
            .setColor(colors[type])
            .setTimestamp();

        await interaction.followUp({ embeds: [embed], ephemeral: true });
        
        // Auto-delete after duration
        setTimeout(async () => {
            try {
                await interaction.deleteReply();
            } catch (error) {
                // Ignore errors if message is already deleted
            }
        }, duration);
    }
}

module.exports = MicroInteractionManager;