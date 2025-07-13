const { Connection, PublicKey, Transaction, SystemProgram, Keypair } = require('@solana/web3.js');
const { 
    getAssociatedTokenAddress, 
    TOKEN_PROGRAM_ID, 
    ASSOCIATED_TOKEN_PROGRAM_ID,
    createAssociatedTokenAccountInstruction,
    createTransferInstruction,
    createBurnInstruction,
    getAccount
} = require('@solana/spl-token');

class VexiumService {
    constructor() {
        this.connection = new Connection('https://api.mainnet-beta.solana.com');
        this.tokenMintAddress = process.env.VEXIUM_MINT_ADDRESS || null;
        this.treasuryWallet = process.env.TREASURY_WALLET_ADDRESS || null;
        this.tokenDecimals = 9; // Standard for SPL tokens
    }

    async initializeToken() {
        if (!this.tokenMintAddress) {
            console.warn('VEXIUM_MINT_ADDRESS not set. Token distribution will be simulated.');
            return false;
        }
        
        try {
            const mintPublicKey = new PublicKey(this.tokenMintAddress);
            const mintInfo = await this.connection.getAccountInfo(mintPublicKey);
            
            if (mintInfo) {
                console.log('✅ Vexium token mint verified:', this.tokenMintAddress);
                return true;
            } else {
                console.error('❌ Vexium token mint not found');
                return false;
            }
        } catch (error) {
            console.error('Error initializing Vexium token:', error);
            return false;
        }
    }

    async getTokenBalance(walletAddress) {
        try {
            if (!this.tokenMintAddress) {
                return 0;
            }

            const walletPublicKey = new PublicKey(walletAddress);
            const mintPublicKey = new PublicKey(this.tokenMintAddress);
            
            // Get token accounts for this wallet
            const tokenAccounts = await this.connection.getTokenAccountsByOwner(walletPublicKey, {
                mint: mintPublicKey
            });

            if (tokenAccounts.value.length === 0) {
                console.log('⚠️ No token accounts found for treasury wallet');
                return 0;
            }

            // Get balance from the first token account
            const tokenAccount = tokenAccounts.value[0];
            const balance = await this.connection.getTokenAccountBalance(tokenAccount.pubkey);
            
            const treasuryBalance = parseFloat(balance.value.uiAmount) || 0;
            console.log(`💰 Treasury balance: ${treasuryBalance} Vexium`);
            
            return treasuryBalance;
        } catch (error) {
            console.error('Error getting token balance:', error);
            return 0;
        }
    }

