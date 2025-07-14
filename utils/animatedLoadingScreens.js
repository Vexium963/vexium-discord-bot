const { EmbedBuilder } = require('discord.js');

class AnimatedLoadingScreens {
    constructor() {
        this.loadingCharacters = {
            vex: {
                name: 'Vex',
                emoji: '🤖',
                personality: 'tech-savvy',
                animations: {
                    thinking: ['🤔', '💭', '🧠', '⚡', '💡'],
                    working: ['⚙️', '🔧', '🛠️', '⚡', '✨'],
                    success: ['✅', '🎉', '🚀', '⭐', '🌟'],
                    error: ['❌', '😅', '🔄', '⚠️', '🛠️']
                },
                phrases: {
                    thinking: [
                        'Analyzing data patterns...',
                        'Computing optimal solutions...',
                        'Processing neural networks...',
                        'Calibrating algorithms...',
                        'Optimizing performance...'
                    ],
                    working: [
                        'Building your request...',
                        'Assembling components...',
                        'Configuring systems...',
                        'Initializing processes...',
                        'Finalizing operations...'
                    ],
                    success: [
                        'Mission accomplished!',
                        'System online and ready!',
                        'All systems operational!',
                        'Task completed successfully!',
                        'Everything is working perfectly!'
                    ],
                    error: [
                        'Oops! Recalibrating...',
                        'Minor glitch detected, fixing...',
                        'Adjusting parameters...',
                        'Running diagnostics...',
                        'System recovery in progress...'
                    ]
                }
            },
            penny: {
                name: 'Penny',
                emoji: '💰',
                personality: 'financial-expert',
                animations: {
                    thinking: ['💭', '📊', '💡', '🧮', '📈'],
                    working: ['💳', '💸', '💰', '🏦', '📋'],
                    success: ['💎', '🎯', '📈', '💰', '🏆'],
                    error: ['😓', '📉', '🔄', '💪', '📊']
                },
                phrases: {
                    thinking: [
                        'Calculating market trends...',
                        'Analyzing financial data...',
                        'Reviewing investment options...',
                        'Assessing risk factors...',
                        'Optimizing portfolio...'
                    ],
                    working: [
                        'Processing transactions...',
                        'Updating account balances...',
                        'Generating financial reports...',
                        'Securing your assets...',
                        'Finalizing calculations...'
                    ],
                    success: [
                        'Profit maximized!',
                        'Investment secured!',
                        'Financial goals achieved!',
                        'Portfolio optimized!',
                        'Returns are looking great!'
                    ],
                    error: [
                        'Market fluctuation detected...',
                        'Recalculating values...',
                        'Adjusting investment strategy...',
                        'Stabilizing portfolio...',
                        'Recovery plan activated...'
                    ]
                }
            },
            spark: {
                name: 'Spark',
                emoji: '⚡',
                personality: 'energetic',
                animations: {
                    thinking: ['🤔', '💭', '🧠', '⚡', '🔥'],
                    working: ['🏃‍♂️', '💨', '⚡', '🔥', '🚀'],
                    success: ['🎉', '🎊', '🌟', '✨', '🥳'],
                    error: ['😤', '🔄', '💪', '🎯', '⚡']
                },
                phrases: {
                    thinking: [
                        'Energizing brain circuits...',
                        'Charging up for action...',
                        'Sparking new ideas...',
                        'Powering up systems...',
                        'Igniting creativity...'
                    ],
                    working: [
                        'Running at full speed...',
                        'Turbo mode activated...',
                        'Maximum effort engaged...',
                        'Lightning fast processing...',
                        'Energy levels at 100%...'
                    ],
                    success: [
                        'BOOM! Nailed it!',
                        'Lightning strikes twice!',
                        'Spark of genius activated!',
                        'Energy levels: MAXIMUM!',
                        'Electric performance!'
                    ],
                    error: [
                        'Just a power surge...',
                        'Rebooting energy systems...',
                        'Channeling inner strength...',
                        'Never give up attitude!',
                        'Comeback mode activated!'
                    ]
                }
            },
            sage: {
                name: 'Sage',
                emoji: '🧙‍♂️',
                personality: 'wise',
                animations: {
                    thinking: ['🧙‍♂️', '📚', '🔮', '✨', '🌟'],
                    working: ['📜', '🪄', '✨', '🔮', '📖'],
                    success: ['🌟', '✨', '🎓', '🏆', '👑'],
                    error: ['🤔', '📚', '🔄', '🧙‍♂️', '💫']
                },
                phrases: {
                    thinking: [
                        'Consulting ancient wisdom...',
                        'Searching knowledge archives...',
                        'Contemplating solutions...',
                        'Invoking magical insights...',
                        'Channeling cosmic energy...'
                    ],
                    working: [
                        'Casting digital spells...',
                        'Weaving code enchantments...',
                        'Summoning solutions...',
                        'Manifesting results...',
                        'Completing the ritual...'
                    ],
                    success: [
                        'Wisdom prevails!',
                        'The prophecy is fulfilled!',
                        'Magic has been woven!',
                        'Ancient knowledge applied!',
                        'The stars align perfectly!'
                    ],
                    error: [
                        'The spirits are restless...',
                        'Consulting the crystal ball...',
                        'Adjusting the incantation...',
                        'Wisdom guides the way...',
                        'Every setback teaches...'
                    ]
                }
            },
            dash: {
                name: 'Dash',
                emoji: '🏃‍♂️',
                personality: 'speedy',
                animations: {
                    thinking: ['🤔', '💭', '⚡', '🏃‍♂️', '💨'],
                    working: ['🏃‍♂️', '💨', '⚡', '🚀', '💫'],
                    success: ['🏁', '🏆', '🥇', '🎯', '🌟'],
                    error: ['😅', '🔄', '🏃‍♂️', '💪', '⚡']
                },
                phrases: {
                    thinking: [
                        'Quick thinking in progress...',
                        'Speed analyzing options...',
                        'Rapid problem assessment...',
                        'Lightning quick evaluation...',
                        'Instant solution brewing...'
                    ],
                    working: [
                        'Running at light speed...',
                        'Turbo processing mode...',
                        'Sprint to the finish...',
                        'Maximum velocity engaged...',
                        'Racing against time...'
                    ],
                    success: [
                        'Photo finish victory!',
                        'Speed demon strikes again!',
                        'Fastest time recorded!',
                        'Lightning quick success!',
                        'Broke the sound barrier!'
                    ],
                    error: [
                        'Just a quick pit stop...',
                        'Adjusting racing strategy...',
                        'Back on track in 3... 2... 1...',
                        'Champions never quit!',
                        'Speed recovery activated!'
                    ]
                }
            }
        };

        this.loadingPatterns = {
            dots: ['⚪', '🔘', '⚫', '🔘'],
            bars: ['▱▱▱', '▰▱▱', '▰▰▱', '▰▰▰'],
            circle: ['◐', '◓', '◑', '◒'],
            bounce: ['●○○', '○●○', '○○●', '○●○'],
            wave: ['▁▁▁', '▂▁▁', '▃▂▁', '▄▃▂', '▅▄▃', '▆▅▄', '▇▆▅', '█▇▆'],
            spinner: ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'],
            progress: ['[    ]', '[▰   ]', '[▰▰  ]', '[▰▰▰ ]', '[▰▰▰▰]']
        };

        this.themes = {
            economy: {
                color: '#2ECC71',
                characters: ['penny', 'vex'],
                patterns: ['bars', 'progress']
            },
            social: {
                color: '#3498DB',
                characters: ['spark', 'dash'],
                patterns: ['wave', 'bounce']
            },
            gaming: {
                color: '#9B59B6',
                characters: ['sage', 'vex'],
                patterns: ['spinner', 'circle']
            },
            general: {
                color: '#E67E22',
                characters: ['vex', 'spark'],
                patterns: ['dots', 'bars']
            }
        };

        this.activeScreens = new Map();
        console.log('✅ Animated Loading Screens initialized with 5 characters and 6 themes');
    }

