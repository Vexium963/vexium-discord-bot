const { EmbedBuilder } = require('discord.js');

class AnimationManager {
    constructor() {
        this.loadingFrames = [
            '⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'
        ];
        this.fadeFrames = [
            '░', '▒', '▓', '█'
        ];
        this.progressFrames = [
            '▱▱▱▱▱▱▱▱▱▱',
            '▰▱▱▱▱▱▱▱▱▱',
            '▰▰▱▱▱▱▱▱▱▱',
            '▰▰▰▱▱▱▱▱▱▱',
            '▰▰▰▰▱▱▱▱▱▱',
            '▰▰▰▰▰▱▱▱▱▱',
            '▰▰▰▰▰▰▱▱▱▱',
            '▰▰▰▰▰▰▰▱▱▱',
            '▰▰▰▰▰▰▰▰▱▱',
            '▰▰▰▰▰▰▰▰▰▱',
            '▰▰▰▰▰▰▰▰▰▰'
        ];
    }

    createLoadingEmbed(title = 'Loading...', description = 'Please wait while we process your request') {
        return new EmbedBuilder()
            .setTitle(`${this.loadingFrames[0]} ${title}`)
            .setDescription(description)
            .setColor('#3498db')
            .setTimestamp();
    }

    createFadeInEmbed(title, description, color = '#2f3136', step = 0) {
        const fadeSymbol = this.fadeFrames[Math.min(step, this.fadeFrames.length - 1)];
        const titlePrefix = step < this.fadeFrames.length ? `${fadeSymbol} ` : '';
        
        return new EmbedBuilder()
            .setTitle(`${titlePrefix}${title}`)
            .setDescription(description)
            .setColor(color)
            .setTimestamp();
    }

    createProgressEmbed(title, description, progress = 0, color = '#3498db') {
        const progressBar = this.progressFrames[Math.min(progress, this.progressFrames.length - 1)];
        const percentage = Math.round((progress / (this.progressFrames.length - 1)) * 100);
        
        return new EmbedBuilder()
            .setTitle(title)
            .setDescription(`${description}\n\n${progressBar} ${percentage}%`)
            .setColor(color)
            .setTimestamp();
    }

    async animateLoading(interaction, duration = 3000, frames = 10) {
        const frameDelay = duration / frames;
        
        for (let i = 0; i < frames; i++) {
            const loadingFrame = this.loadingFrames[i % this.loadingFrames.length];
            const embed = new EmbedBuilder()
                .setTitle(`${loadingFrame} Processing...`)
                .setDescription('Please wait while we handle your request')
                .setColor('#3498db')
                .setTimestamp();

            if (i === 0) {
                await this.sendMessage(interaction, { embeds: [embed] });
            } else {
                await this.editMessage(interaction, { embeds: [embed] });
            }

            if (i < frames - 1) {
                await this.sleep(frameDelay);
            }
        }
    }

    async animateFadeIn(interaction, finalEmbed, steps = 4, stepDelay = 300) {
        for (let step = 0; step < steps; step++) {
            const fadeSymbol = this.fadeFrames[step];
            const tempEmbed = new EmbedBuilder()
                .setTitle(`${fadeSymbol} ${finalEmbed.data.title || 'Loading...'}`)
                .setDescription(finalEmbed.data.description || 'Preparing content...')
                .setColor('#3498db')
                .setTimestamp();

            if (step === 0) {
                await interaction.reply({ embeds: [tempEmbed] });
            } else {
                await interaction.editReply({ embeds: [tempEmbed] });
            }

            await this.sleep(stepDelay);
        }

        // Show final embed
        const components = finalEmbed.components || [];
        await interaction.editReply({ embeds: [finalEmbed], components });
    }

