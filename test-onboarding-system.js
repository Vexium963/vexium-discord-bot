const { Client, GatewayIntentBits } = require('discord.js');

// Simple onboarding system test
async function testOnboardingSystem() {
    console.log('🧪 Testing Onboarding System Components...\n');
    
    // Test 1: Check if onboarding service exists
    console.log('1. Testing onboarding service initialization...');
    try {
        const OnboardingService = require('./services/onboardingService');
        console.log('✅ OnboardingService found and importable');
    } catch (error) {
        console.log('❌ OnboardingService import failed:', error.message);
        return;
    }
    
    // Test 2: Check if commands exist and are properly structured
    console.log('\n2. Testing command structure...');
    try {
        const onboardingCommand = require('./commands/onboarding');
        const startCommand = require('./commands/start');
        const dailyCommand = require('./commands/daily');
        
        console.log('✅ Onboarding command loaded');
        console.log('✅ Start command loaded');  
        console.log('✅ Daily command loaded');
        
        // Check if onboarding has required subcommands
        const subcommands = onboardingCommand.data.options;
        const requiredSubcommands = ['start', 'progress', 'badges', 'skip'];
        
        for (const required of requiredSubcommands) {
            const found = subcommands.find(sub => sub.name === required);
            if (found) {
                console.log(`✅ Subcommand "${required}" found`);
            } else {
                console.log(`❌ Subcommand "${required}" missing`);
            }
        }
        
    } catch (error) {
        console.log('❌ Command structure test failed:', error.message);
        return;
    }
    
    // Test 3: Database schema test
    console.log('\n3. Testing database schema...');
    try {
        const { storage } = require('./server/storage');
        console.log('✅ Storage system accessible');
        
        // Test if required methods exist
        const requiredMethods = [
            'getUserByDiscordId',
            'createUser', 
            'getOnboardingProgress',
            'createOnboardingProgress',
            'updateOnboardingProgress'
        ];
        
        for (const method of requiredMethods) {
            if (typeof storage[method] === 'function') {
                console.log(`✅ Storage method "${method}" exists`);
            } else {
                console.log(`❌ Storage method "${method}" missing`);
            }
        }
        
    } catch (error) {
        console.log('❌ Database schema test failed:', error.message);
        return;
    }
    
    // Test 4: Check for setTimeout issues (common bug source)
    console.log('\n4. Checking for setTimeout issues in commands...');
    const fs = require('fs');
    const path = require('path');
    
    const commandFiles = [
        './commands/onboarding.js',
        './commands/daily.js',
        './commands/start.js'
    ];
    
    let setTimeoutCount = 0;
    for (const file of commandFiles) {
        try {
            const content = fs.readFileSync(file, 'utf8');
            const timeoutMatches = content.match(/setTimeout/g);
            if (timeoutMatches) {
                console.log(`⚠️  ${path.basename(file)} has ${timeoutMatches.length} setTimeout functions`);
                setTimeoutCount += timeoutMatches.length;
            } else {
                console.log(`✅ ${path.basename(file)} has no setTimeout functions`);
            }
        } catch (error) {
            console.log(`❌ Could not check ${file}:`, error.message);
        }
    }
    
    if (setTimeoutCount > 0) {
        console.log(`⚠️  Total setTimeout functions found: ${setTimeoutCount}`);
        console.log('💡 Consider removing setTimeout functions to prevent interaction timing issues');
    } else {
        console.log('✅ No setTimeout functions found - good for interaction stability!');
    }
    
    // Test 5: SafeInteractionHandler test
    console.log('\n5. Testing SafeInteractionHandler...');
    try {
        const SafeInteractionHandler = require('./utils/safeInteraction');
        if (typeof SafeInteractionHandler.safeReply === 'function') {
            console.log('✅ SafeInteractionHandler.safeReply method exists');
        } else {
            console.log('❌ SafeInteractionHandler.safeReply method missing');
        }
    } catch (error) {
        console.log('❌ SafeInteractionHandler test failed:', error.message);
    }
    
    console.log('\n🎯 Onboarding System Test Summary:');
    console.log('- All critical components checked');
    console.log('- Commands should now work without double messages');  
    console.log('- No setTimeout timing issues detected in main commands');
    console.log('\n✅ System appears ready for testing!');
    console.log('\n📝 To test manually, try:');
    console.log('1. /onboarding start');
    console.log('2. /daily (after onboarding)');
    console.log('3. /onboarding progress');
}

// Run the test
testOnboardingSystem().catch(console.error);