/**
 * Utility class for formatting numbers with proper thousands separators
 */
class NumberFormatter {
    /**
     * Format a number with commas for thousands separators
     * @param {number} number - The number to format
     * @param {number} decimals - Number of decimal places (default: 2)
     * @returns {string} Formatted number string
     */
    static formatWithCommas(number, decimals = 2) {
        if (number === null || number === undefined || isNaN(number)) {
            return '0';
        }
        
        return Number(number).toLocaleString('en-US', {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        });
    }

    /**
     * Format Vexium token amounts with commas
     * @param {number} amount - The token amount
     * @param {boolean} showDecimals - Whether to show decimal places
     * @returns {string} Formatted Vexium amount
     */
    static formatVexium(amount, showDecimals = true) {
        if (amount === null || amount === undefined || isNaN(amount)) {
            return '0 Vexium';
        }
        
        const decimals = showDecimals ? 2 : 0;
        const formatted = this.formatWithCommas(amount, decimals);
        return `${formatted} Vexium`;
    }

    /**
     * Format USD amounts with commas and dollar sign
     * @param {number} amount - The USD amount
     * @returns {string} Formatted USD amount
     */
    static formatUSD(amount) {
        if (amount === null || amount === undefined || isNaN(amount)) {
            return '$0.00';
        }
        
        const formatted = this.formatWithCommas(amount, 2);
        return `$${formatted}`;
    }

    /**
     * Format large numbers with K/M/B abbreviations
     * @param {number} number - The number to format
     * @returns {string} Abbreviated number string
     */
    static formatAbbreviated(number) {
        if (number === null || number === undefined || isNaN(number)) {
            return '0';
        }
        
        const num = Math.abs(number);
        
        if (num >= 1000000000) {
            return (number / 1000000000).toFixed(1) + 'B';
        } else if (num >= 1000000) {
            return (number / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (number / 1000).toFixed(1) + 'K';
        } else {
            return number.toString();
        }
    }

    /**
     * Format percentage with proper precision
     * @param {number} percentage - The percentage value
     * @param {number} decimals - Number of decimal places
     * @returns {string} Formatted percentage string
     */
    static formatPercentage(percentage, decimals = 1) {
        if (percentage === null || percentage === undefined || isNaN(percentage)) {
            return '0%';
        }
        
        return `${percentage.toFixed(decimals)}%`;
    }

    /**
     * Format time duration in a human-readable format
     * @param {number} days - Number of days
     * @returns {string} Formatted duration string
     */
    static formatDuration(days) {
        if (days === null || days === undefined || isNaN(days)) {
            return '0 days';
        }
        
        if (days >= 365) {
            const years = Math.floor(days / 365);
            const remainingDays = days % 365;
            if (remainingDays === 0) {
                return `${years} year${years > 1 ? 's' : ''}`;
            } else {
                return `${years} year${years > 1 ? 's' : ''} ${remainingDays} day${remainingDays > 1 ? 's' : ''}`;
            }
        } else if (days >= 30) {
            const months = Math.floor(days / 30);
            const remainingDays = days % 30;
            if (remainingDays === 0) {
                return `${months} month${months > 1 ? 's' : ''}`;
            } else {
                return `${months} month${months > 1 ? 's' : ''} ${remainingDays} day${remainingDays > 1 ? 's' : ''}`;
            }
        } else {
            return `${days} day${days > 1 ? 's' : ''}`;
        }
    }

    /**
     * Format balance for chart display with appropriate scaling
     * @param {number} balance - The balance amount
     * @returns {string} Formatted balance for charts
     */
    static formatBalanceForChart(balance) {
        if (balance === null || balance === undefined || isNaN(balance)) {
            return '0';
        }
        
        if (balance >= 1000000) {
            return (balance / 1000000).toFixed(1) + 'M';
        } else if (balance >= 1000) {
            return (balance / 1000).toFixed(1) + 'K';
        } else {
            return balance.toFixed(0);
        }
    }
}

module.exports = NumberFormatter;