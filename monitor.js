#!/usr/bin/env node

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Vexium Bot Monitor...');

let botProcess = null;
let restartCount = 0;
const MAX_RESTARTS = 100; // Increased from 10 to 100
const RESTART_DELAY = 3000; // Reduced from 5 to 3 seconds

function startBot() {
    console.log(`🔄 Starting bot process... (Restart count: ${restartCount})`);
    
    botProcess = spawn('node', ['index.js'], {
        stdio: 'inherit',
        cwd: __dirname
    });

    botProcess.on('close', (code) => {
        console.log(`🛑 Bot process exited with code ${code}`);
        
        if (code !== 0 && restartCount < MAX_RESTARTS) {
            console.log(`🔄 Restarting bot in ${RESTART_DELAY / 1000} seconds...`);
            setTimeout(() => {
                restartCount++;
                startBot();
            }, RESTART_DELAY);
        } else if (restartCount >= MAX_RESTARTS) {
            console.error('❌ Maximum restart attempts reached. Bot monitor stopping.');
            process.exit(1);
        } else {
            console.log('✅ Bot stopped gracefully.');
            process.exit(0);
        }
    });

    botProcess.on('error', (error) => {
        console.error('❌ Bot process error:', error);
        
        if (restartCount < MAX_RESTARTS) {
            console.log(`🔄 Restarting bot in ${RESTART_DELAY / 1000} seconds...`);
            setTimeout(() => {
                restartCount++;
                startBot();
            }, RESTART_DELAY);
        }
    });
}

// Handle process termination
process.on('SIGTERM', () => {
    console.log('🛑 Monitor received SIGTERM, stopping bot...');
    if (botProcess) {
        botProcess.kill('SIGTERM');
    }
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('🛑 Monitor received SIGINT, stopping bot...');
    if (botProcess) {
        botProcess.kill('SIGINT');
    }
    process.exit(0);
});

// Start the bot
startBot();

// Enhanced health check every 15 seconds
setInterval(() => {
    if (botProcess && !botProcess.killed) {
        console.log('💓 Bot monitor heartbeat: Process is running');
    } else {
        console.warn('⚠️ Bot process not detected, attempting restart...');
        if (restartCount < MAX_RESTARTS) {
            restartCount++;
            startBot();
        }
    }
}, 15000); // Reduced from 30 to 15 seconds

// Additional process verification
setInterval(() => {
    if (botProcess) {
        try {
            // Send signal 0 to check if process exists
            process.kill(botProcess.pid, 0);
            console.log('✅ Bot process verification: Alive');
        } catch (error) {
            console.warn('⚠️ Bot process verification failed, restarting...');
            if (restartCount < MAX_RESTARTS) {
                restartCount++;
                startBot();
            }
        }
    }
}, 10000); // Every 10 seconds