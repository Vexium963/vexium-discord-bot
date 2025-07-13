const { EmbedBuilder } = require('discord.js');

/**
 * Enhanced Transition Animation System
 * Provides smooth page transitions with loading states, fade effects, and seamless content switching
 */
class TransitionAnimations {
    constructor(emojiManager) {
        this.emojiManager = emojiManager;
        this.transitionStates = new Map();
        
        // Transition animation frames
        this.loadingFrames = [
            "⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"
        ];
        
        this.fadeFrames = [
            "▰▱▱▱▱▱▱▱▱▱",
            "▰▰▱▱▱▱▱▱▱▱",
            "▰▰▰▱▱▱▱▱▱▱",
            "▰▰▰▰▱▱▱▱▱▱",
            "▰▰▰▰▰▱▱▱▱▱",
            "▰▰▰▰▰▰▱▱▱▱",
            "▰▰▰▰▰▰▰▱▱▱",
            "▰▰▰▰▰▰▰▰▱▱",
            "▰▰▰▰▰▰▰▰▰▱",
            "▰▰▰▰▰▰▰▰▰▰"
        ];
        
        this.slideFrames = [
            "┌─────────────────────┐",
            "│ ▶                  │",
            "│ ▶▶                 │",
            "│ ▶▶▶                │",
            "│ ▶▶▶▶               │",
            "│ ▶▶▶▶▶              │",
            "│ ▶▶▶▶▶▶             │",
            "│ ▶▶▶▶▶▶▶            │",
            "│ ▶▶▶▶▶▶▶▶           │",
            "│ ▶▶▶▶▶▶▶▶▶          │",
            "│ ▶▶▶▶▶▶▶▶▶▶         │",
            "│ ▶▶▶▶▶▶▶▶▶▶▶        │",
            "│ ▶▶▶▶▶▶▶▶▶▶▶▶       │",
            "│ ▶▶▶▶▶▶▶▶▶▶▶▶▶      │",
            "│ ▶▶▶▶▶▶▶▶▶▶▶▶▶▶     │",
            "│ ▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶    │",
            "│ ▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶   │",
            "│ ▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶  │",
            "│ ▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶ │",
            "│ ▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶▶│",
            "└─────────────────────┘"
        ];
        
        this.morphFrames = [
            "◐", "◓", "◑", "◒"
        ];
        
        // Transition types
        this.transitionTypes = {
            FADE: 'fade',
            SLIDE: 'slide',
            MORPH: 'morph',
            LOADING: 'loading',
            ZOOM: 'zoom',
            FLIP: 'flip'
        };
        
        // Colors for different transition states
        this.colors = {
            loading: '#FFD700',
            transitioning: '#9945FF',
            complete: '#57F287',
            error: '#ED4245'
        };
    }
    
    /**
     * Get emoji with fallback
     */
    getEmoji(name) {
        return this.emojiManager ? this.emojiManager.getEmoji(name) : '⚡';
    }
    
    /**
     * Create a loading transition embed
     */
    createLoadingTransition(title, description, progress = 0) {
        const frameIndex = Math.floor(Date.now() / 100) % this.loadingFrames.length;
        const loadingIcon = this.loadingFrames[frameIndex];
        
        const progressBar = this.createProgressBar(progress, 100, 20);
        
        const embed = new EmbedBuilder()
            .setTitle(`${loadingIcon} ${title}`)
            .setDescription(`${description}\n\n${progressBar}`)
            .setColor(this.colors.loading)
            .setTimestamp();
            
        return embed;
    }
    
    /**
     * Create a fade transition embed
     */
    createFadeTransition(title, oldContent, newContent, progress = 0) {
        const frameIndex = Math.min(Math.floor(progress / 10), this.fadeFrames.length - 1);
        const fadeBar = this.fadeFrames[frameIndex];
        
        const embed = new EmbedBuilder()
            .setTitle(`${this.getEmoji('sparkle')} ${title}`)
            .setDescription(`Transitioning content...\n\n${fadeBar}\n\n${progress < 50 ? oldContent : newContent}`)
            .setColor(this.colors.transitioning)
            .setTimestamp();
            
        return embed;
    }
    
    /**
     * Create a slide transition embed
     */
    createSlideTransition(title, content, progress = 0) {
        const frameIndex = Math.min(Math.floor(progress / 5), this.slideFrames.length - 1);
        const slideFrame = this.slideFrames[frameIndex];
        
        const embed = new EmbedBuilder()
            .setTitle(`${this.getEmoji('arrow')} ${title}`)
            .setDescription(`\`\`\`\n${slideFrame}\n\`\`\`\n${content}`)
            .setColor(this.colors.transitioning)
            .setTimestamp();
            
        return embed;
    }
    
