#!/usr/bin/env node

const { Octokit } = require('@octokit/rest');
const { execSync } = require('child_process');

console.log('\n🚀 AUTOMATED GITHUB DEPLOYMENT\n');
console.log('═══════════════════════════════════════════════════\n');

let connectionSettings;

async function getAccessToken() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('Authentication not available');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=github',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('GitHub not connected');
  }
  return accessToken;
}

async function deployToGitHub() {
  try {
    console.log('🔑 Authenticating with GitHub...');
    const accessToken = await getAccessToken();
    const octokit = new Octokit({ auth: accessToken });
    
    const { data: user } = await octokit.rest.users.getAuthenticated();
    console.log(`✅ Authenticated as: ${user.login}\n`);
    
    const repo = 'vexium-discord-bot';
    const repoUrl = `https://${accessToken}@github.com/${user.login}/${repo}.git`;
    
    console.log('📦 Preparing to push to: vexium-discord-bot');
    console.log('📂 Checking git repository...\n');
    
    try {
      // Check if remote exists
      try {
        execSync('git remote get-url origin', { stdio: 'pipe' });
        console.log('🔄 Remote already configured, updating...');
        execSync(`git remote set-url origin ${repoUrl}`, { stdio: 'inherit' });
      } catch {
        console.log('➕ Adding GitHub remote...');
        execSync(`git remote add origin ${repoUrl}`, { stdio: 'inherit' });
      }
      
      console.log('\n📝 Staging all files...');
      execSync('git add .', { stdio: 'inherit' });
      
      console.log('\n💾 Creating commit...');
      try {
        execSync('git commit -m "🎮 Complete Vexium Discord Bot - Full production code"', { stdio: 'inherit' });
      } catch (e) {
        console.log('ℹ️  No new changes to commit');
      }
      
      console.log('\n🌿 Setting branch to main...');
      execSync('git branch -M main', { stdio: 'inherit' });
      
      console.log('\n🚀 Pushing to GitHub...');
      execSync('git push -u origin main --force', { stdio: 'inherit' });
      
      console.log('\n═══════════════════════════════════════════════════');
      console.log('✅ SUCCESS! Code deployed to GitHub!\n');
      console.log(`🔗 Repository: https://github.com/${user.login}/${repo}`);
      console.log('📊 All your code is now live on GitHub!');
      console.log('═══════════════════════════════════════════════════\n');
      
    } catch (error) {
      throw new Error(`Git operation failed: ${error.message}`);
    }
    
  } catch (error) {
    console.error('\n❌ DEPLOYMENT FAILED');
    console.error('Error:', error.message);
    console.error('\nPlease contact support if this persists.');
    process.exit(1);
  }
}

deployToGitHub();
