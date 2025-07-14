const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const UnifiedDesignSystem = require('./unifiedDesign');

class ErrorMascot {
    constructor() {
        this.designSystem = new UnifiedDesignSystem();
        this.mascots = this.initializeMascots();
        this.responses = this.initializeResponses();
        this.tips = this.initializeTips();
        this.animations = this.initializeAnimations();
    }

    initializeMascots() {
        return {
            vex: {
                name: 'Vex',
                emoji: '🤖',
                personality: 'helpful tech expert',
                catchphrase: 'Let me debug that for you!',
                specialties: ['commands', 'interactions', 'technical errors']
            },
            penny: {
                name: 'Penny',
                emoji: '💰',
                personality: 'financial advisor',
                catchphrase: 'Money matters made simple!',
                specialties: ['banking', 'economy', 'transactions']
            },
            spark: {
                name: 'Spark',
                emoji: '⚡',
                personality: 'energetic motivator',
                catchphrase: 'We can fix this together!',
                catchphrases: ['We can fix this together!', 'Every error is a learning opportunity!', 'You\'re doing great!'],
                specialties: ['general errors', 'motivation', 'guidance']
            },
            sage: {
                name: 'Sage',
                emoji: '🧙‍♂️',
                personality: 'wise guide',
                catchphrase: 'Ancient wisdom for modern problems!',
                specialties: ['permissions', 'setup', 'configuration']
            },
            dash: {
                name: 'Dash',
                emoji: '🏃‍♂️',
                personality: 'speedy problem solver',
                catchphrase: 'Let\'s get this sorted quickly!',
                specialties: ['timeout', 'performance', 'quick fixes']
            }
        };
    }

    initializeResponses() {
        return {
            // Command errors
            COMMAND_NOT_FOUND: {
                mascot: 'vex',
                messages: [
                    'Oops! That command doesn\'t exist in my database.',
                    'Hmm, I can\'t find that command anywhere!',
                    'That command seems to be missing from my toolkit.'
                ],
                suggestions: [
                    'Try `/help` to see all available commands',
                    'Check if you typed the command correctly',
                    'Some commands might be locked - try `/onboarding` first'
                ]
            },
            
            INSUFFICIENT_PERMISSIONS: {
                mascot: 'sage',
                messages: [
                    'You don\'t have the magical powers for this command!',
                    'This spell requires higher permissions, young apprentice.',
                    'Your access level isn\'t high enough for this mystical command.'
                ],
                suggestions: [
                    'Ask a server admin for the required permissions',
                    'Some commands are restricted to certain roles',
                    'Check if you\'re using the command in the right channel'
                ]
            },

            INTERACTION_TIMEOUT: {
                mascot: 'dash',
                messages: [
                    'Whoa there! You took too long to respond.',
                    'Time\'s up! The interaction window closed.',
                    'Oops! That interaction expired while I was waiting.'
                ],
                suggestions: [
                    'Try the command again - I\'ll be ready!',
                    'Interactions have a 15-minute time limit',
                    'Don\'t worry, your progress is saved!'
                ]
            },

            MISSING_ACCOUNT: {
                mascot: 'penny',
                messages: [
                    'You need an account to access the financial features!',
                    'No wallet detected! Let\'s get you set up.',
                    'First things first - you need to join the economy!'
                ],
                suggestions: [
                    'Use `/start` to create your account',
                    'Link your wallet with `/linkwallet`',
                    'Complete onboarding with `/onboarding start`'
                ]
            },

            INSUFFICIENT_BALANCE: {
                mascot: 'penny',
                messages: [
                    'Your wallet is feeling a bit light today!',
                    'Not enough Vexium tokens for this transaction.',
                    'You need more coins to make this happen!'
                ],
                suggestions: [
                    'Use `/daily` to get free tokens',
                    'Complete `/work` jobs to earn more',
                    'Check your balance with `/acc`'
                ]
            },

            DATABASE_ERROR: {
                mascot: 'vex',
                messages: [
                    'My database is having a moment - give me a second!',
                    'Something went wrong with the data connection.',
                    'Database hiccup detected - running diagnostics!'
                ],
                suggestions: [
                    'Try again in a few seconds',
                    'The auto-fix system is working on it',
                    'Report persistent issues to support'
                ]
            },

            RATE_LIMITED: {
                mascot: 'dash',
                messages: [
                    'Slow down there, speedy! You\'re going too fast.',
                    'You\'re using commands faster than I can process!',
                    'Take a breather - you\'re being rate limited.'
                ],
                suggestions: [
                    'Wait a moment before trying again',
                    'Some commands have cooldowns',
                    'Check `/help` for command cooldown info'
                ]
            },

            NETWORK_ERROR: {
                mascot: 'vex',
                messages: [
                    'My connection to the blockchain is unstable!',
                    'Network error detected - signals are scrambled!',
                    'The internet gremlins are causing issues!'
                ],
                suggestions: [
                    'Try again in a few moments',
                    'Check if Discord is experiencing issues',
                    'Network problems usually resolve quickly'
                ]
            },

            ONBOARDING_REQUIRED: {
                mascot: 'spark',
                messages: [
                    'You need to complete the tutorial first!',
                    'Let\'s get you properly set up before using advanced features.',
                    'Onboarding unlocks this command - you\'re almost there!'
                ],
                suggestions: [
                    'Start with `/onboarding start`',
                    'Complete the required steps in order',
                    'Each step unlocks new features!'
                ]
            },

            GENERIC_ERROR: {
                mascot: 'spark',
                messages: [
                    'Something unexpected happened, but don\'t worry!',
                    'I encountered a little hiccup, but we\'ll sort it out.',
                    'Oops! That didn\'t go as planned, but I\'m on it!'
                ],
                suggestions: [
                    'Try the command again',
                    'Check if you\'re using the right format',
                    'The auto-fix system is investigating'
                ]
            }
        };
    }