    async createLoadingScreen(interaction, options = {}) {
        const {
            theme = 'general',
            character = null,
            title = 'Loading...',
            description = 'Please wait while we process your request',
            duration = 3000,
            steps = null,
            customMessage = null
        } = options;

        try {
            const selectedTheme = this.themes[theme] || this.themes.general;
            const selectedCharacter = character || this.getRandomCharacter(selectedTheme.characters);
            const charData = this.loadingCharacters[selectedCharacter];

            if (!charData) {
                throw new Error(`Character ${selectedCharacter} not found`);
            }

            const screenId = `${interaction.user.id}_${Date.now()}`;
            const screen = {
                id: screenId,
                interaction,
                theme: selectedTheme,
                character: charData,
                title,
                description,
                duration,
                steps: steps || this.generateDefaultSteps(charData),
                customMessage,
                currentStep: 0,
                startTime: Date.now(),
                isActive: true
            };

            this.activeScreens.set(screenId, screen);

            // Start the animation
            await this.startAnimation(screen);

            return screenId;
        } catch (error) {
            console.error('Error creating loading screen:', error);
            return null;
        }
    }

    async startAnimation(screen) {
        const { interaction, character, theme, steps, duration } = screen;
        const stepDuration = Math.floor(duration / steps.length);

        try {
            // Initial loading screen
            const initialEmbed = this.createLoadingEmbed(screen, 0);
            await interaction.editReply({ embeds: [initialEmbed] });

            // Animate through steps
            for (let i = 0; i < steps.length && screen.isActive; i++) {
                await this.sleep(stepDuration);
                
                if (!screen.isActive) break;

                screen.currentStep = i;
                const embed = this.createLoadingEmbed(screen, i);
                
                try {
                    await interaction.editReply({ embeds: [embed] });
                } catch (editError) {
                    console.error('Error updating loading screen:', editError);
                    break;
                }
            }

            // Final success screen
            if (screen.isActive) {
                const successEmbed = this.createSuccessEmbed(screen);
                await interaction.editReply({ embeds: [successEmbed] });
            }

        } catch (error) {
            console.error('Error in loading animation:', error);
            
            // Show error screen
            const errorEmbed = this.createErrorEmbed(screen, error);
            try {
                await interaction.editReply({ embeds: [errorEmbed] });
            } catch (editError) {
                console.error('Error showing error screen:', editError);
            }
        } finally {
            // Clean up
            this.activeScreens.delete(screen.id);
        }
    }

