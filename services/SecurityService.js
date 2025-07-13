const { db } = require('../server/db');
const { 
    auditLogs, 
    securityAlerts, 
    twoFactorAuth, 
    fraudDetectionRules, 
    insuranceClaims, 
    users 
} = require('../shared/schema');
const { eq, and, gte, lte, desc, sql } = require('drizzle-orm');
const crypto = require('crypto');

class SecurityService {
    constructor() {
        this.fraudRules = new Map();
        this.suspiciousActivityThresholds = {
            maxTransactionsPerHour: 50,
            maxValuePerTransaction: 10000,
            maxFailedLoginAttempts: 5,
            suspiciousVelocity: 100 // transactions per minute
        };
        this.init();
    }

    async init() {
        // Load fraud detection rules
        await this.loadFraudDetectionRules();
        
        // Start monitoring services
        this.startMonitoringServices();
        
        console.log('🔒 Security Service initialized');
    }

    /**
     * Log security audit event
     */
    async logAuditEvent(userId, guildId, action, resourceType, resourceId, oldValue, newValue, metadata = {}) {
        try {
            await db.insert(auditLogs).values({
                userId,
                guildId,
                action,
                resourceType,
                resourceId,
                oldValue,
                newValue,
                ipAddress: metadata.ipAddress,
                userAgent: metadata.userAgent,
                severity: metadata.severity || 'info',
                metadata,
                createdAt: new Date()
            });
        } catch (error) {
            console.error('Error logging audit event:', error);
        }
    }

    /**
     * Create security alert
     */
    async createSecurityAlert(userId, guildId, alertType, title, description, severity = 'medium', metadata = {}) {
        try {
            const alert = await db.insert(securityAlerts).values({
                userId,
                guildId,
                alertType,
                severity,
                title,
                description,
                metadata,
                status: 'active',
                createdAt: new Date()
            }).returning();

            // Log the alert creation
            await this.logAuditEvent(
                userId,
                guildId,
                'security_alert_created',
                'security_alert',
                alert[0].id.toString(),
                null,
                { alertType, severity, title },
                { severity: 'warning' }
            );

            return alert[0];
        } catch (error) {
            console.error('Error creating security alert:', error);
            return null;
        }
    }

    /**
     * Validate transaction for fraud
     */
    async validateTransaction(userId, guildId, transactionData) {
        try {
            const user = await db.select().from(users).where(eq(users.discordId, userId)).limit(1);
            if (!user.length) return { valid: false, reason: 'User not found' };

            const userRecord = user[0];
            const checks = [];

            // Check 1: Account lock status
            if (userRecord.isLocked) {
                checks.push({
                    passed: false,
                    rule: 'account_lock',
                    reason: 'Account is locked'
                });
            }

            // Check 2: Transaction velocity
            const velocityCheck = await this.checkTransactionVelocity(userRecord.id, transactionData.amount);
            checks.push(velocityCheck);

            // Check 3: Transaction amount threshold
            const amountCheck = this.checkTransactionAmount(transactionData.amount);
            checks.push(amountCheck);

            // Check 4: User behavior patterns
            const behaviorCheck = await this.checkUserBehaviorPattern(userRecord.id, transactionData);
            checks.push(behaviorCheck);

            // Check 5: Time-based anomalies
            const timeCheck = this.checkTimeBasedAnomalies(transactionData);
            checks.push(timeCheck);

            // Evaluate all checks
            const failedChecks = checks.filter(check => !check.passed);
            
            if (failedChecks.length > 0) {
                // Create security alert for failed checks
                await this.createSecurityAlert(
                    userRecord.id,
                    guildId,
                    'fraud_attempt',
                    'Suspicious Transaction Detected',
                    `Transaction failed ${failedChecks.length} security checks`,
                    'high',
                    { transactionData, failedChecks }
                );

                return {
                    valid: false,
                    reason: 'Transaction failed security checks',
                    checks: failedChecks
                };
            }

            // Log successful validation
            await this.logAuditEvent(
                userRecord.id,
                guildId,
                'transaction_validated',
                'transaction',
                null,
                null,
                transactionData,
                { severity: 'info' }
            );

            return { valid: true, checks };

        } catch (error) {
            console.error('Error validating transaction:', error);
            return { valid: false, reason: 'Validation error' };
        }
    }

