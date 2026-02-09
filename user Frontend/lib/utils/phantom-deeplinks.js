/**
 * Phantom Deeplink Utilities
 * Based on Phantom's deeplink documentation for web and mobile apps
 * 
 * Reference: https://docs.phantom.app/deeplinks
 */

import { Transaction, PublicKey, SystemProgram, LAMPORTS_PER_SOL, Connection } from "@solana/web3.js";
import { getAssociatedTokenAddress, createTransferInstruction, createAssociatedTokenAccountInstruction, TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { SOLANA_NETWORK, SPL_TOKEN_MINTS } from "@/lib/config/solana";

/**
 * Build an unsigned Solana transaction with multiple transfer instructions
 * 
 * @param {Object} params - Transaction parameters
 * @param {string} params.network - 'devnet' or 'mainnet'
 * @param {string} params.coin - 'SOL', 'USDC', or 'USDT'
 * @param {Array} params.recipients - Array of { address, amount } objects
 * @param {Connection} params.connection - Solana connection instance
 * @param {PublicKey} params.feePayer - REQUIRED: Real fan wallet public key (Phantom does NOT replace placeholders)
 * @returns {Promise<Transaction>} Unsigned transaction
 */
export async function buildMultiRecipientTransaction({
  network = SOLANA_NETWORK, // Use centralized network config
  coin = 'SOL',
  recipients = [],
  connection,
  feePayer, // REQUIRED: Real fan wallet public key
}) {
  if (!connection) {
    throw new Error('Solana connection is required');
  }

  if (!feePayer) {
    throw new Error('feePayer (fan wallet public key) is REQUIRED. Phantom does not replace placeholders.');
  }

  if (!recipients || recipients.length === 0) {
    throw new Error('At least one recipient is required');
  }

  // Get recent blockhash
  const { blockhash } = await connection.getLatestBlockhash('confirmed');

  // Create transaction with REAL fee payer (Phantom requires this)
  const transaction = new Transaction({
    feePayer: feePayer,
    recentBlockhash: blockhash,
  });

  const isSPLToken = coin === 'USDT' || coin === 'USDC';
  const mintAddress = isSPLToken ? SPL_TOKEN_MINTS[network]?.[coin] : null;

  if (isSPLToken && mintAddress) {
    // SPL Token transfers
    const mintPubkey = new PublicKey(mintAddress);
    const decimals = 6; // USDC and USDT use 6 decimals

    // Get sender ATA (fan's token account) - check if it exists
    const senderATA = await getAssociatedTokenAddress(mintPubkey, feePayer);
    
    // CRITICAL: Check if fan's ATA exists - Phantom does NOT auto-create ATAs
    // If ATA doesn't exist, Phantom will silently reject the transaction
    const senderAccountInfo = await connection.getAccountInfo(senderATA);
    
    if (!senderAccountInfo) {
      // Fan's ATA doesn't exist - create it in the same transaction
      transaction.add(
        createAssociatedTokenAccountInstruction(
          feePayer,      // payer (fan pays for ATA creation)
          senderATA,     // ATA address to create
          feePayer,      // owner (fan owns the ATA)
          mintPubkey     // mint (USDC/USDT)
        )
      );
    } else {
      console.log('✅ Fan ATA exists, no creation needed');
    }

    for (const recipient of recipients) {
      const recipientPubkey = new PublicKey(recipient.address);
      
      // Get recipient ATA
      const recipientATA = await getAssociatedTokenAddress(mintPubkey, recipientPubkey);
      
      // Check if recipient ATA exists - create if needed
      const recipientAccountInfo = await connection.getAccountInfo(recipientATA);
      
      if (!recipientAccountInfo) {
        // Recipient ATA doesn't exist - create it (fan pays for creation)
        const addressPreview = recipient.address ? recipient.address.substring(0, 8) + '...' : 'null';
        transaction.add(
          createAssociatedTokenAccountInstruction(
            feePayer,      // payer (fan pays for recipient ATA creation)
            recipientATA,   // ATA address to create
            recipientPubkey, // owner (recipient owns the ATA)
            mintPubkey      // mint (USDC/USDT)
          )
        );
      }

      // Convert amount to token units (with decimals)
      const amountInTokenUnits = BigInt(Math.floor(recipient.amount * Math.pow(10, decimals)));

      // Add transfer instruction (owner must be feePayer)
      transaction.add(
        createTransferInstruction(
          senderATA,
          recipientATA,
          feePayer, // Owner/payer must be the real fee payer
          amountInTokenUnits,
          [],
          TOKEN_PROGRAM_ID
        )
      );
    }
  } else {
    // Native SOL transfers
    for (const recipient of recipients) {
      const recipientPubkey = new PublicKey(recipient.address);
      const lamports = Math.floor(recipient.amount * LAMPORTS_PER_SOL);

      // Validate lamports
      if (lamports <= 0 || !Number.isFinite(lamports)) {
        throw new Error(`Invalid amount for recipient ${recipient.address}: ${recipient.amount}`);
      }

      transaction.add(
        SystemProgram.transfer({
          fromPubkey: feePayer, // Must be the real fan wallet public key
          toPubkey: recipientPubkey,
          lamports: lamports,
        })
      );
    }
  }

  // Validate transaction before returning
  if (transaction.instructions.length === 0) {
    throw new Error('Transaction has no instructions');
  }

  // Debug logging for transaction structure


  return transaction;
}

/**
 * Serialize transaction to base64 string
 * 
 * @param {Transaction} transaction - Solana transaction
 * @returns {string} Base64 encoded transaction
 */
export function serializeTransaction(transaction) {
  try {
    // Validate transaction has instructions
    if (!transaction.instructions || transaction.instructions.length === 0) {
      throw new Error('Transaction has no instructions');
    }

    // Validate transaction has recent blockhash
    if (!transaction.recentBlockhash) {
      throw new Error('Transaction missing recent blockhash');
    }

    // Serialize transaction without requiring signatures
    // Phantom will add the signature when user approves
    // Use the standard serialization format that Phantom mobile expects
    const serialized = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });
    
    
    
    if (!serialized || serialized.length === 0) {
      throw new Error('Transaction serialization returned empty buffer');
    }
    
    const base64 = serialized.toString('base64');
    
    // Validate base64 output
    if (!base64 || base64.length === 0) {
      throw new Error('Base64 encoding failed');
    }
    
    return base64;
  } catch (error) {
    throw new Error(`Failed to serialize transaction: ${error.message}`);
  }
}

