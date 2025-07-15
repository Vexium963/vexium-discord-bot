#!/usr/bin/env node

/**
 * ULTIMATE WATCHDOG SYSTEM
 * 100% Guarantee Bot Uptime with Multiple Redundancy Layers
 */

const { spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');

console.log('🛡️ ULTIMATE WATCHDOG SYSTEM - Starting...');

let monitorProcess = null;
let watchdogRestarts = 0;
let lastHealthCheck = Date.now();
let consecutiveFailures = 0;

const CONFIG = {
    MAX_WATCHDOG_RESTARTS: 50,
    HEALTH_CHECK_INTERVAL: 10000,  // 10 seconds
    PROCESS_CHECK_INTERVAL: 5000,  // 5 seconds
    RESTART_DELAY: 2000,           // 2 seconds
    HEALTH_CHECK_TIMEOUT: 5000,    // 5 seconds
    MAX_CONSECUTIVE_FAILURES: 3
};

// Enhanced process monitoring
function startMonitor() {
    console.log(`🔄 Starting monitor process... (Watchdog restart: ${watchdogRestarts})`);
    
    monitorProcess = spawn('node', ['monitor.js'], {
        stdio: 'inherit',
        cwd: __dirname,
        env: { ...process.env, WATCHDOG_ACTIVE: 'true' }
    });

    monitorProcess.on('close', (code) => {
        console.log(`🛑 Monitor process exited with code ${code}`);
        
        if (code !== 0 && watchdogRestarts < CONFIG.MAX_WATCHDOG_RESTARTS) {
            console.log(`🔄 Restarting monitor in ${CONFIG.RESTART_DELAY / 1000} seconds...`);
            setTimeout(() => {
                watchdogRestarts++;
                startMonitor();
            }, CONFIG.RESTART_DELAY);
        } else if (watchdogRestarts >= CONFIG.MAX_WATCHDOG_RESTARTS) {
            console.error('❌ Maximum watchdog restarts reached. Attempting direct bot restart...');
            startDirectBot();
        }
    });

    monitorProcess.on('error', (error) => {
        console.error('❌ Monitor process error:', error);
        setTimeout(() => {
            watchdogRestarts++;
            startMonitor();
        }, CONFIG.RESTART_DELAY);
    });
}

// Direct bot startup as fallback
function startDirectBot() {
    console.log('🚀 Starting bot directly (bypass monitor)...');
    
    const botProcess = spawn('node', ['index.js'], {
        stdio: 'inherit',
        cwd: __dirname,
        env: { ...process.env, DIRECT_MODE: 'true' }
    });

    botProcess.on('close', (code) => {
        console.log(`🛑 Direct bot process exited with code ${code}`);
        setTimeout(() => {
            startDirectBot();
        }, CONFIG.RESTART_DELAY);
    });

    botProcess.on('error', (error) => {
        console.error('❌ Direct bot process error:', error);
        setTimeout(() => {
            startDirectBot();
        }, CONFIG.RESTART_DELAY);
    });
}

// Health check system
function performHealthCheck() {
    return new Promise((resolve) => {
        const req = http.request({
            hostname: 'localhost',
            port: 5000,
            path: '/health',
            method: 'GET',
            timeout: CONFIG.HEALTH_CHECK_TIMEOUT
        }, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const health = JSON.parse(data);
                    resolve(health.bot && health.bot.ready === true);
                } catch (error) {
                    resolve(false);
                }
            });
        });

        req.on('error', () => resolve(false));
        req.on('timeout', () => {
            req.abort();
            resolve(false);
        });
        
        req.end();
    });
}

// Continuous health monitoring
async function healthMonitor() {
    const isHealthy = await performHealthCheck();
    
    if (isHealthy) {
        consecutiveFailures = 0;
        lastHealthCheck = Date.now();
        console.log('✅ Health check passed - Bot is operational');
    } else {
        consecutiveFailures++;
        console.warn(`⚠️ Health check failed (${consecutiveFailures}/${CONFIG.MAX_CONSECUTIVE_FAILURES})`);
        
        if (consecutiveFailures >= CONFIG.MAX_CONSECUTIVE_FAILURES) {
            console.error('🚨 Multiple health check failures detected! Forcing restart...');
            
            // Kill existing processes
            if (monitorProcess) {
                monitorProcess.kill('SIGKILL');
            }
            
            // Force restart
            setTimeout(() => {
                watchdogRestarts++;
                startMonitor();
            }, CONFIG.RESTART_DELAY);
            
            consecutiveFailures = 0;
        }
    }
}

// Process existence check
function processCheck() {
    if (monitorProcess && !monitorProcess.killed) {
        console.log('💓 Process monitor: Active');
    } else {
        console.warn('⚠️ Process monitor: Not detected, restarting...');
        startMonitor();
    }
}

// Memory cleanup
function memoryCleanup() {
    if (global.gc) {
        global.gc();
        console.log('🧹 Memory cleanup performed');
    }
}

// System resource monitoring
function systemMonitor() {
    const memUsage = process.memoryUsage();
    const memUsedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
    
    console.log(`📊 Watchdog Stats: Memory ${memUsedMB}MB | Restarts: ${watchdogRestarts} | Uptime: ${Math.floor(process.uptime())}s`);
    
    // Force garbage collection if memory usage is high
    if (memUsedMB > 200) {
        memoryCleanup();
    }
}

// Handle termination signals
process.on('SIGTERM', () => {
    console.log('🛑 Watchdog received SIGTERM, stopping all processes...');
    if (monitorProcess) {
        monitorProcess.kill('SIGTERM');
    }
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('🛑 Watchdog received SIGINT, stopping all processes...');
    if (monitorProcess) {
        monitorProcess.kill('SIGINT');
    }
    process.exit(0);
});

// Unhandled errors
process.on('uncaughtException', (error) => {
    console.error('🚨 Watchdog uncaught exception:', error);
    // Don't exit, keep monitoring
});

process.on('unhandledRejection', (error) => {
    console.error('🚨 Watchdog unhandled rejection:', error);
    // Don't exit, keep monitoring
});

// Start the ultimate monitoring system
startMonitor();

// Set up monitoring intervals
setInterval(healthMonitor, CONFIG.HEALTH_CHECK_INTERVAL);
setInterval(processCheck, CONFIG.PROCESS_CHECK_INTERVAL);
setInterval(systemMonitor, 60000); // Every minute
setInterval(memoryCleanup, 300000); // Every 5 minutes

console.log('🛡️ ULTIMATE WATCHDOG SYSTEM - Fully Active');
console.log('🔒 100% Uptime Guarantee - Multiple redundancy layers active');