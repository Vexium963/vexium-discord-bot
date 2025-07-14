const axios = require('axios');

class PriceService {
    constructor() {
        this.vexiumPrice = 0;
        this.lastUpdated = null;
        this.updateInterval = 30000; // 30 seconds
        this.priceCache = new Map();
        this.isUpdating = false;
    }

    /**
     * Initialize price service and start periodic updates
     */
    async initialize() {
        try {
            await this.updateVexiumPrice();
            this.startPriceUpdates();
            console.log('✅ Price service initialized successfully');
            return true;
        } catch (error) {
            console.error('❌ Failed to initialize price service:', error);
            return false;
        }
    }

    /**
     * Update Vexium price from multiple sources
     */
    async updateVexiumPrice() {
        if (this.isUpdating) return;
        
        this.isUpdating = true;
        
        try {
            // Try multiple price sources for reliability
            const price = await this.fetchPriceFromSources();
            
            if (price > 0) {
                this.vexiumPrice = price;
                this.lastUpdated = new Date();
                console.log(`💰 Vexium price updated: $${price.toFixed(8)}`);
            }
        } catch (error) {
            console.error('Error updating Vexium price:', error);
        } finally {
            this.isUpdating = false;
        }
    }

    /**
     * Fetch price from multiple sources with fallback
     */
    async fetchPriceFromSources() {
        const tokenMintAddress = process.env.VEXIUM_MINT_ADDRESS;
        if (!tokenMintAddress) {
            console.warn('VEXIUM_MINT_ADDRESS not set, using mock price');
            return 0.001; // Mock price for testing
        }

        const sources = [
            () => this.fetchFromJupiter(tokenMintAddress),
            () => this.fetchFromDexScreener(tokenMintAddress),
            () => this.fetchFromBirdEye(tokenMintAddress),
            () => this.fetchFromCoinGecko(tokenMintAddress)
        ];

        for (const source of sources) {
            try {
                const price = await source();
                if (price > 0) {
                    return price;
                }
            } catch (error) {
                console.log('Price source failed, trying next...');
            }
        }

        // If all sources fail, return cached price or default
        return this.vexiumPrice > 0 ? this.vexiumPrice : 0.001;
    }

    /**
     * Fetch price from Jupiter API
     */
    async fetchFromJupiter(tokenAddress) {
        try {
            const response = await axios.get(`https://price.jup.ag/v4/price?ids=${tokenAddress}`);
            if (response.data && response.data.data && response.data.data[tokenAddress]) {
                return response.data.data[tokenAddress].price;
            }
            return 0;
        } catch (error) {
            throw new Error('Jupiter API failed');
        }
    }

    /**
     * Fetch price from DexScreener API
     */
    async fetchFromDexScreener(tokenAddress) {
        try {
            const response = await axios.get(`https://api.dexscreener.com/latest/dex/tokens/${tokenAddress}`);
            if (response.data && response.data.pairs && response.data.pairs.length > 0) {
                // Get the pair with highest volume
                const bestPair = response.data.pairs.reduce((prev, current) => 
                    (prev.volume?.h24 || 0) > (current.volume?.h24 || 0) ? prev : current
                );
                return parseFloat(bestPair.priceUsd || 0);
            }
            return 0;
        } catch (error) {
            throw new Error('DexScreener API failed');
        }
    }

    /**
     * Fetch price from BirdEye API
     */
    async fetchFromBirdEye(tokenAddress) {
        try {
            const response = await axios.get(`https://public-api.birdeye.so/public/price?address=${tokenAddress}`, {
                headers: {
                    'X-API-KEY': process.env.BIRDEYE_API_KEY || ''
                }
            });
            if (response.data && response.data.data && response.data.data.value) {
                return response.data.data.value;
            }
            return 0;
        } catch (error) {
            throw new Error('BirdEye API failed');
        }
    }

    /**
     * Fetch price from CoinGecko API (if token is listed)
     */
    async fetchFromCoinGecko(tokenAddress) {
        try {
            // This would need the CoinGecko token ID, not the mint address
            // For now, return 0 as most new tokens aren't on CoinGecko
            return 0;
        } catch (error) {
            throw new Error('CoinGecko API failed');
        }
    }

    /**
     * Start periodic price updates
     */
    startPriceUpdates() {
        setInterval(async () => {
            await this.updateVexiumPrice();
        }, this.updateInterval);
    }

    /**
     * Get current Vexium price in USD
     */
    getCurrentPrice() {
        return this.vexiumPrice;
    }

    /**
     * Check if price data is fresh (within last 5 minutes)
     */
    isPriceFresh() {
        if (!this.lastUpdated) return false;
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        return this.lastUpdated > fiveMinutesAgo;
    }

    /**
     * Convert USD amount to token amount based on current price
     */
    usdToTokens(usdAmount) {
        // Use minimum price threshold to prevent massive token amounts
        const minPrice = 0.001; // Minimum $0.001 per token
        let effectivePrice = this.vexiumPrice;
        
        if (effectivePrice <= 0) {
            console.warn('Price not available, using fallback calculation');
            effectivePrice = minPrice;
        } else if (effectivePrice < minPrice) {
            console.warn(`Price too low (${effectivePrice}), using minimum price (${minPrice})`);
            effectivePrice = minPrice;
        }
        
        const tokenAmount = usdAmount / effectivePrice;
        return Math.floor(tokenAmount); // Round down to avoid fractional tokens
    }

    /**
     * Convert token amount to USD based on current price
     */
    tokensToUsd(tokenAmount) {
        // Use minimum price threshold for USD calculations too
        const minPrice = 0.001;
        const effectivePrice = Math.max(this.vexiumPrice, minPrice);
        return tokenAmount * effectivePrice;
    }

    /**
     * Get price status for display
     */
    getPriceStatus() {
        return {
            price: this.vexiumPrice,
            lastUpdated: this.lastUpdated,
            isFresh: this.isPriceFresh(),
            formattedPrice: this.vexiumPrice > 0 ? `$${this.vexiumPrice.toFixed(8)}` : 'Price unavailable'
        };
    }
}

module.exports = PriceService;