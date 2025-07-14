const { Client, GatewayIntentBits } = require('discord.js');
const AutoFixer = require('./utils/autoFixer');

// Test script to demonstrate error reporting system
async function testErrorReporting() {
    console.log('🧪 Testing Error Reporting System...\n');

    // Create a mock Discord client
    const client = {
        guilds: {
            cache: new Map()
        }
    };

    // Create AutoFixer instance
    const autoFixer = new AutoFixer(client);

    // Test 1: Command Error Reporting
    console.log('Test 1: Command Error Reporting');
    const commandError = new Error('Command execution failed');
    commandError.name = 'CommandError';
    
    const commandContext = {
        command: 'daily',
        userId: '123456789',
        guildId: '987654321',
        attempted_fixes: 2,
        timestamp: Date.now()
    };
    
    await autoFixer.reportToDevelopment(commandError, commandContext);
    console.log('✅ Command error reported successfully\n');

    // Test 2: Button Interaction Error Reporting
    console.log('Test 2: Button Interaction Error Reporting');
    const buttonError = new Error('Button interaction timeout');
    buttonError.name = 'InteractionError';
    
    const buttonContext = {
        command: 'button_interaction',
        customId: 'help_category_economy',
        userId: '123456789',
        guildId: '987654321',
        attempted_fixes: 1,
        timestamp: Date.now()
    };
    
    await autoFixer.reportToDevelopment(buttonError, buttonContext);
    console.log('✅ Button error reported successfully\n');

    // Test 3: Database Error Reporting
    console.log('Test 3: Database Error Reporting');
    const dbError = new Error('Database connection failed');
    dbError.name = 'DatabaseError';
    
    const dbContext = {
        command: 'profile',
        userId: '123456789',
        guildId: '987654321',
        attempted_fixes: 3,
        timestamp: Date.now()
    };
    
    await autoFixer.reportToDevelopment(dbError, dbContext);
    console.log('✅ Database error reported successfully\n');

    // Test 4: Auto-Fix Failure Reporting
    console.log('Test 4: Auto-Fix Failure Reporting');
    const fixError = new Error('Auto-fix mechanism failed');
    fixError.name = 'AutoFixError';
    
    const fixContext = {
        command: 'work',
        errorType: 'AUTO_FIX_ERROR',
        attempted_fixes: 2,
        original_error: 'Command timeout',
        userId: 'system',
        guildId: 'system',
        timestamp: Date.now()
    };
    
    await autoFixer.reportToDevelopment(fixError, fixContext);
    console.log('✅ Auto-fix failure reported successfully\n');

    console.log('🎉 All error reporting tests completed!');
    console.log('📁 Check the logs/ directory for generated error reports');
}

// Run the test
testErrorReporting().catch(console.error);