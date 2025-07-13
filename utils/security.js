const crypto = require('crypto');
const { PublicKey } = require('@solana/web3.js');
const nacl = require('tweetnacl');

// Rate limiting utilities
class RateLimiter {
    constructor() {
        this.requests = new Map();
        this.limits = {
            'command': { max: 10, window: 60000 }, // 10 commands per minute
            'transaction': { max: 5, window: 60000 }, // 5 transactions per minute
            'marketplace': { max: 20, window: 60000 }, // 20 marketplace actions per minute
            'risk': { max: 3, window: 300000 }, // 3 risk commands per 5 minutes
            'wallet': { max: 10, window: 60000 } // 10 wallet operations per minute
        };
    }

    isAllowed(userId, action) {
        const key = `${userId}:${action}`;
        const now = Date.now();
        const limit = this.limits[action];

        if (!limit) {
            return true; // No limit defined for this action
        }

        if (!this.requests.has(key)) {
            this.requests.set(key, []);
        }

        const userRequests = this.requests.get(key);
        
        // Remove old requests outside the window
        const validRequests = userRequests.filter(timestamp => now - timestamp < limit.window);
        
        if (validRequests.length >= limit.max) {
            return false; // Rate limit exceeded
        }

        // Add current request
        validRequests.push(now);
        this.requests.set(key, validRequests);
        
        return true;
    }

    getRemainingRequests(userId, action) {
        const key = `${userId}:${action}`;
        const now = Date.now();
        const limit = this.limits[action];

        if (!limit) {
            return Infinity;
        }

        if (!this.requests.has(key)) {
            return limit.max;
        }

        const userRequests = this.requests.get(key);
        const validRequests = userRequests.filter(timestamp => now - timestamp < limit.window);
        
        return Math.max(0, limit.max - validRequests.length);
    }

    getTimeUntilReset(userId, action) {
        const key = `${userId}:${action}`;
        const now = Date.now();
        const limit = this.limits[action];

        if (!limit || !this.requests.has(key)) {
            return 0;
        }

        const userRequests = this.requests.get(key);
        const oldestRequest = Math.min(...userRequests);
        
        return Math.max(0, limit.window - (now - oldestRequest));
    }
}

// Input sanitization
function sanitizeInput(input) {
    if (typeof input !== 'string') {
        return input;
    }
    
    return input
        .replace(/<script[^>]*>.*?<\/script>/gi, '') // Remove script tags
        .replace(/<[^>]*>/g, '') // Remove HTML tags
        .replace(/[<>]/g, '') // Remove angle brackets
        .replace(/javascript:/gi, '') // Remove javascript: protocol
        .replace(/on\w+=/gi, '') // Remove event handlers
        .trim();
}

// SQL injection prevention (though we're using an ORM)
function sanitizeSQLInput(input) {
    if (typeof input !== 'string') {
        return input;
    }
    
    return input
        .replace(/'/g, "''") // Escape single quotes
        .replace(/;/g, '') // Remove semicolons
        .replace(/--/g, '') // Remove SQL comments
        .replace(/\/\*/g, '') // Remove multiline comments
        .replace(/\*\//g, '')
        .trim();
}

// Password hashing (if needed for admin features)
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
}

function verifyPassword(password, hashedPassword) {
    const [salt, hash] = hashedPassword.split(':');
    const verifyHash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
    return hash === verifyHash;
}

// Token generation and verification
function generateSecureToken(length = 32) {
    return crypto.randomBytes(length).toString('hex');
}

function generateVerificationCode() {
    return Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit code
}

// Wallet signature verification
async function verifyWalletOwnership(walletAddress, message, signature) {
    try {
        const publicKey = new PublicKey(walletAddress);
        const messageBytes = new TextEncoder().encode(message);
        const signatureBytes = Buffer.from(signature, 'base64');
        
        // Verify the signature using tweetnacl
        const verified = nacl.sign.detached.verify(
            messageBytes,
            signatureBytes,
            publicKey.toBytes()
        );
        
        return verified;
    } catch (error) {
        console.error('Error verifying wallet ownership:', error);
        return false;
    }
}

// Transaction validation
function validateTransactionAmount(amount, userBalance) {
    const numAmount = parseFloat(amount);
    const numBalance = parseFloat(userBalance);
    
    if (isNaN(numAmount) || isNaN(numBalance)) {
        return { valid: false, error: 'Invalid amount format' };
    }
    
    if (numAmount <= 0) {
        return { valid: false, error: 'Amount must be positive' };
    }
    
    if (numAmount > numBalance) {
        return { valid: false, error: 'Insufficient funds' };
    }
    
    if (numAmount > 100000) {
        return { valid: false, error: 'Amount exceeds maximum limit' };
    }
    
    return { valid: true };
}

// Fraud detection
function detectSuspiciousActivity(userId, action, amount = 0) {
    const suspiciousPatterns = {
        'large_transaction': amount > 10000,
        'rapid_transactions': false, // Would need to check transaction history
        'new_account_large_amount': false, // Would need to check account age
        'unusual_pattern': false // Would need ML or pattern detection
    };
    
    const suspiciousFlags = [];
    
    if (suspiciousPatterns.large_transaction) {
        suspiciousFlags.push('Large transaction amount');
    }
    
    // Add more detection logic based on historical data
    
    return {
        isSuspicious: suspiciousFlags.length > 0,
        flags: suspiciousFlags,
        riskLevel: suspiciousFlags.length > 2 ? 'high' : suspiciousFlags.length > 0 ? 'medium' : 'low'
    };
}

// IP address validation and blocking
function validateIPAddress(ip) {
    const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
    
    return ipv4Regex.test(ip) || ipv6Regex.test(ip);
}

// Encryption utilities
function encryptSensitiveData(data) {
    const algorithm = 'aes-256-gcm';
    const key = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'default_key', 'salt', 32);
    const iv = crypto.randomBytes(16);
    
    const cipher = crypto.createCipher(algorithm, key);
    cipher.setAAD(Buffer.from('additional_data'));
    
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return {
        encrypted: encrypted,
        iv: iv.toString('hex'),
        authTag: authTag.toString('hex')
    };
}