    /**
     * Create a morph transition embed
     */
    createMorphTransition(title, content, progress = 0) {
        const frameIndex = Math.floor(Date.now() / 200) % this.morphFrames.length;
        const morphIcon = this.morphFrames[frameIndex];
        
        const embed = new EmbedBuilder()
            .setTitle(`${morphIcon} ${title}`)
            .setDescription(`Morphing interface...\n\n${content}`)
            .setColor(this.colors.transitioning)
            .setTimestamp();
            
        return embed;
    }
    
    /**
     * Create a zoom transition embed
     */
    createZoomTransition(title, content, progress = 0) {
        const zoomLevels = ['▫️', '▪️', '⬜', '⬛', '🔳', '🔲'];
        const frameIndex = Math.min(Math.floor(progress / 16.67), zoomLevels.length - 1);
        const zoomIcon = zoomLevels[frameIndex];
        
        const embed = new EmbedBuilder()
            .setTitle(`${zoomIcon} ${title}`)
            .setDescription(`Zooming into content...\n\n${content}`)
            .setColor(this.colors.transitioning)
            .setTimestamp();
            
        return embed;
    }
    
    /**
     * Create a flip transition embed
     */
    createFlipTransition(title, frontContent, backContent, progress = 0) {
        const flipIcons = ['📄', '📃', '🗞️', '📋', '📊', '📈'];
        const frameIndex = Math.min(Math.floor(progress / 16.67), flipIcons.length - 1);
        const flipIcon = flipIcons[frameIndex];
        
        const content = progress < 50 ? frontContent : backContent;
        
        const embed = new EmbedBuilder()
            .setTitle(`${flipIcon} ${title}`)
            .setDescription(`Flipping page...\n\n${content}`)
            .setColor(this.colors.transitioning)
            .setTimestamp();
            
        return embed;
    }
    
    /**
     * Create progress bar
     */
    createProgressBar(current, max, length = 10) {
        const percentage = Math.min(current / max, 1);
        const filledBars = Math.round(percentage * length);
        const emptyBars = length - filledBars;
        
        const progressBar = '▰'.repeat(filledBars) + '▱'.repeat(emptyBars);
        return `[${progressBar}] ${Math.round(percentage * 100)}%`;
    }
    
