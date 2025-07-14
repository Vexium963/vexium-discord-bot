const { EventEmitter } = require('events');
const storage = require('../server/storage');

class MarketDynamicsService extends EventEmitter {
    constructor() {
        super();
        this.marketData = {
            realEstate: {
                apartments: { trend: 'stable', volatility: 0.02, momentum: 0 },
                houses: { trend: 'bullish', volatility: 0.03, momentum: 0.1 },
                vehicles: { trend: 'bearish', volatility: 0.05, momentum: -0.05 },
                businesses: { trend: 'bullish', volatility: 0.04, momentum: 0.08 }
            },
            globalEconomyState: 'stable', // stable, recession, boom, volatile
            newsEvents: [],
            marketSentiment: 0.5 // 0-1 scale (0 = panic, 1 = euphoria)
        };
        
        this.priceHistory = new Map();
        this.subscribers = new Map(); // User price alerts
        this.marketEvents = [];
        
        this.isInitialized = false;
    }

    async initialize() {
        if (this.isInitialized) return;
        
        try {
            // Start market simulation
            this.startMarketSimulation();
            // Start news generation
            this.startNewsGeneration();
            // Start price alert monitoring
            this.startPriceAlertMonitoring();
            
            this.isInitialized = true;
            console.log('📈 Market Dynamics Service initialized successfully');
        } catch (error) {
            console.error('❌ Failed to initialize Market Dynamics Service:', error);
        }
    }

    /**
     * Start realistic market simulation with volatility
     */
    startMarketSimulation() {
        // Update market conditions every 5 minutes
        setInterval(() => {
            this.updateMarketConditions();
        }, 5 * 60 * 1000);

        // Generate market events every 30 minutes
        setInterval(() => {
            this.generateMarketEvent();
        }, 30 * 60 * 1000);

        // Update all asset prices every 2 minutes
        setInterval(() => {
            this.updateAssetPrices();
        }, 2 * 60 * 1000);
    }

    /**
     * Generate realistic market events
     */
    generateMarketEvent() {
        const events = [
            {
                type: 'economic_report',
                title: '📊 Economic Report Released',
                description: 'New economic data shows mixed signals',
                impact: { realEstate: 0.02, vehicles: -0.01, businesses: 0.03 },
                duration: 60 * 60 * 1000 // 1 hour
            },
            {
                type: 'interest_rate_change',
                title: '🏦 Interest Rates Adjusted',
                description: 'Central bank announces rate changes',
                impact: { realEstate: -0.05, businesses: 0.02 },
                duration: 6 * 60 * 60 * 1000 // 6 hours
            },
            {
                type: 'tech_breakthrough',
                title: '🚀 Technology Breakthrough',
                description: 'New innovation disrupts markets',
                impact: { vehicles: 0.08, businesses: 0.05 },
                duration: 2 * 60 * 60 * 1000 // 2 hours
            },
            {
                type: 'market_crash',
                title: '💥 Market Correction',
                description: 'Markets experience significant volatility',
                impact: { realEstate: -0.1, vehicles: -0.15, businesses: -0.08 },
                duration: 4 * 60 * 60 * 1000 // 4 hours
            },
            {
                type: 'bull_run',
                title: '🚀 Bull Market Rally',
                description: 'Strong investor confidence drives prices up',
                impact: { realEstate: 0.12, vehicles: 0.08, businesses: 0.15 },
                duration: 8 * 60 * 60 * 1000 // 8 hours
            }
        ];

        // 20% chance to generate an event
        if (Math.random() < 0.2) {
            const event = events[Math.floor(Math.random() * events.length)];
            this.triggerMarketEvent(event);
        }
    }

    /**
     * Trigger a market event and notify users
     */
    triggerMarketEvent(event) {
        event.timestamp = Date.now();
        event.expiresAt = Date.now() + event.duration;
        
        this.marketEvents.push(event);
        
        // Apply immediate impact to market sentiment
        const impactSum = Object.values(event.impact).reduce((sum, impact) => sum + impact, 0);
        this.marketData.marketSentiment += impactSum / 10;
        this.marketData.marketSentiment = Math.max(0, Math.min(1, this.marketData.marketSentiment));
        
        // Broadcast to all users
        this.emit('marketEvent', event);
        
        console.log(`📢 Market Event: ${event.title}`);
        
        // Remove expired events
        this.marketEvents = this.marketEvents.filter(e => e.expiresAt > Date.now());
    }