    initializeTips() {
        return {
            economy: [
                'Use `/daily` every day to build up your streak bonus!',
                'Complete `/work` jobs regularly for steady income.',
                'Bank your tokens with `/dep` to earn interest!',
                'Higher credit scores unlock better banking features.',
                'Set savings goals with `/bankvisualization goals`.'
            ],
            
            commands: [
                'Use `/help` to explore all available commands.',
                'Commands with subcommands offer more specific actions.',
                'Try `/demo` to see interactive features in action.',
                'Prefix commands (,command) work alongside slash commands.',
                'Some commands unlock as you progress through onboarding.'
            ],

            social: [
                'Link your wallet to participate in the real economy.',
                'Check leaderboards with `/leaderboard` to see rankings.',
                'Follow top traders with `/leaderboards follow`.',
                'Share your achievements with friends!',
                'Join trading competitions for prizes.'
            ],

            technical: [
                'The auto-fix system resolves most issues automatically.',
                'Interaction errors usually fix themselves quickly.',
                'Database issues are typically temporary.',
                'Network problems resolve within minutes.',
                'Report persistent bugs to the development team.'
            ]
        };
    }

    initializeAnimations() {
        return {
            thinking: ['🤔', '💭', '🧠', '⚙️', '🔄'],
            working: ['⚡', '🔧', '🛠️', '⚙️', '🔄'],
            celebrating: ['🎉', '🎊', '✨', '🌟', '🎆'],
            warning: ['⚠️', '🚨', '🔔', '📢', '❗'],
            loading: ['⏳', '⌛', '🔄', '⚙️', '🔃']
        };
    }

    getMascot(errorType) {
        const response = this.responses[errorType];
        return response ? this.mascots[response.mascot] : this.mascots.spark;
    }

    getRandomMessage(errorType) {
        const response = this.responses[errorType];
        if (!response) return 'Something went wrong, but I\'m here to help!';
        
        const messages = response.messages;
        return messages[Math.floor(Math.random() * messages.length)];
    }

