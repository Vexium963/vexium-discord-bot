// Input validation utilities
function validatePhantomAddress(address) {
    if (!address || typeof address !== 'string') {
        return false;
    }
    
    // Solana addresses are base58 encoded and typically 32-44 characters
    const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
    return base58Regex.test(address);
}

function validateDiscordId(discordId) {
    if (!discordId || typeof discordId !== 'string') {
        return false;
    }
    
    // Discord IDs are 17-19 digit numbers
    const discordIdRegex = /^\d{17,19}$/;
    return discordIdRegex.test(discordId);
}

function validateUsername(username) {
    if (!username || typeof username !== 'string') {
        return false;
    }
    
    // Username should be 1-32 characters, alphanumeric + underscores
    const usernameRegex = /^[a-zA-Z0-9_]{1,32}$/;
    return usernameRegex.test(username);
}

function validateEmail(email) {
    if (!email || typeof email !== 'string') {
        return false;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function validateAge(age) {
    const numAge = parseInt(age);
    return !isNaN(numAge) && numAge >= 13 && numAge <= 120;
}

function validateAmount(amount) {
    const numAmount = parseFloat(amount);
    return !isNaN(numAmount) && numAmount > 0 && numAmount <= 1000000;
}

function validateName(name) {
    if (!name || typeof name !== 'string') {
        return false;
    }
    
    // Name should be 1-50 characters, letters, spaces, hyphens, apostrophes
    const nameRegex = /^[a-zA-Z\s\-']{1,50}$/;
    return nameRegex.test(name.trim());
}

function validateGender(gender) {
    if (!gender || typeof gender !== 'string') {
        return false;
    }
    
    const validGenders = [
        'male', 'female', 'non-binary', 'other', 'prefer not to say',
        'man', 'woman', 'transgender', 'genderfluid', 'agender'
    ];
    
    return validGenders.includes(gender.toLowerCase());
}

function validateRace(race) {
    if (!race || typeof race !== 'string') {
        return false;
    }
    
    // Allow various race/ethnicity inputs, 1-50 characters
    const raceRegex = /^[a-zA-Z\s\-']{1,50}$/;
    return raceRegex.test(race.trim());
}

function validateTransactionType(type) {
    const validTypes = [
        'transfer', 'deposit', 'withdrawal', 'marketplace_purchase',
        'marketplace_sale', 'loan_disbursement', 'loan_repayment',
        'investment', 'staking', 'bank_deposit', 'bank_withdrawal',
        'rob_success', 'rob_failure', 'heist_success', 'heist_failure',
        'money_laundering', 'slut_success', 'slut_failure',
        'marketplace_theft', 'theft_failure', 'admin_grant'
    ];
    
    return validTypes.includes(type);
}

function validateInvestmentType(type) {
    const validTypes = [
        'savings_bond', 'stock_fund', 'crypto_fund', 'real_estate',
        'high_risk', 'staking'
    ];
    
    return validTypes.includes(type);
}

function validateMarketplaceCategory(category) {
    const validCategories = [
        'electronics', 'clothing', 'collectibles', 'services',
        'digital', 'other'
    ];
    
    return validCategories.includes(category);
}

function validateItemName(name) {
    if (!name || typeof name !== 'string') {
        return false;
    }
    
    // Item name should be 1-100 characters, allow most printable characters
    const nameRegex = /^[a-zA-Z0-9\s\-'.,!?()]{1,100}$/;
    return nameRegex.test(name.trim());
}

function validateDescription(description) {
    if (!description) {
        return true; // Description is optional
    }
    
    if (typeof description !== 'string') {
        return false;
    }
    
    // Description should be max 1000 characters
    return description.length <= 1000;
}

function validateBiography(biography) {
    if (!biography) {
        return true; // Biography is optional
    }
    
    if (typeof biography !== 'string') {
        return false;
    }
    
    // Biography should be max 1000 characters
    return biography.length <= 1000;
}

function validateLocation(location) {
    if (!location) {
        return true; // Location is optional
    }
    
    if (typeof location !== 'string') {
        return false;
    }
    
    // Location should be 1-100 characters
    const locationRegex = /^[a-zA-Z0-9\s\-'.,]{1,100}$/;
    return locationRegex.test(location.trim());
}

function sanitizeInput(input) {
    if (typeof input !== 'string') {
        return input;
    }
    
    // Remove HTML tags and potentially dangerous characters
    return input
        .replace(/<[^>]*>/g, '') // Remove HTML tags
        .replace(/[<>]/g, '') // Remove angle brackets
        .trim();
}

function validateCreditScore(score) {
    const numScore = parseInt(score);
    return !isNaN(numScore) && numScore >= 300 && numScore <= 850;
}

function validateInterestRate(rate) {
    const numRate = parseFloat(rate);
    return !isNaN(numRate) && numRate >= 0 && numRate <= 1;
}

function validateLoanTerm(term) {
    const numTerm = parseInt(term);
    return !isNaN(numTerm) && numTerm >= 1 && numTerm <= 3650; // Max 10 years
}

function validateUrl(url) {
    if (!url || typeof url !== 'string') {
        return false;
    }
    
    try {
        new URL(url);
        return true;
    } catch (e) {
        return false;
    }
}

function validateSignature(signature) {
    if (!signature || typeof signature !== 'string') {
        return false;
    }
    
    // Solana signatures are base58 encoded and typically 64-88 characters
    const signatureRegex = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;
    return signatureRegex.test(signature);
}

function validateTransactionHash(hash) {
    if (!hash || typeof hash !== 'string') {
        return false;
    }
    
    // Transaction hashes are base58 encoded and typically 64-88 characters
    const hashRegex = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;
    return hashRegex.test(hash);
}

// Combined validation for user profile
function validateUserProfile(profile) {
    const errors = [];
    
    if (!validateName(profile.firstName)) {
        errors.push('Invalid first name');
    }
    
    if (!validateName(profile.lastName)) {
        errors.push('Invalid last name');
    }
    
    if (!validateAge(profile.age)) {
        errors.push('Invalid age (must be 13-120)');
    }
    
    if (!validateGender(profile.gender)) {
        errors.push('Invalid gender');
    }
    
    if (!validateRace(profile.race)) {
        errors.push('Invalid race/ethnicity');
    }
    
    if (!validateLocation(profile.location)) {
        errors.push('Invalid location');
    }
    
    if (!validateBiography(profile.biography)) {
        errors.push('Invalid biography (max 1000 characters)');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

// Combined validation for marketplace listing
function validateMarketplaceListing(listing) {
    const errors = [];
    
    if (!validateItemName(listing.itemName)) {
        errors.push('Invalid item name');
    }
    
    if (!validateDescription(listing.description)) {
        errors.push('Invalid description (max 1000 characters)');
    }
    
    if (!validateAmount(listing.price)) {
        errors.push('Invalid price');
    }
    
    if (!validateMarketplaceCategory(listing.category)) {
        errors.push('Invalid category');
    }
    
    if (listing.imageUrl && !validateUrl(listing.imageUrl)) {
        errors.push('Invalid image URL');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

module.exports = {
    validatePhantomAddress,
    validateDiscordId,
    validateUsername,
    validateEmail,
    validateAge,
    validateAmount,
    validateName,
    validateGender,
    validateRace,
    validateTransactionType,
    validateInvestmentType,
    validateMarketplaceCategory,
    validateItemName,
    validateDescription,
    validateBiography,
    validateLocation,
    validateCreditScore,
    validateInterestRate,
    validateLoanTerm,
    validateUrl,
    validateSignature,
    validateTransactionHash,
    sanitizeInput,
    validateUserProfile,
    validateMarketplaceListing
};