    /**
     * Update market conditions based on various factors
     */
    updateMarketConditions() {
        // Economic cycles (boom/bust every 2-4 hours)
        const hoursSinceStart = Date.now() / (1000 * 60 * 60);
        const cyclePosition = (hoursSinceStart % 3) / 3; // 3-hour cycle
        
        // Update global economy state
        if (cyclePosition < 0.3) {
            this.marketData.globalEconomyState = 'recession';
        } else if (cyclePosition < 0.7) {
            this.marketData.globalEconomyState = 'stable';
        } else {
            this.marketData.globalEconomyState = 'boom';
        }

        // Update market sentiment with random walk
        const sentimentChange = (Math.random() - 0.5) * 0.1;
        this.marketData.marketSentiment += sentimentChange;
        this.marketData.marketSentiment = Math.max(0, Math.min(1, this.marketData.marketSentiment));

        // Update category trends
        Object.keys(this.marketData.realEstate).forEach(category => {
            const data = this.marketData.realEstate[category];
            
            // Random momentum changes
            const momentumChange = (Math.random() - 0.5) * 0.02;
            data.momentum += momentumChange;
            data.momentum = Math.max(-0.2, Math.min(0.2, data.momentum));
            
            // Update trend based on momentum
            if (data.momentum > 0.05) {
                data.trend = 'bullish';
            } else if (data.momentum < -0.05) {
                data.trend = 'bearish';
            } else {
                data.trend = 'stable';
            }
        });
    }

    /**
     * Update all asset prices with realistic volatility
     */
    updateAssetPrices() {
        // Apply market events impact
        const activeEvents = this.marketEvents.filter(e => e.expiresAt > Date.now());
        
        Object.keys(this.marketData.realEstate).forEach(category => {
            const data = this.marketData.realEstate[category];
            
            // Calculate price change
            let priceChange = data.momentum;
            
            // Apply volatility
            const volatilityEffect = (Math.random() - 0.5) * data.volatility;
            priceChange += volatilityEffect;
            
            // Apply market sentiment
            const sentimentEffect = (this.marketData.marketSentiment - 0.5) * 0.1;
            priceChange += sentimentEffect;
            
            // Apply active events
            activeEvents.forEach(event => {
                if (event.impact[category]) {
                    priceChange += event.impact[category];
                }
            });
            
            // Store price change for this category
            if (!this.priceHistory.has(category)) {
                this.priceHistory.set(category, []);
            }
            
            const history = this.priceHistory.get(category);
            history.push({
                timestamp: Date.now(),
                change: priceChange,
                sentiment: this.marketData.marketSentiment,
                trend: data.trend
            });
            
            // Keep last 100 data points
            if (history.length > 100) {
                history.shift();
            }
            
            // Emit price update
            this.emit('priceUpdate', {
                category,
                change: priceChange,
                trend: data.trend,
                sentiment: this.marketData.marketSentiment
            });
        });
    }

    /**
     * Get current market conditions
     */
    getMarketConditions() {
        return {
            ...this.marketData,
            activeEvents: this.marketEvents.filter(e => e.expiresAt > Date.now()),
            timestamp: Date.now()
        };
    }

    /**
     * Get price history for a category
     */
    getPriceHistory(category, limit = 50) {
        const history = this.priceHistory.get(category) || [];
        return history.slice(-limit);
    }

    /**
     * Calculate dynamic price multiplier for a category
     */
    getPriceMultiplier(category) {
        const history = this.priceHistory.get(category) || [];
        if (history.length === 0) return 1.0;
        
        // Calculate cumulative price change over last 24 hours
        const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
        const recentHistory = history.filter(h => h.timestamp > oneDayAgo);
        
        const totalChange = recentHistory.reduce((sum, h) => sum + h.change, 0);
        
        // Convert to multiplier (capped at ±50% change)
        const multiplier = 1 + Math.max(-0.5, Math.min(0.5, totalChange));
        
        return multiplier;
    }