    async animateProgress(interaction, title, description, totalSteps = 10, stepDelay = 200) {
        for (let step = 0; step <= totalSteps; step++) {
            const progressBar = this.progressFrames[step];
            const percentage = Math.round((step / totalSteps) * 100);
            
            const embed = new EmbedBuilder()
                .setTitle(title)
                .setDescription(`${description}\n\n${progressBar} ${percentage}%`)
                .setColor('#3498db')
                .setTimestamp();

            if (step === 0) {
                await interaction.reply({ embeds: [embed] });
            } else {
                await interaction.editReply({ embeds: [embed] });
            }

            if (step < totalSteps) {
                await this.sleep(stepDelay);
            }
        }
    }

    // Helper methods for interaction handling
    async sendMessage(interaction, options) {
        if (interaction.deferred || interaction.replied) {
            return await interaction.editReply(options);
        } else {
            return await interaction.reply(options);
        }
    }

    async editMessage(interaction, options) {
        return await interaction.editReply(options);
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    supportsAnimations(interaction) {
        // Check if the interaction supports animations
        return interaction && interaction.editReply && interaction.reply;
    }

    async typewriterEffect(interaction, title, text, speed = 50) {
        const words = text.split(' ');
        let currentText = '';

        for (let i = 0; i < words.length; i++) {
            currentText += (i > 0 ? ' ' : '') + words[i];
            
            const embed = new EmbedBuilder()
                .setTitle(title)
                .setDescription(currentText + (i < words.length - 1 ? '▌' : ''))
                .setColor('#2f3136')
                .setTimestamp();

            if (i === 0) {
                await interaction.reply({ embeds: [embed] });
            } else {
                await interaction.editReply({ embeds: [embed] });
            }

            await this.sleep(speed);
        }
    }

    async pulseEffect(interaction, embed, pulses = 3, pulseDelay = 500) {
        const colors = ['#3498db', '#5865f2', '#3498db'];
        
        for (let i = 0; i < pulses; i++) {
            for (let colorIndex = 0; colorIndex < colors.length; colorIndex++) {
                const tempEmbed = new EmbedBuilder(embed.data)
                    .setColor(colors[colorIndex])
                    .setTimestamp();

                if (i === 0 && colorIndex === 0) {
                    await interaction.reply({ embeds: [tempEmbed] });
                } else {
                    await interaction.editReply({ embeds: [tempEmbed] });
                }

                await this.sleep(pulseDelay / colors.length);
            }
        }
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Helper method to send message for both interaction types
    async sendMessage(interaction, options) {
        if (interaction.reply) {
            // Slash command interaction
            return await interaction.reply(options);
        } else if (interaction.channel) {
            // Prefix command (message-based)
            const message = await interaction.channel.send(options);
            interaction.lastMessage = message; // Store for editing
            return message;
        }
    }

    // Helper method to edit message for both interaction types
    async editMessage(interaction, options) {
        if (interaction.editReply) {
            // Slash command interaction
            return await interaction.editReply(options);
        } else if (interaction.lastMessage) {
            // Prefix command (message-based)
            return await interaction.lastMessage.edit(options);
        }
    }

    // Check if interaction supports animations
    supportsAnimations(interaction) {
        return interaction.reply || interaction.channel;
    }

    // Helper method to wrap any command with fade-in animation
    async wrapWithAnimation(interaction, commandFunction, animationType = 'fadeIn') {
        try {
            switch (animationType) {
                case 'loading':
                    await this.animateLoading(interaction, 1500, 6);
                    break;
                case 'progress':
                    await this.animateProgress(interaction, 'Processing', 'Executing command...', 5, 150);
                    break;
                case 'fadeIn':
                default:
                    // Show loading state first
                    const loadingEmbed = this.createLoadingEmbed('Preparing Response', 'Gathering information...');
                    await interaction.reply({ embeds: [loadingEmbed] });
                    await this.sleep(800);
                    break;
            }

            // Execute the actual command
            const result = await commandFunction();
            
            if (result && result.embeds) {
                // Animate the final result
                await this.animateFadeIn(interaction, result.embeds[0], 3, 250);
            }

            return result;
        } catch (error) {
            console.error('Animation wrapper error:', error);
            throw error;
        }
    }
}

module.exports = AnimationManager;