const express = require('express');
const path = require('path');
const fs = require('fs');
const { db } = require('./server/storage');
const { houses, furnitureCatalog, petSpecies } = require('./shared/schema');

// Create Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Serve dashboard
app.use('/dashboard', express.static(path.join(__dirname, 'public/dashboard')));

// API Routes for Housing & Pets Dashboard
app.get('/api/houses', async (req, res) => {
    try {
        const allHouses = await db.select().from(houses).orderBy(houses.price);
        res.json(allHouses);
    } catch (error) {
        console.error('Error fetching houses:', error);
        res.status(500).json({ error: 'Failed to fetch houses' });
    }
});

app.get('/api/furniture', async (req, res) => {
    try {
        const allFurniture = await db.select().from(furnitureCatalog).orderBy(furnitureCatalog.category, furnitureCatalog.name);
        res.json(allFurniture);
    } catch (error) {
        console.error('Error fetching furniture:', error);
        res.status(500).json({ error: 'Failed to fetch furniture' });
    }
});

app.get('/api/pets', async (req, res) => {
    try {
        const allPets = await db.select().from(petSpecies).orderBy(petSpecies.category, petSpecies.base_price);
        res.json(allPets);
    } catch (error) {
        console.error('Error fetching pets:', error);
        res.status(500).json({ error: 'Failed to fetch pets' });
    }
});

// Download page route
app.get('/download', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'download.html'));
});

// ZIP file download route
app.get('/vexium-chatgpt-analysis.zip', (req, res) => {
    const zipPath = path.join(__dirname, 'public', 'vexium-chatgpt-analysis.zip');
    if (fs.existsSync(zipPath)) {
        res.download(zipPath, 'vexium-chatgpt-analysis.zip');
    } else {
        res.status(404).send('File not found');
    }
});

// Dashboard route - serve React app
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/dashboard/index.html'));
});

// Basic HTML page to keep the bot alive
app.get('/', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Vexium Bot - Keep Alive</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body {
                font-family: Arial, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                margin: 0;
                padding: 20px;
                min-height: 100vh;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
            }
            .container {
                text-align: center;
                max-width: 600px;
                padding: 30px;
                background: rgba(255, 255, 255, 0.1);
                border-radius: 20px;
                backdrop-filter: blur(10px);
            }
            h1 {
                font-size: 2.5em;
                margin-bottom: 20px;
                text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
            }
            .status {
                font-size: 1.2em;
                margin: 20px 0;
                padding: 15px;
                background: rgba(0, 255, 0, 0.2);
                border-radius: 10px;
                border: 2px solid rgba(0, 255, 0, 0.5);
            }
            .info {
                font-size: 1em;
                margin: 15px 0;
                opacity: 0.9;
            }
            .pulse {
                animation: pulse 2s infinite;
            }
            @keyframes pulse {
                0% { opacity: 1; }
                50% { opacity: 0.7; }
                100% { opacity: 1; }
            }
            .mobile-tip {
                background: rgba(255, 255, 255, 0.1);
                padding: 20px;
                border-radius: 10px;
                margin-top: 20px;
                font-size: 1.1em;
            }
            .download-btn {
                display: inline-block;
                background: #28a745;
                color: white;
                padding: 15px 30px;
                text-decoration: none;
                border-radius: 10px;
                font-size: 18px;
                margin: 20px 0;
                transition: background 0.3s;
                border: 2px solid #28a745;
            }
            .download-btn:hover {
                background: #218838;
                border-color: #218838;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>🤖 Vexium Discord Bot</h1>
            <div class="status pulse">
                ✅ Bot is Running
            </div>
            <div class="info">
                Commands Available: 49
            </div>
            <div class="info">
                Uptime: <span id="uptime">Calculating...</span>
            </div>
            <a href="/download" class="download-btn">📦 Download Bot Package (410KB)</a>
            <div class="info">Complete bot with all 38 commands, autonomous systems included</div>
            <div class="mobile-tip">
                📱 <strong>Mobile Users:</strong><br>
                Keep this page open in your mobile browser to keep the bot running!<br>
                Add this page to your home screen for easy access.
            </div>
        </div>

        <script>
            // Keep the page alive
            setInterval(() => {
                fetch('/ping')
                    .then(response => response.json())
                    .then(data => {
                        document.getElementById('uptime').textContent = data.uptime;
                    })
                    .catch(error => {
                        console.log('Keep-alive ping sent');
                    });
            }, 30000); // Ping every 30 seconds

            // Calculate uptime
            let startTime = Date.now();
            setInterval(() => {
                let uptime = Math.floor((Date.now() - startTime) / 1000);
                let hours = Math.floor(uptime / 3600);
                let minutes = Math.floor((uptime % 3600) / 60);
                let seconds = uptime % 60;
                document.getElementById('uptime').textContent = 
                    hours + 'h ' + minutes + 'm ' + seconds + 's';
            }, 1000);

            // Prevent mobile sleep
            let wakeLock = null;
            if ('wakeLock' in navigator) {
                navigator.wakeLock.request('screen').then((lock) => {
                    wakeLock = lock;
                    console.log('Screen wake lock acquired');
                }).catch((err) => {
                    console.log('Wake lock failed:', err);
                });
            }
        </script>
    </body>
    </html>
    `);
});

// Download endpoint for the bot package
app.get('/download', (req, res) => {
    const filePath = path.join(__dirname, 'vexium-discord-bot.zip');
    
    if (fs.existsSync(filePath)) {
        res.download(filePath, 'vexium-discord-bot.zip', (err) => {
            if (err) {
                console.error('Download error:', err);
                res.status(500).send('Download failed');
            }
        });
    } else {
        res.status(404).send('File not found');
    }
});

// Enhanced keep-alive endpoint with bot status
app.get('/ping', (req, res) => {
    const botStatus = global.client ? {
        online: global.client.readyAt !== null,
        guilds: global.client.guilds ? global.client.guilds.cache.size : 0,
        ping: global.client.ws ? global.client.ws.ping : -1,
        uptime: global.client.readyAt ? Date.now() - global.client.readyAt : 0
    } : { online: false };
    
    console.log('🔄 Keep-alive ping received - Bot status:', botStatus.online ? 'Online' : 'Offline');
    
    res.json({ 
        status: 'alive', 
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        bot: botStatus
    });
});

// Comprehensive health check endpoint
app.get('/health', (req, res) => {
    const botStatus = global.client ? {
        ready: global.client.isReady(),
        guilds: global.client.guilds?.cache?.size || 0,
        ping: global.client.ws?.ping || -1,
        uptime: global.client.uptime || 0
    } : { ready: false, guilds: 0, ping: -1, uptime: 0 };
    
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        bot: botStatus
    });
});

// Detailed status endpoint for monitoring
app.get('/status', (req, res) => {
    const memUsage = process.memoryUsage();
    res.json({
        service: 'Vexium Discord Bot',
        status: 'operational',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'production',
        process: {
            pid: process.pid,
            uptime: process.uptime(),
            memory: {
                rss: Math.round(memUsage.rss / 1024 / 1024) + ' MB',
                heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + ' MB',
                heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + ' MB'
            }
        },
        bot: global.client ? {
            ready: global.client.isReady(),
            guilds: global.client.guilds?.cache?.size || 0,
            commands: global.client.commands?.size || 0,
            ping: global.client.ws?.ping || -1,
            uptime: global.client.uptime || 0
        } : null
    });
});

// Start the server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌐 Keep-alive server running on port ${PORT}`);
    console.log(`📱 Mobile users: Open this link to keep bot alive: http://localhost:${PORT}`);
});

module.exports = app;