    /**
     * Check transaction velocity
     */
    async checkTransactionVelocity(userId, amount) {
        try {
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
            
            const recentTransactions = await db.select({ count: sql`COUNT(*)` })
                .from(auditLogs)
                .where(and(
                    eq(auditLogs.userId, userId),
                    eq(auditLogs.action, 'transaction_completed'),
                    gte(auditLogs.createdAt, oneHourAgo)
                ));

            const transactionCount = Number(recentTransactions[0]?.count || 0);
            
            return {
                passed: transactionCount < this.suspiciousActivityThresholds.maxTransactionsPerHour,
                rule: 'transaction_velocity',
                reason: transactionCount >= this.suspiciousActivityThresholds.maxTransactionsPerHour 
                    ? `Too many transactions: ${transactionCount}/hour` 
                    : null,
                metadata: { transactionCount, threshold: this.suspiciousActivityThresholds.maxTransactionsPerHour }
            };
        } catch (error) {
            console.error('Error checking transaction velocity:', error);
            return { passed: true, rule: 'transaction_velocity', reason: null };
        }
    }

    /**
     * Check transaction amount
     */
    checkTransactionAmount(amount) {
        const maxAmount = this.suspiciousActivityThresholds.maxValuePerTransaction;
        
        return {
            passed: amount <= maxAmount,
            rule: 'transaction_amount',
            reason: amount > maxAmount ? `Amount exceeds limit: ${amount} > ${maxAmount}` : null,
            metadata: { amount, threshold: maxAmount }
        };
    }

    /**
     * Check user behavior patterns
     */
    async checkUserBehaviorPattern(userId, transactionData) {
        try {
            // Get user's recent transaction history
            const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            
            const recentActivity = await db.select()
                .from(auditLogs)
                .where(and(
                    eq(auditLogs.userId, userId),
                    gte(auditLogs.createdAt, sevenDaysAgo)
                ))
                .orderBy(desc(auditLogs.createdAt))
                .limit(100);

            // Analyze patterns
            const patterns = this.analyzeUserPatterns(recentActivity);
            
            // Check for anomalies
            const isAnomaly = this.detectBehaviorAnomaly(patterns, transactionData);
            
            return {
                passed: !isAnomaly,
                rule: 'behavior_pattern',
                reason: isAnomaly ? 'Transaction deviates from normal behavior pattern' : null,
                metadata: { patterns, transactionData }
            };
        } catch (error) {
            console.error('Error checking user behavior pattern:', error);
            return { passed: true, rule: 'behavior_pattern', reason: null };
        }
    }

    /**
     * Analyze user patterns
     */
    analyzeUserPatterns(activities) {
        const patterns = {
            averageTransactionAmount: 0,
            commonTransactionTypes: {},
            activityTimes: [],
            transactionFrequency: 0
        };

        if (activities.length === 0) return patterns;

        // Calculate average transaction amount
        const transactionAmounts = activities
            .filter(a => a.newValue && a.newValue.amount)
            .map(a => parseFloat(a.newValue.amount));
        
        if (transactionAmounts.length > 0) {
            patterns.averageTransactionAmount = transactionAmounts.reduce((sum, amount) => sum + amount, 0) / transactionAmounts.length;
        }

        // Common transaction types
        activities.forEach(activity => {
            if (activity.action && activity.action.includes('transaction')) {
                patterns.commonTransactionTypes[activity.action] = (patterns.commonTransactionTypes[activity.action] || 0) + 1;
            }
        });

        // Activity times
        patterns.activityTimes = activities.map(a => new Date(a.createdAt).getHours());

        // Transaction frequency (per day)
        patterns.transactionFrequency = activities.length / 7;

        return patterns;
    }

    /**
     * Detect behavior anomaly
     */
    detectBehaviorAnomaly(patterns, transactionData) {
        const amount = parseFloat(transactionData.amount);
        
        // Check if transaction amount is significantly higher than average
        if (patterns.averageTransactionAmount > 0 && amount > patterns.averageTransactionAmount * 5) {
            return true;
        }

        // Check if transaction is at unusual time
        const currentHour = new Date().getHours();
        const usualHours = patterns.activityTimes.reduce((acc, hour) => {
            acc[hour] = (acc[hour] || 0) + 1;
            return acc;
        }, {});

        const isUnusualTime = (usualHours[currentHour] || 0) === 0 && Object.keys(usualHours).length > 0;
        
        return isUnusualTime;
    }