    /**
     * Start generating market news
     */
    startNewsGeneration() {
        // Generate news every 15 minutes
        setInterval(() => {
            this.generateMarketNews();
        }, 15 * 60 * 1000);
    }

    /**
     * Generate contextual market news
     */
    generateMarketNews() {
        const newsTemplates = [
            {
                template: "🏠 Real estate market shows {trend} signals with {sentiment} investor confidence",
                categories: ['realEstate']
            },
            {
                template: "🚗 Vehicle market experiences {volatility} trading as {event} impacts sector",
                categories: ['vehicles']
            },
            {
                template: "💼 Business investments {direction} following {economic_indicator} reports",
                categories: ['businesses']
            },
            {
                template: "📊 Market analysis reveals {pattern} across all asset classes",
                categories: ['all']
            }
        ];

        const template = newsTemplates[Math.floor(Math.random() * newsTemplates.length)];
        
        // Fill in template variables
        const variables = {
            trend: this.marketData.marketSentiment > 0.6 ? 'bullish' : 
                   this.marketData.marketSentiment < 0.4 ? 'bearish' : 'mixed',
            sentiment: this.marketData.marketSentiment > 0.7 ? 'high' :
                      this.marketData.marketSentiment < 0.3 ? 'low' : 'moderate',
            volatility: 'increased',
            event: 'regulatory changes',
            direction: 'surge',
            economic_indicator: 'positive economic',
            pattern: 'strong correlations'
        };

        let news = template.template;
        Object.keys(variables).forEach(key => {
            news = news.replace(`{${key}}`, variables[key]);
        });

        const newsItem = {
            timestamp: Date.now(),
            content: news,
            categories: template.categories,
            sentiment: this.marketData.marketSentiment
        };

        this.emit('marketNews', newsItem);
    }

    /**
     * Start monitoring price alerts
     */
    startPriceAlertMonitoring() {
        // Check alerts every minute
        setInterval(() => {
            this.checkPriceAlerts();
        }, 60 * 1000);
    }

    /**
     * Check and trigger price alerts
     */
    async checkPriceAlerts() {
        // Implementation would check user alert subscriptions
        // and notify when price thresholds are met
        for (const [userId, alerts] of this.subscribers.entries()) {
            for (const alert of alerts) {
                const currentMultiplier = this.getPriceMultiplier(alert.category);
                
                if (alert.type === 'above' && currentMultiplier >= alert.threshold) {
                    this.emit('priceAlert', { userId, alert, currentValue: currentMultiplier });
                } else if (alert.type === 'below' && currentMultiplier <= alert.threshold) {
                    this.emit('priceAlert', { userId, alert, currentValue: currentMultiplier });
                }
            }
        }
    }

    /**
     * Subscribe user to price alerts
     */
    subscribeToAlert(userId, category, type, threshold) {
        if (!this.subscribers.has(userId)) {
            this.subscribers.set(userId, []);
        }
        
        const alerts = this.subscribers.get(userId);
        alerts.push({
            category,
            type, // 'above' or 'below'
            threshold,
            createdAt: Date.now()
        });
        
        return true;
    }

    /**
     * Get market performance summary
     */
    getMarketSummary() {
        const summary = {
            globalState: this.marketData.globalEconomyState,
            sentiment: this.marketData.marketSentiment,
            categories: {},
            topPerformers: [],
            bottomPerformers: [],
            activeEvents: this.marketEvents.filter(e => e.expiresAt > Date.now()).length
        };

        // Calculate category performance
        Object.keys(this.marketData.realEstate).forEach(category => {
            const multiplier = this.getPriceMultiplier(category);
            const change = ((multiplier - 1) * 100).toFixed(2);
            const data = this.marketData.realEstate[category];
            
            summary.categories[category] = {
                change: `${change}%`,
                trend: data.trend,
                multiplier: multiplier.toFixed(4)
            };
            
            if (multiplier > 1.05) {
                summary.topPerformers.push({ category, change });
            } else if (multiplier < 0.95) {
                summary.bottomPerformers.push({ category, change });
            }
        });

        return summary;
    }
}

module.exports = MarketDynamicsService;