    createLoadingEmbed(screen, stepIndex) {
        const { character, theme, title, description, steps, customMessage } = screen;
        const step = steps[stepIndex];
        
        const embed = new EmbedBuilder()
            .setTitle(`${character.emoji} ${title}`)
            .setDescription(description)
            .setColor(theme.color)
            .setTimestamp();

        // Add character animation
        const animationEmoji = this.getAnimationEmoji(character, 'working', stepIndex);
        const progressBar = this.getProgressBar(stepIndex, steps.length);
        
        embed.addFields({
            name: `${animationEmoji} ${character.name} is working...`,
            value: `${progressBar}\n\n**${step.action}**\n*${step.message}*`,
            inline: false
        });

        // Add custom message if provided
        if (customMessage) {
            embed.addFields({
                name: '💭 Status Update',
                value: customMessage,
                inline: false
            });
        }

        // Add loading pattern
        const pattern = this.getLoadingPattern(stepIndex);
        embed.setFooter({ text: `${pattern} Processing... ${stepIndex + 1}/${steps.length}` });

        return embed;
    }

    createSuccessEmbed(screen) {
        const { character, theme, title } = screen;
        const successPhrase = this.getRandomPhrase(character, 'success');
        const successEmoji = this.getAnimationEmoji(character, 'success', 0);

        return new EmbedBuilder()
            .setTitle(`${successEmoji} ${title} - Complete!`)
            .setDescription(`**${character.name}**: *${successPhrase}*`)
            .setColor('#27AE60')
            .addFields({
                name: '✅ Task Completed Successfully',
                value: 'All systems are ready and operational!',
                inline: false
            })
            .setFooter({ text: `Completed in ${Date.now() - screen.startTime}ms` })
            .setTimestamp();
    }

    createErrorEmbed(screen, error) {
        const { character, theme, title } = screen;
        const errorPhrase = this.getRandomPhrase(character, 'error');
        const errorEmoji = this.getAnimationEmoji(character, 'error', 0);

        return new EmbedBuilder()
            .setTitle(`${errorEmoji} ${title} - Error`)
            .setDescription(`**${character.name}**: *${errorPhrase}*`)
            .setColor('#E74C3C')
            .addFields({
                name: '⚠️ Something went wrong',
                value: 'Don\'t worry, we\'re working on it!',
                inline: false
            })
            .setFooter({ text: 'Error recovery in progress...' })
            .setTimestamp();
    }

    getRandomCharacter(availableCharacters) {
        const characters = availableCharacters || Object.keys(this.loadingCharacters);
        return characters[Math.floor(Math.random() * characters.length)];
    }