/**
 * Generate Phantom deeplink URL for sending a transaction
 * 
 * @param {Object} params - Deeplink parameters
 * @param {string} params.transaction - Base64 encoded transaction
 * @param {string} params.redirectLink - URL to redirect after transaction (optional)
 * @returns {string} Phantom deeplink URL
 * 
 * Uses the signAndSendTransaction endpoint format for better compatibility
 */
export function generatePhantomDeeplink({ transaction, redirectLink }) {
  if (!transaction || typeof transaction !== 'string') {
    throw new Error('Transaction must be a base64 encoded string');
  }

  // Validate base64 format
  try {
    // Try to decode to verify it's valid base64
    Buffer.from(transaction, 'base64');
  } catch (error) {
    throw new Error('Invalid base64 transaction string');
  }

  // Use the standard Phantom send endpoint format for better mobile compatibility
  // Format: https://phantom.app/ul/v1/send?transaction=<base64>
  // This format is better supported by Phantom mobile for multi-instruction transactions
  const baseUrl = 'https://phantom.app/ul/v1/send';
  const params = new URLSearchParams({
    transaction: transaction,
  });

  // Add redirect_link if provided (for callback after transaction)
  if (redirectLink) {
    params.append('redirect_link', redirectLink);
  }

  const phantomUrl = `${baseUrl}?${params.toString()}`;
  
  
  
  return phantomUrl;
}

/**
 * Generate Solana Pay URL format for Phantom mobile QR scanner
 * 
 * @param {string} transaction - Base64 encoded transaction
 * @returns {string} Solana Pay URL
 * 
 * Format: solana:<base64_transaction>
 * Phantom mobile expects this format to parse transactions from QR codes
 * Note: Base64 strings are URL-safe, so no encoding needed
 */
export function generateSolanaPayUrl(transaction) {
  // Use the standard Solana Pay format: solana:<base64>
  // This is what Phantom mobile QR scanner expects
  const solanaPayUrl = `solana:${transaction}`;
  
  
  
  return solanaPayUrl;
}

