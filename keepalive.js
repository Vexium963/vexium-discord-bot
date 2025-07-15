#!/usr/bin/env node

/**
 * DEDICATED KEEP-ALIVE SYSTEM
 * Separate process to ensure Replit stays active
 */

const http = require('http');
const express = require('express');

console.log('🔄 Starting dedicated keep-alive system...');

const app = express();
const PORT = 3000;

// Keep-alive endpoint
app.get('/', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Vexium Bot - Keep Alive</title>
        <meta http-equiv="refresh" content="30">
        <style>
            body { 
                font-family: Arial, sans-serif; 
                background: #1a1a2e; 
                color: white; 
                text-align: center; 
                padding: 50px;
            }
            .status { 
                font-size: 24px; 
                color: #00ff00; 
                margin: 20px 0;
                animation: pulse 2s infinite;
            }
            @keyframes pulse {
                0% { opacity: 1; }
                50% { opacity: 0.5; }
                100% { opacity: 1; }
            }
        </style>
    </head>
    <body>
        <h1>🤖 Vexium Bot Keep-Alive</h1>
        <div class="status">✅ ACTIVE</div>
        <p>Auto-refresh every 30 seconds</p>
        <p>Uptime: ${Math.floor(process.uptime())} seconds</p>
    </body>
    </html>
    `);
});

// Health ping endpoint
app.get('/ping', (req, res) => {
    res.json({ 
        status: 'alive', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌐 Keep-alive server running on port ${PORT}`);
});

// Self-ping system
setInterval(() => {
    const options = {
        hostname: 'localhost',
        port: PORT,
        path: '/ping',
        method: 'GET'
    };
    
    const req = http.request(options, (res) => {
        console.log('🔄 Keep-alive ping successful');
    });
    
    req.on('error', (error) => {
        console.log('Keep-alive ping error:', error.message);
    });
    
    req.end();
}, 25000); // Every 25 seconds

console.log('🔄 Keep-alive system fully active');