    getRandomSuggestion(errorType) {
        const response = this.responses[errorType];
        if (!response) return 'Try again in a moment!';
        
        const suggestions = response.suggestions;
        return suggestions[Math.floor(Math.random() * suggestions.length)];
    }

    getRandomTip(category = 'general') {
        const tipCategories = this.tips[category] || this.tips.commands;
        return tipCategories[Math.floor(Math.random() * tipCategories.length)];
    }

    getAnimation(type) {
        const animations = this.animations[type] || this.animations.thinking;
        return animations[Math.floor(Math.random() * animations.length)];
    }

    createErrorEmbed(errorType, commandName = null, customMessage = null) {
        const mascot = this.getMascot(errorType);
        const message = customMessage || this.getRandomMessage(errorType);
        const suggestion = this.getRandomSuggestion(errorType);
        const tip = this.getRandomTip(this.getCategoryForError(errorType));
        
        const embed = new EmbedBuilder()
            .setTitle(`${mascot.emoji} ${mascot.name} is here to help!`)
            .setDescription(`**${mascot.catchphrase}**`)
            .setColor(this.getColorForError(errorType))
            .addFields(
                {
                    name: '📝 What happened?',
                    value: message,
                    inline: false
                },
                {
                    name: '💡 Try this:',
                    value: suggestion,
                    inline: false
                },
                {
                    name: '🎯 Pro tip:',
                    value: tip,
                    inline: false
                }
            )
            .setFooter({ 
                text: `${mascot.name} • ${mascot.personality} • Always here to help!`,
                iconURL: null 
            })
            .setTimestamp();

        if (commandName) {
            embed.addFields({
                name: '🔧 Command',
                value: `\`/${commandName}\``,
                inline: true
            });
        }

        return embed;
    }

    createHelpButtons(errorType) {
        const buttons = new ActionRowBuilder();

        // Always include help button
        buttons.addComponents(
            new ButtonBuilder()
                .setCustomId('mascot_help')
                .setLabel('📚 Get Help')
                .setStyle(ButtonStyle.Primary)
        );

        // Add specific buttons based on error type
        if (errorType === 'MISSING_ACCOUNT') {
            buttons.addComponents(
                new ButtonBuilder()
                    .setCustomId('mascot_start')
                    .setLabel('🚀 Create Account')
                    .setStyle(ButtonStyle.Success)
            );
        } else if (errorType === 'INSUFFICIENT_BALANCE') {
            buttons.addComponents(
                new ButtonBuilder()
                    .setCustomId('mascot_earn')
                    .setLabel('💰 Earn Tokens')
                    .setStyle(ButtonStyle.Success)
            );
        } else if (errorType === 'ONBOARDING_REQUIRED') {
            buttons.addComponents(
                new ButtonBuilder()
                    .setCustomId('mascot_onboarding')
                    .setLabel('📖 Start Tutorial')
                    .setStyle(ButtonStyle.Success)
            );
        }

        // Add retry button for temporary errors
        if (['DATABASE_ERROR', 'NETWORK_ERROR', 'INTERACTION_TIMEOUT'].includes(errorType)) {
            buttons.addComponents(
                new ButtonBuilder()
                    .setCustomId('mascot_retry')
                    .setLabel('🔄 Try Again')
                    .setStyle(ButtonStyle.Secondary)
            );
        }

        return buttons;
    }

    createAnimatedErrorMessage(errorType, commandName = null) {
        const mascot = this.getMascot(errorType);
        const animation = this.getAnimation('thinking');
        
        const embed = new EmbedBuilder()
            .setTitle(`${animation} ${mascot.name} is investigating...`)
            .setDescription('**Give me a moment to figure out what happened!**')
            .setColor('#ffa500')
            .addFields({
                name: '🔍 Status',
                value: 'Analyzing the situation...',
                inline: false
            })
            .setFooter({ text: `${mascot.name} • Working on it!` })
            .setTimestamp();

        return embed;
    }