/**
 * Generate QR code and deeplink URLs for Phantom payment
 * 
 * @param {Object} params - Payment parameters
 * @param {string} params.network - 'devnet' or 'mainnet'
 * @param {string} params.coin - 'SOL', 'USDC', or 'USDT'
 * @param {string} params.walletAddress - Recipient wallet address (for single recipient)
 * @param {number} params.amount - Total amount to send (for single recipient)
 * @param {Array} params.recipients - Array of { address, amount } objects (for multi-recipient)
 * @param {Connection} params.connection - Solana connection instance (required for multi-recipient)
 * @param {PublicKey} params.feePayer - REQUIRED: Real fan wallet public key
 * @param {string} params.redirectLink - URL to redirect after payment
 * @param {Object} params.tokenConfig - Required token config from backend
 * @returns {Promise<Object>} Object with qrCodeUri and phantomUri
 */
export async function generatePhantomPaymentUrls({
  network = SOLANA_NETWORK, // Use centralized network config
  coin = 'SOL',
  walletAddress, // Recipient wallet address (for single recipient)
  amount, // Total amount to send (for single recipient)
  recipients = [], // Array of { address, amount } objects (for multi-recipient)
  connection,
  feePayer, // REQUIRED: Real fan wallet public key
  redirectLink = null, // Optional redirect URL after payment
  tokenConfig: providedTokenConfig = null, // Required token config from backend
}) {
  try {
    // Token config must be provided from backend
    if (!providedTokenConfig) {
      throw new Error(`Token configuration is required. Please provide tokenConfig parameter for ${coin}`);
    }
    
    const tokenConfig = providedTokenConfig;

    // If recipients array is provided, build multi-recipient transaction
    // This includes ALL recipients (creator, admin, agent) in ONE transaction
    if (recipients && recipients.length > 0) {
      if (!connection) {
        throw new Error('Solana connection is required for multi-recipient transactions');
      }

      // Validate all recipients have valid addresses
      const invalidRecipients = recipients.filter(r => !r.address || typeof r.address !== 'string' || r.address.trim() === '');
      if (invalidRecipients.length > 0) {
        throw new Error(`Invalid recipient addresses found. All recipients must have valid wallet addresses. Invalid recipients: ${invalidRecipients.length}`);
      }


      // Build transaction with all recipients (feePayer is REQUIRED)
      if (!feePayer) {
        throw new Error('feePayer (fan wallet public key) is REQUIRED for multi-recipient transactions. Phantom does not replace placeholders.');
      }
      
      // TEST MODE: Use Solana Pay URI format for single recipient (creator only)
      // Since there's only one recipient, we can use the standard Solana Pay URI format
      // Format: solana:<address>?amount=<amount>&spl-token=<mint>&network=<network>&symbol=<symbol>
      const creatorOnlyRecipient = recipients[0]; // Just the creator (first recipient)
      
      // Validate recipient address exists
      if (!creatorOnlyRecipient || !creatorOnlyRecipient.address) {
        throw new Error('Creator recipient address is missing. Cannot generate QR code.');
      }
      
      // Validate recipient address format
      try {
        new PublicKey(creatorOnlyRecipient.address);
      } catch (error) {
        throw new Error(`Invalid recipient address: ${creatorOnlyRecipient.address}`);
      }
      
      // Map network to Solana Pay format
      const networkParam = network === 'mainnet' ? 'mainnet-beta' : 'devnet';
      
      // Determine mint address based on token config and network
      const isSPLToken = tokenConfig && !tokenConfig.isNative;
      const mintAddress = isSPLToken ? (tokenConfig.mintAddress[network] || tokenConfig.mintAddress.mainnet) : null;
      
      if (isSPLToken && !mintAddress) {
        throw new Error(`Mint address not found for ${coin} on ${network}`);
      }
      
      // Validate mint address if SPL token
      if (isSPLToken && mintAddress) {
        try {
          new PublicKey(mintAddress);
        } catch (error) {
          throw new Error(`Invalid mint address: ${mintAddress}`);
        }
      }

      // Format amount as clean decimal string (remove trailing zeros, limit precision)
      // Phantom mobile is picky about amount format - use clean decimal without scientific notation
      const formatAmount = (amt) => {
        if (typeof amt === 'number') {
          const decimals = tokenConfig.decimals || 9;
          const maxDecimals = Math.min(decimals, 9);
          // Use toFixed to avoid scientific notation, then parseFloat to remove trailing zeros
          const fixed = amt.toFixed(maxDecimals);
          return parseFloat(fixed).toString();
        }
        // If string, ensure it's a valid decimal number
        const num = parseFloat(amt);
        if (isNaN(num)) {
          throw new Error(`Invalid amount: ${amt}`);
        }
        return num.toString();
      };
      
      const formattedAmount = formatAmount(creatorOnlyRecipient.amount);
      
      // Validate amount is not zero or negative
      if (parseFloat(formattedAmount) <= 0) {
        throw new Error(`Invalid amount: ${formattedAmount}. Amount must be greater than 0.`);
      }
      
      // Generate Solana Pay URI - SIMPLIFIED FORMAT for Phantom mobile compatibility
      // Phantom mobile requires the simplest format: solana:<address>?amount=<amount>&spl-token=<mint>
      // IMPORTANT: For QR codes, don't URL-encode parameters - QR scanner handles it
      // Only encode if there are special characters that need encoding
      let qrCodeUri;
      
      if (isSPLToken && mintAddress) {
        // SPL Token payment - minimal format: solana:<address>?amount=<amount>&spl-token=<mint>
        // Use raw values - QR code scanner will handle encoding
        qrCodeUri = `solana:${creatorOnlyRecipient.address}?amount=${formattedAmount}&spl-token=${mintAddress}`;
      } else {
        // Native SOL payment - minimal format: solana:<address>?amount=<amount>
        qrCodeUri = `solana:${creatorOnlyRecipient.address}?amount=${formattedAmount}`;
      }

      // Phantom URI is the same as QR code URI for Solana Pay format
      const phantomUri = qrCodeUri;
      
      const totalAmount = recipients.reduce((sum, r) => sum + r.amount, 0);
      
     
      const creatorAddressPreview = creatorOnlyRecipient.address ? creatorOnlyRecipient.address.substring(0, 8) + '...' : 'null';
      
      recipients.forEach((recipient, index) => {
        const recipientName = index === 0 ? 'Creator' : index === 1 ? 'Admin' : 'Agent';
      });
      

   
      return {
        qrCodeUri,
        phantomUri,
        transaction: null, // Not needed for Solana Pay URI format
        // Add tracking info for on-chain monitoring
        trackingInfo: {
          recipientAddress: creatorOnlyRecipient.address,
          expectedAmount: creatorOnlyRecipient.amount,
          coin: coin,
          isSPLToken: isSPLToken,
          mintAddress: mintAddress,
        },
      };
    }

    // Single recipient - use Solana Pay URL format
    // Map network to Solana Pay format
    const networkParam = network === 'mainnet' ? 'mainnet-beta' : 'devnet';
    
    // Determine mint address based on token config and network
    const isSPLToken = !tokenConfig.isNative; // SPL token if not native SOL
    const mintAddress = tokenConfig.mintAddress[network] || tokenConfig.mintAddress.mainnet;
    
    if (!mintAddress) {
      throw new Error(`Mint address not found for ${coin} on ${network}`);
    }

    // Format amount as clean decimal string (remove trailing zeros, limit precision)
    const formatAmount = (amt) => {
      if (typeof amt === 'number') {
        const decimals = tokenConfig.decimals || 9;
        const maxDecimals = Math.min(decimals, 9);
        return parseFloat(amt.toFixed(maxDecimals)).toString();
      }
      return amt.toString();
    };
    
    const formattedAmount = formatAmount(amount);
    
    let qrCodeUri;
    if (isSPLToken) {
      // SPL Token payment - include spl-token parameter and symbol
      // Format: solana:${walletAddress}?amount=${amount}&spl-token=${mintAddress}&network=${network}&symbol=${symbol}
      qrCodeUri = `solana:${walletAddress}?amount=${encodeURIComponent(formattedAmount)}&spl-token=${encodeURIComponent(mintAddress)}&network=${encodeURIComponent(networkParam)}&symbol=${encodeURIComponent(coin)}`;
    } else {
      // Native SOL payment - include symbol but NOT spl-token parameter
      // Format: solana:${walletAddress}?amount=${amount}&network=${network}&symbol=${symbol}
      qrCodeUri = `solana:${walletAddress}?amount=${encodeURIComponent(formattedAmount)}&network=${encodeURIComponent(networkParam)}&symbol=${encodeURIComponent(coin)}`;
    }

   
    const phantomUri = qrCodeUri;

    return {
      qrCodeUri,
      phantomUri: phantomUri || qrCodeUri,
      transaction: null, // Not needed for Solana Pay format
    };
  } catch (error) {
    throw error;
  }
}

