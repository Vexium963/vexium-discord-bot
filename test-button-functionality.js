/**
 * Comprehensive Button Functionality Test
 * Tests all button interaction systems to verify they work correctly
 */

const fs = require('fs');

console.log('🧪 Testing Button Interaction Functionality...\n');

// Test 1: Check button interaction routing in main handler
console.log('1. Testing main button interaction handler...');
try {
    const interactionCreateContent = fs.readFileSync('./events/interactionCreate.js', 'utf8');
    
    // Check for key button handlers
    const buttonHandlers = [
        'bank_',
        'help_', 
        'work_',
        'onboarding_',
        'marketplace_',
        'realestate_',
        'portfolio_',
        'confetti_'
    ];
    
    let foundHandlers = 0;
    for (const handler of buttonHandlers) {
        if (interactionCreateContent.includes(`customId.startsWith('${handler}')`)) {
            console.log(`✅ ${handler} button handler found`);
            foundHandlers++;
        } else {
            console.log(`❌ ${handler} button handler missing`);
        }
    }
    
    console.log(`Found ${foundHandlers}/${buttonHandlers.length} button handlers`);
    
    // Check for handleButtonInteraction function
    if (interactionCreateContent.includes('async function handleButtonInteraction')) {
        console.log('✅ Main handleButtonInteraction function found');
    } else {
        console.log('❌ Main handleButtonInteraction function missing');
    }
    
} catch (error) {
    console.log('❌ Failed to check main handler:', error.message);
}

// Test 2: Check specific command button handlers
console.log('\n2. Testing command-specific button handlers...');
const commandsWithButtons = [
    './commands/bank.js',
    './commands/onboarding.js', 
    './commands/help.js',
    './commands/work.js',
    './commands/portfolio.js',
    './commands/marketplace.js'
];

for (const commandFile of commandsWithButtons) {
    try {
        if (fs.existsSync(commandFile)) {
            const content = fs.readFileSync(commandFile, 'utf8');
            const filename = commandFile.split('/').pop();
            
            if (content.includes('handleButtonInteraction') || content.includes('module.exports.handleButtonInteraction')) {
                console.log(`✅ ${filename} has button interaction handler`);
            } else {
                console.log(`⚠️  ${filename} has no button interaction handler`);
            }
        } else {
            console.log(`❌ ${commandFile} does not exist`);
        }
    } catch (error) {
        console.log(`❌ Failed to check ${commandFile}:`, error.message);
    }
}

// Test 3: Check SafeInteractionHandler usage
console.log('\n3. Testing SafeInteractionHandler usage in button handlers...');
try {
    const bankContent = fs.readFileSync('./commands/bank.js', 'utf8');
    
    const safeHandlerMatches = bankContent.match(/SafeInteractionHandler\.safeReply/g);
    if (safeHandlerMatches) {
        console.log(`✅ Bank command uses SafeInteractionHandler ${safeHandlerMatches.length} times`);
    } else {
        console.log('⚠️  Bank command not using SafeInteractionHandler');
    }
    
    // Check if SafeInteractionHandler is imported
    if (bankContent.includes('SafeInteractionHandler')) {
        console.log('✅ SafeInteractionHandler is imported in bank command');
    } else {
        console.log('❌ SafeInteractionHandler not imported in bank command');
    }
    
} catch (error) {
    console.log('❌ Failed to check SafeInteractionHandler usage:', error.message);
}

// Test 4: Check for button timeout and auto-fixer conflicts
console.log('\n4. Checking for button timeout issues...');
try {
    const interactionContent = fs.readFileSync('./events/interactionCreate.js', 'utf8');
    
    // Check for auto-fixer timeout tracking (might cause conflicts)
    const timeoutMatches = interactionContent.match(/setTimeout.*button/gi);
    if (timeoutMatches) {
        console.log(`⚠️  Found ${timeoutMatches.length} button timeout references - might cause conflicts`);
        timeoutMatches.forEach(match => console.log(`   - ${match}`));
    } else {
        console.log('✅ No button timeout conflicts found');
    }
    
    // Check for clearButtonTimeout calls
    const clearTimeoutMatches = interactionContent.match(/clearButtonTimeout/g);
    if (clearTimeoutMatches) {
        console.log(`✅ Found ${clearTimeoutMatches.length} clearButtonTimeout calls (good cleanup)`);
    }
    
} catch (error) {
    console.log('❌ Failed to check button timeouts:', error.message);
}

// Test 5: Check button interaction deduplication
console.log('\n5. Testing button interaction deduplication...');
try {
    const interactionContent = fs.readFileSync('./events/interactionCreate.js', 'utf8');
    
    if (interactionContent.includes('handlingInteractions')) {
        console.log('✅ Button interaction deduplication system found');
        
        if (interactionContent.includes('interaction.isButton()')) {
            console.log('✅ Button interaction type checking found');
        } else {
            console.log('❌ Button interaction type checking missing');
        }
    } else {
        console.log('⚠️  Button interaction deduplication system not found');
    }
    
} catch (error) {
    console.log('❌ Failed to check deduplication:', error.message);
}

// Test 6: Summary and recommendations
console.log('\n🎯 Button Functionality Test Summary:');
console.log('====================================');

const issues = [];
const successes = [];

// Read bank command to verify specific functionality
try {
    const bankContent = fs.readFileSync('./commands/bank.js', 'utf8');
    
    if (bankContent.includes('module.exports.handleButtonInteraction')) {
        successes.push('Bank command has proper button handler export');
    } else {
        issues.push('Bank command missing proper button handler export');
    }
    
    if (bankContent.includes('SafeInteractionHandler.safeReply')) {
        successes.push('Bank command uses safe interaction handling');
    } else {
        issues.push('Bank command not using safe interaction handling');
    }
    
} catch (error) {
    issues.push(`Failed to verify bank command: ${error.message}`);
}

console.log('\n✅ Successes:');
successes.forEach(success => console.log(`  - ${success}`));

if (issues.length > 0) {
    console.log('\n⚠️  Issues Found:');
    issues.forEach(issue => console.log(`  - ${issue}`));
} else {
    console.log('\n🎉 No critical issues found!');
}

console.log('\n📝 Manual Testing Steps:');
console.log('1. Try /bank command and click any button');
console.log('2. Try /onboarding start and click buttons');
console.log('3. Try /help and navigate categories');
console.log('4. Watch for single responses without duplicates');
console.log('5. Check for any timeout or acknowledgment errors');

console.log('\n🔧 If buttons still don\'t work:');
console.log('1. Check Discord developer console for errors');
console.log('2. Verify bot permissions in Discord server');
console.log('3. Check if interactions are being received at all');
console.log('4. Look for network/API issues in logs');