    /**
     * Animate a transition sequence
     */
    async animateTransition(interaction, type, config) {
        const transitionId = `${interaction.user.id}-${Date.now()}`;
        this.transitionStates.set(transitionId, {
            type,
            config,
            progress: 0,
            startTime: Date.now()
        });
        
        try {
            // Step 1: Show loading state
            const loadingEmbed = this.createLoadingTransition(
                config.title || 'Loading',
                config.description || 'Preparing content...',
                0
            );
            
            await interaction.reply({ embeds: [loadingEmbed], ephemeral: config.ephemeral || false });
            
            // Step 2: Animate transition
            for (let progress = 0; progress <= 100; progress += 20) {
                await new Promise(resolve => setTimeout(resolve, 150));
                
                let transitionEmbed;
                
                switch (type) {
                    case this.transitionTypes.FADE:
                        transitionEmbed = this.createFadeTransition(
                            config.title,
                            config.oldContent,
                            config.newContent,
                            progress
                        );
                        break;
                    case this.transitionTypes.SLIDE:
                        transitionEmbed = this.createSlideTransition(
                            config.title,
                            config.content,
                            progress
                        );
                        break;
                    case this.transitionTypes.MORPH:
                        transitionEmbed = this.createMorphTransition(
                            config.title,
                            config.content,
                            progress
                        );
                        break;
                    case this.transitionTypes.ZOOM:
                        transitionEmbed = this.createZoomTransition(
                            config.title,
                            config.content,
                            progress
                        );
                        break;
                    case this.transitionTypes.FLIP:
                        transitionEmbed = this.createFlipTransition(
                            config.title,
                            config.frontContent,
                            config.backContent,
                            progress
                        );
                        break;
                    default:
                        transitionEmbed = this.createLoadingTransition(
                            config.title,
                            config.description,
                            progress
                        );
                }
                
                await interaction.editReply({ embeds: [transitionEmbed] });
            }
            
            // Step 3: Show final content
            await new Promise(resolve => setTimeout(resolve, 200));
            
            const finalEmbed = config.finalEmbed || new EmbedBuilder()
                .setTitle(`${this.getEmoji('success')} ${config.title}`)
                .setDescription(config.finalContent || 'Transition complete!')
                .setColor(this.colors.complete)
                .setTimestamp();
            
            await interaction.editReply({ 
                embeds: [finalEmbed], 
                components: config.components || []
            });
            
        } catch (error) {
            console.error('Transition animation error:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle(`${this.getEmoji('error')} Transition Failed`)
                .setDescription('An error occurred during the transition.')
                .setColor(this.colors.error)
                .setTimestamp();
            
            await interaction.editReply({ embeds: [errorEmbed] });
        } finally {
            this.transitionStates.delete(transitionId);
        }
    }
    
    /**
     * Quick transition helper for simple page changes
     */
    async quickTransition(interaction, oldEmbed, newEmbed, type = 'fade') {
        const config = {
            title: 'Page Transition',
            description: 'Loading new content...',
            oldContent: oldEmbed.data.description || '',
            newContent: newEmbed.data.description || '',
            finalEmbed: newEmbed,
            ephemeral: false
        };
        
        await this.animateTransition(interaction, type, config);
    }
    
    /**
     * Create a seamless button transition
     */
    async buttonTransition(interaction, newEmbed, components = [], type = 'slide') {
        const config = {
            title: 'Updating Interface',
            description: 'Processing your request...',
            content: newEmbed.data.description || 'Loading content...',
            finalEmbed: newEmbed,
            components: components,
            ephemeral: false
        };
        
        try {
            // For button interactions, use update instead of reply
            const loadingEmbed = this.createLoadingTransition(
                config.title,
                config.description,
                0
            );
            
            await interaction.update({ embeds: [loadingEmbed] });
            
            // Animate transition
            for (let progress = 0; progress <= 100; progress += 25) {
                await new Promise(resolve => setTimeout(resolve, 100));
                
                let transitionEmbed;
                
                switch (type) {
                    case this.transitionTypes.SLIDE:
                        transitionEmbed = this.createSlideTransition(
                            config.title,
                            config.content,
                            progress
                        );
                        break;
                    case this.transitionTypes.MORPH:
                        transitionEmbed = this.createMorphTransition(
                            config.title,
                            config.content,
                            progress
                        );
                        break;
                    default:
                        transitionEmbed = this.createLoadingTransition(
                            config.title,
                            config.description,
                            progress
                        );
                }
                
                await interaction.editReply({ embeds: [transitionEmbed] });
            }
            
            // Show final content
            await new Promise(resolve => setTimeout(resolve, 150));
            await interaction.editReply({ 
                embeds: [config.finalEmbed], 
                components: config.components 
            });
            
        } catch (error) {
            console.error('Button transition error:', error);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle(`${this.getEmoji('error')} Update Failed`)
                .setDescription('An error occurred while updating the interface.')
                .setColor(this.colors.error)
                .setTimestamp();
            
            await interaction.editReply({ embeds: [errorEmbed] });
        }
    }
    
    /**
     * Create a page flip animation for navigation
     */
    async pageFlip(interaction, pages, currentPage = 0) {
        const config = {
            title: 'Page Navigation',
            frontContent: pages[currentPage]?.data?.description || 'Loading...',
            backContent: pages[currentPage + 1]?.data?.description || 'End of pages',
            finalEmbed: pages[currentPage + 1] || pages[currentPage],
            ephemeral: false
        };
        
        await this.animateTransition(interaction, this.transitionTypes.FLIP, config);
    }
    
    /**
     * Create a command execution transition
     */
    async commandTransition(interaction, commandName, resultEmbed, components = []) {
        const config = {
            title: `Executing ${commandName}`,
            description: 'Processing your command...',
            content: `Running ${commandName} command`,
            finalEmbed: resultEmbed,
            components: components,
            ephemeral: false
        };
        
        await this.animateTransition(interaction, this.transitionTypes.LOADING, config);
    }
    
    /**
     * Clean up transition states
     */
    cleanup() {
        const now = Date.now();
        for (const [id, state] of this.transitionStates.entries()) {
            if (now - state.startTime > 30000) { // 30 seconds timeout
                this.transitionStates.delete(id);
            }
        }
    }
}

module.exports = TransitionAnimations;