    /**
     * Check time-based anomalies
     */
    checkTimeBasedAnomalies(transactionData) {
        const currentHour = new Date().getHours();
        
        // Flag transactions between 2 AM and 6 AM as potentially suspicious
        const isSuspiciousTime = currentHour >= 2 && currentHour <= 6;
        
        return {
            passed: !isSuspiciousTime || transactionData.amount < 1000, // Allow small transactions at night
            rule: 'time_anomaly',
            reason: isSuspiciousTime && transactionData.amount >= 1000 ? 'Large transaction at unusual time' : null,
            metadata: { currentHour, amount: transactionData.amount }
        };
    }

    /**
     * Handle failed login attempt
     */
    async handleFailedLogin(userId, guildId, metadata = {}) {
        try {
            const user = await db.select().from(users).where(eq(users.discordId, userId)).limit(1);
            if (!user.length) return;

            const userRecord = user[0];
            const failedAttempts = (userRecord.failedLoginAttempts || 0) + 1;
            
            // Update failed login attempts
            await db.update(users)
                .set({ 
                    failedLoginAttempts: failedAttempts,
                    lastIpAddress: metadata.ipAddress,
                    updatedAt: new Date()
                })
                .where(eq(users.id, userRecord.id));

            // Lock account if too many failed attempts
            if (failedAttempts >= this.suspiciousActivityThresholds.maxFailedLoginAttempts) {
                const lockDuration = 30 * 60 * 1000; // 30 minutes
                const lockedUntil = new Date(Date.now() + lockDuration);
                
                await db.update(users)
                    .set({ 
                        isLocked: true,
                        lockedUntil,
                        updatedAt: new Date()
                    })
                    .where(eq(users.id, userRecord.id));

                // Create security alert
                await this.createSecurityAlert(
                    userRecord.id,
                    guildId,
                    'account_compromise',
                    'Account Locked Due to Failed Login Attempts',
                    `Account locked after ${failedAttempts} failed login attempts`,
                    'high',
                    { failedAttempts, lockDuration, metadata }
                );
            }

            // Log audit event
            await this.logAuditEvent(
                userRecord.id,
                guildId,
                'failed_login_attempt',
                'user',
                userRecord.id.toString(),
                { failedAttempts: failedAttempts - 1 },
                { failedAttempts },
                { severity: 'warning', ...metadata }
            );

        } catch (error) {
            console.error('Error handling failed login:', error);
        }
    }

    /**
     * Reset failed login attempts on successful login
     */
    async handleSuccessfulLogin(userId, guildId, metadata = {}) {
        try {
            const user = await db.select().from(users).where(eq(users.discordId, userId)).limit(1);
            if (!user.length) return;

            const userRecord = user[0];
            
            await db.update(users)
                .set({ 
                    failedLoginAttempts: 0,
                    lastLogin: new Date(),
                    lastIpAddress: metadata.ipAddress,
                    isLocked: false,
                    lockedUntil: null,
                    updatedAt: new Date()
                })
                .where(eq(users.id, userRecord.id));

            // Log audit event
            await this.logAuditEvent(
                userRecord.id,
                guildId,
                'successful_login',
                'user',
                userRecord.id.toString(),
                null,
                { loginTime: new Date() },
                { severity: 'info', ...metadata }
            );

        } catch (error) {
            console.error('Error handling successful login:', error);
        }
    }

    /**
     * Create insurance claim
     */
    async createInsuranceClaim(userId, claimType, amount, description, evidence) {
        try {
            const user = await db.select().from(users).where(eq(users.discordId, userId)).limit(1);
            if (!user.length) return { success: false, error: 'User not found' };

            const userRecord = user[0];
            
            const claim = await db.insert(insuranceClaims).values({
                userId: userRecord.id,
                claimType,
                amount: amount.toString(),
                description,
                evidence,
                status: 'pending',
                createdAt: new Date()
            }).returning();

            // Log audit event
            await this.logAuditEvent(
                userRecord.id,
                null,
                'insurance_claim_created',
                'insurance_claim',
                claim[0].id.toString(),
                null,
                { claimType, amount, description },
                { severity: 'info' }
            );

            return { success: true, claim: claim[0] };
        } catch (error) {
            console.error('Error creating insurance claim:', error);
            return { success: false, error: 'Failed to create claim' };
        }
    }