    getAnimationEmoji(character, type, stepIndex) {
        const animations = character.animations[type] || character.animations.working;
        return animations[stepIndex % animations.length];
    }

    getRandomPhrase(character, type) {
        const phrases = character.phrases[type] || character.phrases.working;
        return phrases[Math.floor(Math.random() * phrases.length)];
    }

    getProgressBar(current, total) {
        const progress = Math.floor((current / total) * 10);
        const filled = '▰'.repeat(progress);
        const empty = '▱'.repeat(10 - progress);
        const percentage = Math.floor((current / total) * 100);
        return `${filled}${empty} ${percentage}%`;
    }

    getLoadingPattern(stepIndex) {
        const patterns = this.loadingPatterns.spinner;
        return patterns[stepIndex % patterns.length];
    }

    generateDefaultSteps(character) {
        const thinkingPhrase = this.getRandomPhrase(character, 'thinking');
        const workingPhrases = character.phrases.working;
        
        return [
            { action: 'Initializing...', message: thinkingPhrase },
            { action: 'Processing...', message: workingPhrases[0] },
            { action: 'Analyzing...', message: workingPhrases[1] },
            { action: 'Optimizing...', message: workingPhrases[2] },
            { action: 'Finalizing...', message: workingPhrases[3] }
        ];
    }

    async stopLoadingScreen(screenId) {
        const screen = this.activeScreens.get(screenId);
        if (screen) {
            screen.isActive = false;
            this.activeScreens.delete(screenId);
            return true;
        }
        return false;
    }

    getActiveScreenCount() {
        return this.activeScreens.size;
    }

    async createQuickLoader(interaction, message = 'Loading...', duration = 2000) {
        return await this.createLoadingScreen(interaction, {
            title: message,
            duration,
            theme: 'general',
            character: 'dash'
        });
    }

    async createEconomyLoader(interaction, message = 'Processing Transaction...', duration = 3000) {
        return await this.createLoadingScreen(interaction, {
            title: message,
            duration,
            theme: 'economy',
            character: 'penny'
        });
    }

    async createSocialLoader(interaction, message = 'Updating Social Stats...', duration = 2500) {
        return await this.createLoadingScreen(interaction, {
            title: message,
            duration,
            theme: 'social',
            character: 'spark'
        });
    }

    async createGamingLoader(interaction, message = 'Generating Adventure...', duration = 4000) {
        return await this.createLoadingScreen(interaction, {
            title: message,
            duration,
            theme: 'gaming',
            character: 'sage'
        });
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Advanced features
    async createStoryLoader(interaction, storySteps, character = 'vex') {
        const steps = storySteps.map(step => ({
            action: step.title,
            message: step.description
        }));

        return await this.createLoadingScreen(interaction, {
            title: 'Adventure in Progress...',
            duration: steps.length * 1000,
            steps,
            character,
            theme: 'gaming'
        });
    }

    async createMultiStepLoader(interaction, processes, theme = 'general') {
        const steps = processes.map(process => ({
            action: process.name,
            message: process.description
        }));

        return await this.createLoadingScreen(interaction, {
            title: 'Multi-Step Process',
            duration: steps.length * 800,
            steps,
            theme
        });
    }

    // Character interaction methods
    getCharacterReaction(character, situation) {
        const reactions = {
            vex: {
                slow: 'Hmm, optimizing performance parameters...',
                fast: 'Efficiency levels: MAXIMUM!',
                error: 'Error detected! Running diagnostics...'
            },
            penny: {
                slow: 'Patience yields the best returns...',
                fast: 'Profit margins are looking excellent!',
                error: 'Market volatility detected, adjusting...'
            },
            spark: {
                slow: 'Building up energy reserves...',
                fast: 'TURBO MODE ACTIVATED!',
                error: 'Just a minor power fluctuation!'
            },
            sage: {
                slow: 'Wisdom cannot be rushed...',
                fast: 'The stars align perfectly!',
                error: 'Every challenge teaches us...'
            },
            dash: {
                slow: 'Sometimes steady wins the race...',
                fast: 'SPEED DEMON ENGAGED!',
                error: 'Quick recovery protocol activated!'
            }
        };

        return reactions[character]?.[situation] || 'Processing...';
    }
}

module.exports = AnimatedLoadingScreens;