    getColorForError(errorType) {
        const colors = {
            'COMMAND_NOT_FOUND': '#ff9900',
            'INSUFFICIENT_PERMISSIONS': '#ff6b6b',
            'INTERACTION_TIMEOUT': '#ffa500',
            'MISSING_ACCOUNT': '#4dabf7',
            'INSUFFICIENT_BALANCE': '#ff8c00',
            'DATABASE_ERROR': '#dc3545',
            'RATE_LIMITED': '#ffc107',
            'NETWORK_ERROR': '#6c757d',
            'ONBOARDING_REQUIRED': '#20c997',
            'GENERIC_ERROR': '#6f42c1'
        };
        
        return colors[errorType] || '#6f42c1';
    }

    getCategoryForError(errorType) {
        const categories = {
            'MISSING_ACCOUNT': 'economy',
            'INSUFFICIENT_BALANCE': 'economy',
            'COMMAND_NOT_FOUND': 'commands',
            'INSUFFICIENT_PERMISSIONS': 'technical',
            'INTERACTION_TIMEOUT': 'technical',
            'DATABASE_ERROR': 'technical',
            'RATE_LIMITED': 'technical',
            'NETWORK_ERROR': 'technical',
            'ONBOARDING_REQUIRED': 'social',
            'GENERIC_ERROR': 'commands'
        };
        
        return categories[errorType] || 'commands';
    }

    async handleMascotInteraction(interaction) {
        const customId = interaction.customId;
        
        try {
            switch (customId) {
                case 'mascot_help':
                    await this.showHelpMenu(interaction);
                    break;
                case 'mascot_start':
                    await this.redirectToStart(interaction);
                    break;
                case 'mascot_earn':
                    await this.showEarningTips(interaction);
                    break;
                case 'mascot_onboarding':
                    await this.redirectToOnboarding(interaction);
                    break;
                case 'mascot_retry':
                    await this.showRetryMessage(interaction);
                    break;
                default:
                    await this.showGeneralHelp(interaction);
            }
        } catch (error) {
            console.error('Error handling mascot interaction:', error);
            await interaction.reply({
                content: '🤖 Oops! Even I made an error. Try again!',
                ephemeral: true
            });
        }
    }

