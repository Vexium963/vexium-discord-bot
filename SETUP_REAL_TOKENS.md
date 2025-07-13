# Real Token Distribution Setup

To enable real Vexium token distribution from your 1 billion token supply, you need to configure the following environment variables:

## Required Environment Variables

### 1. VEXIUM_MINT_ADDRESS
- The public address of your Vexium token mint on Solana
- Example: `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`

### 2. TREASURY_WALLET_ADDRESS  
- The public address of your wallet that holds the 1 billion token supply
- Example: `5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1`

### 3. TREASURY_PRIVATE_KEY
- The private key of your treasury wallet (keep this secure!)
- Format: JSON array of bytes, e.g., `[123,45,67,89,...]`
- This allows the bot to sign transactions and distribute tokens

## How to Set These Variables

1. **Create your Vexium token on Solana** (if you haven't already)
2. **Get your treasury wallet's private key**:
   - In Phantom: Settings → Show Private Key
   - Convert to byte array format
3. **Add to Replit Secrets**:
   - Go to Replit → Secrets tab
   - Add each variable with its value

## Current Status

- ✅ Token distribution system implemented
- ✅ Real Solana transactions ready
- ✅ Associated token account creation
- ✅ Transaction confirmation and logging
- ⚠️ Waiting for environment configuration

## What Happens When Configured

Once you set these environment variables:

1. **Daily Command** (`,daily`) will transfer real VXM tokens from your treasury to users' wallets
2. **Work Command** (`,work`) will distribute actual tokens with real $ value
3. **Transaction Links** will appear in Discord showing Solscan explorer links
4. **Real Value** - Users receive tokens with actual market value from your supply

## Security Notes

- Keep your `TREASURY_PRIVATE_KEY` secure and never share it
- The bot will only distribute tokens when users have linked valid Phantom wallets
- All transactions are recorded on Solana blockchain
- You maintain full control over your token supply

## Testing

You can test the current system without configuration - it will simulate token distribution until you add the real environment variables.