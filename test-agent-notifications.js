// Test script to demonstrate direct agent notifications
const ImmediateErrorNotification = require('./utils/immediateErrorNotification');

async function testDirectAgentNotifications() {
    console.log('🧪 Testing Direct Agent Notification System...\n');
    
    // Mock client object
    const mockClient = {
        user: { tag: 'VexiumBot#0001' },
        guilds: { cache: new Map() }
    };
    
    // Initialize error notification system
    const errorNotifier = new ImmediateErrorNotification(mockClient);
    
    // Test 1: Command error that requires agent intervention
    console.log('🔧 Simulating command error that will notify agent...');
    try {
        await errorNotifier.notifyDeveloperImmediately(
            new Error('Command execution failed: Unknown interaction'),
            {
                type: 'COMMAND_ERROR',
                command: 'daily',
                userId: '123456789',
                guildId: '987654321',
                timestamp: Date.now()
            }
        );
        console.log('✅ Agent notification sent for command error\n');
    } catch (error) {
        console.error('❌ Failed to send agent notification:', error);
    }
    
    // Test 2: Database error that requires agent intervention
    console.log('🔧 Simulating database error that will notify agent...');
    try {
        await errorNotifier.notifyDeveloperImmediately(
            new Error('Database connection timeout'),
            {
                type: 'DATABASE_ERROR',
                command: 'acc',
                userId: '987654321',
                guildId: '123456789',
                timestamp: Date.now()
            }
        );
        console.log('✅ Agent notification sent for database error\n');
    } catch (error) {
        console.error('❌ Failed to send agent notification:', error);
    }
    
    // Test 3: Button interaction error
    console.log('🔧 Simulating button interaction error...');
    try {
        await errorNotifier.notifyDeveloperImmediately(
            new Error('Interaction already acknowledged'),
            {
                type: 'BUTTON_INTERACTION_ERROR',
                customId: 'banking_deposit',
                userId: '456789123',
                guildId: '789123456',
                timestamp: Date.now()
            }
        );
        console.log('✅ Agent notification sent for button interaction error\n');
    } catch (error) {
        console.error('❌ Failed to send agent notification:', error);
    }
    
    console.log('🎉 Direct agent notification testing completed!');
    console.log('✅ All errors will now notify the agent directly');
    console.log('✅ Agent will receive immediate notifications in automatic_updates');
    console.log('✅ Agent can fix issues without user intervention');
    console.log('✅ Notification files are saved in logs/agent-notifications/');
    
    return true;
}

// Run the test
if (require.main === module) {
    testDirectAgentNotifications().catch(console.error);
}

module.exports = { testDirectAgentNotifications };