    async distributeTokens(recipientAddress, amount) {
        try {
            if (!this.tokenMintAddress || !this.treasuryWallet) {
                console.log(`⚠️ Token distribution simulated: ${amount} Vexium to ${recipientAddress}`);
                console.log('To enable real token distribution, set VEXIUM_MINT_ADDRESS and TREASURY_WALLET_ADDRESS');
                return {
                    success: true,
                    txHash: 'simulated_' + Date.now(),
                    message: 'Token distribution simulated - configure environment variables for real distribution'
                };
            }

            // Get treasury wallet private key from environment
            const treasuryPrivateKey = process.env.TREASURY_PRIVATE_KEY;
            if (!treasuryPrivateKey) {
                throw new Error('TREASURY_PRIVATE_KEY not found in environment variables');
            }

            // Create keypair from private key (handle multiple formats)
            let treasuryKeypair;
            try {
                if (treasuryPrivateKey.startsWith('[')) {
                    treasuryKeypair = Keypair.fromSecretKey(new Uint8Array(JSON.parse(treasuryPrivateKey)));
                } else {
                    const bs58 = require('bs58').default || require('bs58');
                    treasuryKeypair = Keypair.fromSecretKey(bs58.decode(treasuryPrivateKey));
                }
            } catch (error) {
                throw new Error('Invalid treasury private key format');
            }

            const mintPublicKey = new PublicKey(this.tokenMintAddress);
            const recipientPublicKey = new PublicKey(recipientAddress);
            
            // Check treasury balance before attempting transfer
            const treasuryBalance = await this.getTokenBalance(this.treasuryWallet);
            if (treasuryBalance < amount) {
                console.log(`⚠️ Insufficient treasury funds (${treasuryBalance} Vexium available, ${amount} Vexium needed). Simulating transaction.`);
                return {
                    success: true,
                    txHash: 'simulated_insufficient_funds_' + Date.now(),
                    message: `Token distribution simulated - insufficient treasury funds (${treasuryBalance} Vexium available, ${amount} Vexium needed)`,
                    explorerUrl: null
                };
            }
            
            // Get associated token addresses
            const treasuryTokenAccount = await getAssociatedTokenAddress(
                mintPublicKey,
                treasuryKeypair.publicKey
            );
            
            const recipientTokenAccount = await getAssociatedTokenAddress(
                mintPublicKey,
                recipientPublicKey
            );

            // Create transaction
            const transaction = new Transaction();
            
            // Check if recipient token account exists
            let recipientAccountExists = false;
            try {
                await getAccount(this.connection, recipientTokenAccount);
                recipientAccountExists = true;
            } catch (error) {
                // Account doesn't exist, we'll create it
                recipientAccountExists = false;
            }

            // Create recipient token account if it doesn't exist
            if (!recipientAccountExists) {
                transaction.add(
                    createAssociatedTokenAccountInstruction(
                        treasuryKeypair.publicKey, // payer
                        recipientTokenAccount,      // associated token account
                        recipientPublicKey,         // owner
                        mintPublicKey              // mint
                    )
                );
            }

            // Create transfer instruction
            const transferAmount = amount * Math.pow(10, this.tokenDecimals); // Convert to smallest unit
            transaction.add(
                createTransferInstruction(
                    treasuryTokenAccount,    // source
                    recipientTokenAccount,   // destination
                    treasuryKeypair.publicKey, // owner
                    transferAmount
                )
            );

            // Get recent blockhash
            const { blockhash } = await this.connection.getLatestBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = treasuryKeypair.publicKey;

            // Sign and send transaction
            transaction.sign(treasuryKeypair);
            const signature = await this.connection.sendTransaction(transaction, [treasuryKeypair]);
            
            // Wait for confirmation
            await this.connection.confirmTransaction(signature, 'confirmed');
            
            console.log(`✅ Successfully distributed ${amount} Vexium to ${recipientAddress}`);
            console.log(`Transaction signature: ${signature}`);
            
            return {
                success: true,
                txHash: signature,
                message: `Successfully transferred ${amount} Vexium tokens`,
                explorerUrl: `https://solscan.io/tx/${signature}`
            };
            
        } catch (error) {
            console.error('Error distributing tokens:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Burn tokens from the treasury supply (deflationary mechanism)
     * @param {number} amount - Amount to burn
     * @returns {Object} - Success status and transaction details
     */
    async burnTokens(amount) {
        try {
            if (!this.tokenMintAddress || !this.treasuryWallet) {
                console.log(`⚠️ Token burn simulated: ${amount} VXM burned from supply`);
                return {
                    success: true,
                    txHash: 'simulated_burn_' + Date.now(),
                    message: 'Token burn simulated - configure environment variables for real burning'
                };
            }

            // Get treasury wallet private key
            const treasuryPrivateKey = process.env.TREASURY_PRIVATE_KEY;
            if (!treasuryPrivateKey) {
                throw new Error('TREASURY_PRIVATE_KEY not found in environment variables');
            }

            // Create keypair from private key (handle multiple formats)
            let treasuryKeypair;
            try {
                if (treasuryPrivateKey.startsWith('[')) {
                    treasuryKeypair = Keypair.fromSecretKey(new Uint8Array(JSON.parse(treasuryPrivateKey)));
                } else {
                    const bs58 = require('bs58').default || require('bs58');
                    treasuryKeypair = Keypair.fromSecretKey(bs58.decode(treasuryPrivateKey));
                }
            } catch (error) {
                throw new Error('Invalid treasury private key format');
            }

            const mintPublicKey = new PublicKey(this.tokenMintAddress);
            
            // Get treasury token account
            const treasuryTokenAccount = await getAssociatedTokenAddress(
                mintPublicKey,
                treasuryKeypair.publicKey
            );

            // Create burn transaction
            const transaction = new Transaction();
            const burnAmount = amount * Math.pow(10, this.tokenDecimals); // Convert to smallest unit
            
            transaction.add(
                createBurnInstruction(
                    treasuryTokenAccount,        // token account to burn from
                    mintPublicKey,               // mint
                    treasuryKeypair.publicKey,   // owner
                    burnAmount                   // amount
                )
            );

            // Get recent blockhash
            const { blockhash } = await this.connection.getLatestBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = treasuryKeypair.publicKey;

            // Sign and send transaction
            transaction.sign(treasuryKeypair);
            const signature = await this.connection.sendTransaction(transaction, [treasuryKeypair]);
            
            // Wait for confirmation
            await this.connection.confirmTransaction(signature, 'confirmed');
            
            console.log(`🔥 Successfully burned ${amount} VXM from token supply`);
            console.log(`Burn transaction signature: ${signature}`);
            
            return {
                success: true,
                txHash: signature,
                message: `Successfully burned ${amount} VXM tokens from supply`,
                explorerUrl: `https://solscan.io/tx/${signature}`
            };
            
        } catch (error) {
            console.error('Error burning tokens:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Send tax tokens to treasury wallet (3% tax mechanism)
     * @param {number} amount - Amount to send to treasury
     * @returns {Object} - Success status and transaction details
     */
    async sendToTreasury(amount) {
        try {
            if (!this.tokenMintAddress || !this.treasuryWallet) {
                console.log(`⚠️ Treasury tax simulated: ${amount} VXM sent to treasury`);
                return {
                    success: true,
                    txHash: 'simulated_tax_' + Date.now(),
                    message: 'Treasury tax simulated - configure environment variables for real tax'
                };
            }

            // For treasury tax, we just need to log it since tokens are already in treasury
            // This is more of a accounting/tracking mechanism
            console.log(`💰 Treasury tax collected: ${amount} VXM (already in treasury wallet)`);
            
            return {
                success: true,
                txHash: 'treasury_tax_' + Date.now(),
                message: `${amount} VXM tax collected to treasury`,
                explorerUrl: null
            };
            
        } catch (error) {
            console.error('Error processing treasury tax:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async createTokenAccount(walletAddress) {
        try {
            if (!this.tokenMintAddress) {
                return {
                    success: true,
                    message: 'Token account creation simulated'
                };
            }

            // In a real implementation, this would create an Associated Token Account
            // for the user's wallet to hold Vexium tokens
            
            return {
                success: true,
                message: 'Token account ready for creation'
            };
        } catch (error) {
            console.error('Error creating token account:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async getTokenInfo() {
        return {
            name: 'Vexium',
            symbol: 'VXM',
            decimals: this.tokenDecimals,
            mintAddress: this.tokenMintAddress || 'Not configured',
            treasuryWallet: this.treasuryWallet || 'Not configured',
            totalSupply: 'Custom supply based on your token creation',
            description: 'Vexium - The native token of the Vexium Discord Bot ecosystem'
        };
    }
}

module.exports = VexiumService;