/**
 * Check for on-chain transaction to a recipient address
 * Useful for tracking Solana Pay URI payments where wallet doesn't redirect
 * 
 * @param {Object} params - Transaction check parameters
 * @param {Connection} params.connection - Solana connection instance
 * @param {string} params.recipientAddress - Recipient wallet address to check
 * @param {number} params.expectedAmount - Expected amount (in SOL or token units)
 * @param {string} params.coin - Coin type ('SOL', 'USDC', 'USDT')
 * @param {boolean} params.isSPLToken - Whether it's an SPL token
 * @param {string} params.mintAddress - SPL token mint address (if SPL token)
 * @param {string} params.feePayerAddress - Fee payer address (sender) to filter transactions
 * @param {number} params.maxAgeSeconds - Maximum age of transaction to check (default: 600 = 10 minutes)
 * @returns {Promise<Object|null>} Transaction info if found, null otherwise
 */
export async function checkOnChainTransaction({
  connection,
  recipientAddress,
  expectedAmount,
  coin,
  isSPLToken = false,
  mintAddress = null,
  feePayerAddress = null,
  maxAgeSeconds = 600, // 10 minutes
}) {
  try {
    if (!connection) {
      throw new Error('Solana connection is required');
    }

   
    const recipientPubkey = new PublicKey(recipientAddress);
    const now = Math.floor(Date.now() / 1000);
    const minTimestamp = now - maxAgeSeconds;

    // Get recent signatures for the recipient address - increase limit for better detection
    // This gets transactions WHERE the recipient is involved (could be sender or receiver)
    const recipientSignatures = await connection.getSignaturesForAddress(recipientPubkey, {
      limit: 50, // Check last 50 transactions (increased from 20)
    });


    // Also check from sender's perspective if fee payer is provided
    let senderSignatures = [];
    if (feePayerAddress) {
      try {
        const senderPubkey = new PublicKey(feePayerAddress);
        senderSignatures = await connection.getSignaturesForAddress(senderPubkey, {
          limit: 50,
        });
      } catch (error) {
        console.log(`⚠️ Could not get sender signatures: ${error.message}`);
      }
    }

    // Combine and deduplicate signatures
    const allSignatures = [...recipientSignatures];
    senderSignatures.forEach(sig => {
      if (!allSignatures.find(s => s.signature === sig.signature)) {
        allSignatures.push(sig);
      }
    });

    const signatures = allSignatures;

    // Filter signatures by age
    const recentSignatures = signatures.filter(sig => {
      const sigTimestamp = sig.blockTime || 0;
      return sigTimestamp >= minTimestamp;
    });


    if (recentSignatures.length === 0) {
      return null;
    }

    // Check each recent transaction
    for (let i = 0; i < recentSignatures.length; i++) {
      const sigInfo = recentSignatures[i];
      try {
        
        const tx = await connection.getTransaction(sigInfo.signature, {
          maxSupportedTransactionVersion: 0,
          commitment: 'confirmed',
        });

        if (!tx || !tx.meta) {
          continue;
        }

        // Check if transaction was successful
        if (tx.meta.err) {
          continue;
        }

        // Get fee payer (for logging only - don't filter by it for Solana Pay URI)
        const feePayer = tx.transaction.message.accountKeys[0]?.toBase58();
        
        // NOTE: For Solana Pay URI transactions, fee payer might be different
        // We check if recipient received the expected amount instead of filtering by fee payer
        if (feePayerAddress && feePayer === feePayerAddress) {
          console.log(`  ✅ Fee payer matches (bonus check)`);
        } else if (feePayerAddress) {
          console.log(`  ℹ️ Fee payer differs (${feePayer?.substring(0, 8)}... vs ${feePayerAddress.substring(0, 8)}...), but checking amount anyway`);
        }

        if (isSPLToken && mintAddress) {
          // Check for SPL token transfer
          const decimals = 6; // USDC/USDT use 6 decimals
          const expectedAmountInTokenUnits = BigInt(Math.floor(expectedAmount * Math.pow(10, decimals)));

          // Check token balance changes
          const preBalances = tx.meta.preTokenBalances || [];
          const postBalances = tx.meta.postTokenBalances || [];

         

          for (const postBalance of postBalances) {
            
            if (
              postBalance.mint === mintAddress &&
              postBalance.owner === recipientAddress
            ) {
              
              // Find corresponding pre-balance
              const preBalance = preBalances.find(
                (pb) =>
                  pb.accountIndex === postBalance.accountIndex &&
                  pb.mint === mintAddress
              );

              const preAmount = BigInt(preBalance?.uiTokenAmount.amount || 0);
              const postAmount = BigInt(postBalance.uiTokenAmount.amount);
              const balanceChange = postAmount - preAmount;

              // IMPORTANT: We're looking for POSITIVE balance changes (recipient RECEIVING tokens)
              // Negative balance change means recipient SENT tokens (not what we want)
              if (balanceChange <= 0) {
                continue;
              }

              // Check if balance change matches expected amount (with tolerance)
              const tolerance = BigInt(Math.floor(expectedAmount * 0.05 * Math.pow(10, decimals))); // 5% tolerance
              const minExpected = expectedAmountInTokenUnits - tolerance;
              

              if (balanceChange >= minExpected) {
                return {
                  signature: sigInfo.signature,
                  amount: expectedAmount,
                  coin: coin,
                  timestamp: sigInfo.blockTime,
                  confirmed: tx.meta.confirmed,
                };
              } else {
                console.log(`  ⚠️ Amount mismatch - expected at least ${minExpected.toString()}, got ${balanceChange.toString()}`);
              }
            } else {
              console.log(`  ⏭️ Not matching - mint or owner mismatch`);
            }
          }
          
          // If no matching token account found, log it
          const hasMatchingMint = postBalances.some(pb => pb.mint === mintAddress);
          const hasMatchingOwner = postBalances.some(pb => pb.owner === recipientAddress);
          if (!hasMatchingMint || !hasMatchingOwner) {
            console.log(`  ⚠️ No matching token account found - hasMint: ${hasMatchingMint}, hasOwner: ${hasMatchingOwner}`);
          }
        } else {
          // Check for native SOL transfer
          const expectedAmountLamports = Math.floor(expectedAmount * LAMPORTS_PER_SOL);
          
          // Find recipient account index
          const recipientIndex = tx.transaction.message.accountKeys.findIndex(
            (key) => key.toBase58() === recipientAddress
          );

          if (recipientIndex >= 0) {
            const preBalance = tx.meta.preBalances[recipientIndex] || 0;
            const postBalance = tx.meta.postBalances[recipientIndex] || 0;
            const balanceChange = postBalance - preBalance;

            // IMPORTANT: We're looking for POSITIVE balance changes (recipient RECEIVING SOL)
            // Negative balance change means recipient SENT SOL (not what we want)
            if (balanceChange <= 0) {
              continue;
            }

            // Check if balance change matches expected amount (with tolerance)
            const tolerance = Math.floor(expectedAmount * 0.05 * LAMPORTS_PER_SOL); // 5% tolerance
            const minExpected = expectedAmountLamports - tolerance;
            
            if (balanceChange >= minExpected) {
              return {
                signature: sigInfo.signature,
                amount: expectedAmount,
                coin: coin,
                timestamp: sigInfo.blockTime,
                confirmed: tx.meta.confirmed,
              };
            } else {
              console.log(`  ⚠️ Amount mismatch - expected at least ${minExpected}, got ${balanceChange}`);
            }
          } else {
            console.log(`  ⚠️ Recipient not found in transaction accounts`);
          }
        }
      } catch (txError) {
        // Skip transactions that can't be fetched
        console.log(`  ❌ Error fetching transaction: ${txError.message}`);
        continue;
      }
    }

    return null;
  } catch (error) {
    return null;
  }
}