function decryptSensitiveData(encryptedData) {
    const algorithm = 'aes-256-gcm';
    const key = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'default_key', 'salt', 32);
    
    const decipher = crypto.createDecipher(algorithm, key);
    decipher.setAAD(Buffer.from('additional_data'));
    decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));
    
    let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
}

// Security audit logging
function logSecurityEvent(userId, action, details = {}) {
    const logEntry = {
        timestamp: new Date().toISOString(),
        userId: userId,
        action: action,
        details: details,
        ip: details.ip || 'unknown',
        userAgent: details.userAgent || 'unknown'
    };
    
    // In production, this would go to a secure logging service
    console.log('SECURITY EVENT:', JSON.stringify(logEntry));
}

// Permission checking
function hasPermission(user, action) {
    const permissions = {
        'admin': ['manage_server', 'manage_users', 'manage_economy', 'view_all_data'],
        'moderator': ['manage_tickets', 'moderate_marketplace', 'view_user_data'],
        'verified': ['use_economy', 'create_listings', 'make_transactions'],
        'user': ['view_profile', 'create_ticket']
    };
    
    const userRole = user.role || 'user';
    const userPermissions = permissions[userRole] || [];
    
    return userPermissions.includes(action);
}

// Session management
class SecuritySession {
    constructor() {
        this.sessions = new Map();
    }
    
    createSession(userId, data = {}) {
        const sessionId = generateSecureToken();
        const session = {
            id: sessionId,
            userId: userId,
            data: data,
            createdAt: Date.now(),
            expiresAt: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
            isActive: true
        };
        
        this.sessions.set(sessionId, session);
        return sessionId;
    }
    
    getSession(sessionId) {
        const session = this.sessions.get(sessionId);
        
        if (!session) {
            return null;
        }
        
        if (Date.now() > session.expiresAt) {
            this.sessions.delete(sessionId);
            return null;
        }
        
        return session;
    }
    
    invalidateSession(sessionId) {
        this.sessions.delete(sessionId);
    }
    
    invalidateUserSessions(userId) {
        for (const [sessionId, session] of this.sessions.entries()) {
            if (session.userId === userId) {
                this.sessions.delete(sessionId);
            }
        }
    }
}

// Create singleton instances
const rateLimiter = new RateLimiter();
const securitySession = new SecuritySession();

module.exports = {
    RateLimiter,
    rateLimiter,
    securitySession,
    SecuritySession,
    sanitizeInput,
    sanitizeSQLInput,
    hashPassword,
    verifyPassword,
    generateSecureToken,
    generateVerificationCode,
    verifyWalletOwnership,
    validateTransactionAmount,
    detectSuspiciousActivity,
    validateIPAddress,
    encryptSensitiveData,
    decryptSensitiveData,
    logSecurityEvent,
    hasPermission
};