    /**
     * Process insurance claim
     */
    async processInsuranceClaim(claimId, adminUserId, decision, approvedAmount = null) {
        try {
            const claim = await db.select().from(insuranceClaims).where(eq(insuranceClaims.id, claimId)).limit(1);
            if (!claim.length) return { success: false, error: 'Claim not found' };

            const claimRecord = claim[0];
            
            const updateData = {
                status: decision,
                processedAt: new Date(),
                updatedAt: new Date()
            };

            if (decision === 'approved' && approvedAmount) {
                updateData.approvedAmount = approvedAmount.toString();
                updateData.approvedBy = adminUserId;
            }

            await db.update(insuranceClaims)
                .set(updateData)
                .where(eq(insuranceClaims.id, claimId));

            // Log audit event
            await this.logAuditEvent(
                adminUserId,
                null,
                'insurance_claim_processed',
                'insurance_claim',
                claimId.toString(),
                { status: claimRecord.status },
                { status: decision, approvedAmount },
                { severity: 'info' }
            );

            return { success: true };
        } catch (error) {
            console.error('Error processing insurance claim:', error);
            return { success: false, error: 'Failed to process claim' };
        }
    }

    /**
     * Load fraud detection rules
     */
    async loadFraudDetectionRules() {
        try {
            const rules = await db.select().from(fraudDetectionRules).where(eq(fraudDetectionRules.isActive, true));
            
            for (const rule of rules) {
                this.fraudRules.set(rule.id, rule);
            }

            console.log(`📋 Loaded ${rules.length} fraud detection rules`);
        } catch (error) {
            console.error('Error loading fraud detection rules:', error);
        }
    }

    /**
     * Start monitoring services
     */
    startMonitoringServices() {
        // Clean up old audit logs every hour
        setInterval(() => {
            this.cleanupOldAuditLogs();
        }, 60 * 60 * 1000);

        // Process security alerts every 10 minutes
        setInterval(() => {
            this.processSecurityAlerts();
        }, 10 * 60 * 1000);

        console.log('🔍 Security monitoring services started');
    }

    /**
     * Clean up old audit logs
     */
    async cleanupOldAuditLogs() {
        try {
            const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            
            const result = await db.delete(auditLogs)
                .where(lte(auditLogs.createdAt, thirtyDaysAgo));

            console.log('🧹 Cleaned up old audit logs');
        } catch (error) {
            console.error('Error cleaning up audit logs:', error);
        }
    }

    /**
     * Process security alerts
     */
    async processSecurityAlerts() {
        try {
            const activeAlerts = await db.select()
                .from(securityAlerts)
                .where(eq(securityAlerts.status, 'active'))
                .orderBy(desc(securityAlerts.createdAt))
                .limit(10);

            for (const alert of activeAlerts) {
                await this.processSecurityAlert(alert);
            }
        } catch (error) {
            console.error('Error processing security alerts:', error);
        }
    }

    /**
     * Process individual security alert
     */
    async processSecurityAlert(alert) {
        try {
            // Auto-resolve certain types of alerts after time
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            
            if (alert.createdAt < oneDayAgo && alert.alertType === 'suspicious_activity') {
                await db.update(securityAlerts)
                    .set({ status: 'resolved', resolvedAt: new Date() })
                    .where(eq(securityAlerts.id, alert.id));
            }
        } catch (error) {
            console.error('Error processing security alert:', error);
        }
    }

    /**
     * Get security statistics
     */
    async getSecurityStats(guildId = null) {
        try {
            const stats = {
                totalAlerts: 0,
                activeAlerts: 0,
                resolvedAlerts: 0,
                criticalAlerts: 0,
                recentActivities: 0,
                lockedAccounts: 0
            };

            // Get alert counts
            const whereClause = guildId ? eq(securityAlerts.guildId, guildId) : undefined;
            
            const alerts = await db.select({
                status: securityAlerts.status,
                severity: securityAlerts.severity
            }).from(securityAlerts).where(whereClause);

            stats.totalAlerts = alerts.length;
            stats.activeAlerts = alerts.filter(a => a.status === 'active').length;
            stats.resolvedAlerts = alerts.filter(a => a.status === 'resolved').length;
            stats.criticalAlerts = alerts.filter(a => a.severity === 'critical').length;

            // Get recent activity count
            const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
            const recentActivities = await db.select({ count: sql`COUNT(*)` })
                .from(auditLogs)
                .where(gte(auditLogs.createdAt, oneDayAgo));

            stats.recentActivities = Number(recentActivities[0]?.count || 0);

            // Get locked accounts count
            const lockedAccounts = await db.select({ count: sql`COUNT(*)` })
                .from(users)
                .where(eq(users.isLocked, true));

            stats.lockedAccounts = Number(lockedAccounts[0]?.count || 0);

            return stats;
        } catch (error) {
            console.error('Error getting security stats:', error);
            return null;
        }
    }

    /**
     * Cleanup service
     */
    cleanup() {
        console.log('🔒 Security service cleanup completed');
    }
}

module.exports = SecurityService;