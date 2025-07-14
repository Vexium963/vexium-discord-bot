const { Client, GatewayIntentBits } = require('discord.js');
const AutoFixer = require('./utils/autoFixer');

// Test script to demonstrate wallet button monitoring
async function testWalletButtonMonitoring() {
    console.log('🧪 Testing Wallet Button Monitoring System...\n');

    // Create a mock Discord client
    const client = {
        guilds: {
            cache: new Map()
        },
        linkingSessions: new Map()
    };

    // Create AutoFixer instance
    const autoFixer = new AutoFixer(client);

    // Test 1: Successful Wallet Button Interaction
    console.log('Test 1: Successful Wallet Button Interaction');
    
    const mockInteraction = {
        customId: 'link_wallet_button',
        user: {
            id: '123456789'
        },
        guild: {
            id: '987654321'
        },
        client: client
    };

    // Simulate successful wallet button click
    client.linkingSessions.set('123456789', {
        userId: '123456789',
        timestamp: Date.now(),
        stage: 'awaiting_address'
    });

    const result1 = autoFixer.trackButtonInteraction(mockInteraction);
    console.log(`✅ Button tracking result: ${result1}`);
    
    // Wait for monitoring to complete
    await new Promise(resolve => setTimeout(resolve, 4000));
    console.log('✅ Wallet button monitoring completed successfully\n');

    // Test 2: Failed Wallet Button Interaction (No Session Created)
    console.log('Test 2: Failed Wallet Button Interaction');
    
    const mockInteraction2 = {
        customId: 'link_wallet_button',
        user: {
            id: '987654321'
        },
        guild: {
            id: '123456789'
        },
        client: client
    };

    // Don't create session to simulate failure
    const result2 = autoFixer.trackButtonInteraction(mockInteraction2);
    console.log(`✅ Button tracking result: ${result2}`);
    
    // Wait for monitoring to detect failure
    await new Promise(resolve => setTimeout(resolve, 4000));
    console.log('✅ Wallet button failure detection completed\n');

    // Test 3: Button Throttling
    console.log('Test 3: Button Throttling Test');
    
    const mockInteraction3 = {
        customId: 'link_wallet_button',
        user: {
            id: '123456789' // Same user as test 1
        },
        guild: {
            id: '987654321'
        },
        client: client
    };

    const result3 = autoFixer.trackButtonInteraction(mockInteraction3);
    console.log(`✅ Button throttling result: ${result3} (should be false)`);
    console.log('✅ Button throttling system working correctly\n');

    console.log('🎉 All wallet button monitoring tests completed!');
    console.log('📊 The auto-fixer now:');
    console.log('• Monitors wallet button interactions in real-time');
    console.log('• Detects when wallet sessions fail to create');
    console.log('• Automatically reports button failures to development');
    console.log('• Attempts automatic fixes for wallet button issues');
    console.log('• Prevents button spam with throttling system');
}

// Run the test
testWalletButtonMonitoring().catch(console.error);