    async showHelpMenu(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('📚 Vexium Help Center')
            .setDescription('**Choose what you need help with:**')
            .setColor(this.designSystem.colors.primary)
            .addFields(
                {
                    name: '🚀 Getting Started',
                    value: 'Use `/start` to create your account and begin your journey!',
                    inline: false
                },
                {
                    name: '💰 Economy Commands',
                    value: 'Daily rewards, work jobs, banking, and more financial features.',
                    inline: false
                },
                {
                    name: '🎮 Interactive Features',
                    value: 'Games, competitions, social trading, and advanced tools.',
                    inline: false
                },
                {
                    name: '🛠️ Technical Support',
                    value: 'Auto-fix system, troubleshooting, and error resolution.',
                    inline: false
                }
            )
            .setFooter({ text: 'Vexium Help • Always here when you need us!' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    async redirectToStart(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('🚀 Ready to get started?')
            .setDescription('**Let\'s create your Vexium account!**')
            .setColor(this.designSystem.colors.success)
            .addFields({
                name: '🎯 Next Steps',
                value: '1. Use `/start` to create your account\n2. Complete `/onboarding start` for the tutorial\n3. Start earning with `/daily` and `/work`',
                inline: false
            })
            .setFooter({ text: 'Penny • Your financial advisor!' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    async showEarningTips(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('💰 Quick ways to earn Vexium!')
            .setDescription('**Here are the best methods to build your wealth:**')
            .setColor(this.designSystem.colors.warning)
            .addFields(
                {
                    name: '📅 Daily Rewards',
                    value: 'Use `/daily` every day for guaranteed tokens + streak bonuses!',
                    inline: false
                },
                {
                    name: '💼 Work Jobs',
                    value: 'Complete `/work` tasks multiple times per day for steady income.',
                    inline: false
                },
                {
                    name: '🏦 Banking',
                    value: 'Deposit tokens with `/dep` to earn 5% interest after 180 days.',
                    inline: false
                },
                {
                    name: '🎯 Advanced',
                    value: 'Try trading, investments, and competitions for bigger rewards!',
                    inline: false
                }
            )
            .setFooter({ text: 'Penny • Making wealth building simple!' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    async redirectToOnboarding(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('📖 Let\'s complete the tutorial!')
            .setDescription('**The onboarding process unlocks all features step by step.**')
            .setColor(this.designSystem.colors.primary)
            .addFields(
                {
                    name: '🎓 Tutorial Benefits',
                    value: '• Learn all commands gradually\n• Unlock features as you progress\n• Get guided through the economy\n• Earn achievement badges',
                    inline: false
                },
                {
                    name: '🚀 Start Now',
                    value: 'Use `/onboarding start` to begin your guided journey!',
                    inline: false
                }
            )
            .setFooter({ text: 'Spark • Your motivational guide!' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    async showRetryMessage(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('🔄 Ready to try again?')
            .setDescription('**Most technical issues resolve themselves quickly!**')
            .setColor(this.designSystem.colors.secondary)
            .addFields(
                {
                    name: '✨ Auto-Fix System',
                    value: 'The bot automatically fixes most problems in the background.',
                    inline: false
                },
                {
                    name: '⚡ What to do',
                    value: 'Try your command again - it should work now!',
                    inline: false
                }
            )
            .setFooter({ text: 'Dash • Your speedy problem solver!' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    async showGeneralHelp(interaction) {
        const embed = new EmbedBuilder()
            .setTitle('🤖 General Help')
            .setDescription('**I\'m here to help with any questions!**')
            .setColor(this.designSystem.colors.primary)
            .addFields({
                name: '📞 Support',
                value: 'Use `/help` for detailed command information or ask in the server!',
                inline: false
            })
            .setFooter({ text: 'Vex • Your helpful tech expert!' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });
    }

    // Quick access methods for common errors
    static async sendCommandNotFound(interaction, commandName) {
        const mascot = new ErrorMascot();
        const embed = mascot.createErrorEmbed('COMMAND_NOT_FOUND', commandName);
        const buttons = mascot.createHelpButtons('COMMAND_NOT_FOUND');
        
        await interaction.reply({ 
            embeds: [embed], 
            components: [buttons], 
            ephemeral: true 
        });
    }

    static async sendMissingAccount(interaction, commandName) {
        const mascot = new ErrorMascot();
        const embed = mascot.createErrorEmbed('MISSING_ACCOUNT', commandName);
        const buttons = mascot.createHelpButtons('MISSING_ACCOUNT');
        
        await interaction.reply({ 
            embeds: [embed], 
            components: [buttons], 
            ephemeral: true 
        });
    }

    static async sendInsufficientBalance(interaction, commandName) {
        const mascot = new ErrorMascot();
        const embed = mascot.createErrorEmbed('INSUFFICIENT_BALANCE', commandName);
        const buttons = mascot.createHelpButtons('INSUFFICIENT_BALANCE');
        
        await interaction.reply({ 
            embeds: [embed], 
            components: [buttons], 
            ephemeral: true 
        });
    }

    static async sendOnboardingRequired(interaction, commandName) {
        const mascot = new ErrorMascot();
        const embed = mascot.createErrorEmbed('ONBOARDING_REQUIRED', commandName);
        const buttons = mascot.createHelpButtons('ONBOARDING_REQUIRED');
        
        await interaction.reply({ 
            embeds: [embed], 
            components: [buttons], 
            ephemeral: true 
        });
    }

    static async sendGenericError(interaction, commandName, customMessage = null) {
        const mascot = new ErrorMascot();
        const embed = mascot.createErrorEmbed('GENERIC_ERROR', commandName, customMessage);
        const buttons = mascot.createHelpButtons('GENERIC_ERROR');
        
        await interaction.reply({ 
            embeds: [embed], 
            components: [buttons], 
            ephemeral: true 
        });
    }
}

module.exports = ErrorMascot;