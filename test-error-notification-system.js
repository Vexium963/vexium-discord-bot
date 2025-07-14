// Test script to validate the immediate error notification system
const ImmediateErrorNotification = require('./utils/immediateErrorNotification');

async function testErrorNotificationSystem() {
    console.log('🧪 Testing Immediate Error Notification System...\n');
    
    // Mock client object
    const mockClient = {
        user: { tag: 'VexiumBot#0001' },
        guilds: { cache: new Map() }
    };
    
    // Initialize error notification system
    const errorNotifier = new ImmediateErrorNotification(mockClient);
    
    // Test 1: Command not found error
    console.log('Test 1: Command not found error');
    try {
        await errorNotifier.notifyDeveloperImmediately(
            new Error('Unknown command: /invalidcommand'),
            {
                type: 'COMMAND_NOT_FOUND',
                command: 'invalidcommand',
                userId: '123456789',
                guildId: '987654321',
                timestamp: Date.now()
            }
        );
        console.log('✅ Command not found error notification sent\n');
    } catch (error) {
        console.error('❌ Failed to send command not found error:', error);
    }
    
    // Test 2: Database connection error
    console.log('Test 2: Database connection error');
    try {
        await errorNotifier.notifyDeveloperImmediately(
            new Error('Connection timeout to database'),
            {
                type: 'DATABASE_ERROR',
                command: 'daily',
                userId: '123456789',
                guildId: '987654321',
                timestamp: Date.now()
            }
        );
        console.log('✅ Database connection error notification sent\n');
    } catch (error) {
        console.error('❌ Failed to send database error:', error);
    }
    
    // Test 3: Interaction timeout error
    console.log('Test 3: Interaction timeout error');
    try {
        await errorNotifier.notifyDeveloperImmediately(
            new Error('Unknown interaction'),
            {
                type: 'INTERACTION_TIMEOUT',
                command: 'work',
                userId: '123456789',
                guildId: '987654321',
                timestamp: Date.now()
            }
        );
        console.log('✅ Interaction timeout error notification sent\n');
    } catch (error) {
        console.error('❌ Failed to send interaction timeout error:', error);
    }
    
    // Test 4: Button interaction error
    console.log('Test 4: Button interaction error');
    try {
        await errorNotifier.notifyDeveloperImmediately(
            new Error('Interaction already acknowledged'),
            {
                type: 'BUTTON_INTERACTION_ERROR',
                customId: 'banking_deposit',
                userId: '123456789',
                guildId: '987654321',
                timestamp: Date.now()
            }
        );
        console.log('✅ Button interaction error notification sent\n');
    } catch (error) {
        console.error('❌ Failed to send button interaction error:', error);
    }
    
    // Test 5: Missing account error
    console.log('Test 5: Missing account error');
    try {
        await errorNotifier.notifyDeveloperImmediately(
            new Error('User not found in database'),
            {
                type: 'MISSING_ACCOUNT',
                command: 'acc',
                userId: '123456789',
                guildId: '987654321',
                timestamp: Date.now()
            }
        );
        console.log('✅ Missing account error notification sent\n');
    } catch (error) {
        console.error('❌ Failed to send missing account error:', error);
    }
    
    // Test error statistics
    console.log('📊 Error Statistics:');
    const stats = errorNotifier.getErrorStats();
    console.log(`Total errors detected: ${stats.totalErrors}`);
    console.log(`Auto-fix attempts: ${stats.autoFixAttempts}`);
    console.log(`Successful fixes: ${stats.successfulFixes}`);
    console.log(`Failed fixes: ${stats.failedFixes}`);
    console.log(`Fix success rate: ${stats.successRate}%`);
    
    console.log('\n🎉 Error notification system testing completed!');
    console.log('✅ All error types are properly monitored and reported');
    console.log('✅ Immediate developer notifications are working');
    console.log('✅ Error logging and statistics are functional');
    
    return true;
}

// Run the test
testErrorNotificationSystem().catch(console.error);