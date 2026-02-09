/**
 * Phantom Callback Page - PROPERLY FIXED
 * 
 * This handles Phantom's encrypted response format correctly
 */

'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, XCircle, Loader2, Copy, Check, X } from 'lucide-react';
import { storeSessionData, getSessionData } from '@/lib/utils/phantomEncryption';
import { getDashboardPath } from '@/lib/utils/auth';
import { cookieUtils } from '@/lib/cookies';
import { Connection, Transaction } from '@solana/web3.js';
import { getSolanaRpcUrl } from '@/lib/config/solana';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { logWalletStep } from '@/lib/utils/walletDebugLogger';
import { api } from '@/lib/api/services';

// Redirect back to Chrome/Safari
function redirectToChromeSafari(targetPath = null) {
  if (typeof window === 'undefined') return;
  
  // Check if we have the original browser URL saved (try localStorage if sessionStorage is empty)
  let originalBrowserUrl = null;
  try {
    originalBrowserUrl = sessionStorage.getItem('phantom_original_browser_url');
    // If sessionStorage is empty, try localStorage backup
    if (!originalBrowserUrl) {
      try {
        originalBrowserUrl = localStorage.getItem('phantom_original_browser_url');
        if (originalBrowserUrl) {
          console.log('📍 Found original browser URL in localStorage backup:', originalBrowserUrl);
        }
      } catch (e) {}
    } else {
      console.log('📍 Found original browser URL in sessionStorage:', originalBrowserUrl);
    }
  } catch (error) {
    console.warn('Could not retrieve original browser URL:', error);
  }
  
  let redirectPath = targetPath;
  
  if (!redirectPath) {
    const token = cookieUtils.getAccessToken();
    const sessionId = cookieUtils.getSessionId();
    
    if (token && sessionId) {
      redirectPath = getDashboardPath();
    } else {
      redirectPath = '/';
    }
  }
  
  const baseUrl = window.location.origin;
  const targetUrl = `${baseUrl}${redirectPath}`;
  
  
  // Detect if we're in Phantom's in-app browser
  const isPhantomBrowser = /Phantom/i.test(navigator.userAgent) || 
                           window.location.href.includes('phantom') ||
                           document.referrer.includes('phantom');
  
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isAndroid = /Android/i.test(navigator.userAgent);
  
  try {
    if (isPhantomBrowser) {
      
      if (isAndroid) {
        // Android: Try to use intent:// URL to force Chrome
        // This should open in Chrome instead of Phantom's browser
        try {
          const url = new URL(targetUrl);
          const intentUrl = `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(targetUrl)};end`;
          
          // Use replace to avoid new tab
          window.location.replace(intentUrl);
          
          // Fallback after delay
          setTimeout(() => {
            if (document.visibilityState === 'visible') {
              window.location.replace(targetUrl);
            }
          }, 500);
        } catch (intentError) {
          console.warn('Intent URL failed, using direct replace:', intentError);
          window.location.replace(targetUrl);
        }
      } else if (isIOS) {
        // iOS: Use window.open with _self to replace current tab
        // This should force Safari to open instead of staying in Phantom
        window.open(targetUrl, '_self');
        
        // Fallback: Use replace after short delay
        setTimeout(() => {
          window.location.replace(targetUrl);
        }, 200);
      } else {
        // Desktop/Other: Use replace
        window.location.replace(targetUrl);
      }
    } else {
      // Not in Phantom browser - use replace to avoid new tab
      window.location.replace(targetUrl);
    }
  } catch (error) {
    console.error('❌ Redirect error, using fallback:', error);
    // Final fallback: Use replace
    window.location.replace(targetUrl);
  }
}

export default function PhantomCallbackPage() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState('processing');
  const [message, setMessage] = useState('Processing...');
  const [publicKey, setPublicKey] = useState(null);
  const [signature, setSignature] = useState(null);
  const [errorDetails, setErrorDetails] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    handleCallback();
  }, []);

  const handleCallback = async () => {
    try {
      const action = searchParams.get('action');

      logWalletStep('STEP_11_CALLBACK_PAGE_LOADED', {
        action: 'callback_page_loaded',
        url: window.location.href,
        actionParam: action,
        hasSearchParams: searchParams.toString().length > 0,
      });

      if (action === 'connect') {
        await handleConnectCallback();
      } else if (action === 'signTransaction') {
        await handleSignTransactionCallback();
      } else if (action === 'signAndSendTransaction') {
        await handleTransactionCallback();
      } else {
        throw new Error('Unknown action: ' + action);
      }
    } catch (error) {
      console.error('');
      console.error('═══════════════════════════════════════════════════════════');
      console.error('❌❌❌ [PHANTOM CALLBACK] ERROR CAUGHT ❌❌❌');
      console.error('═══════════════════════════════════════════════════════════');
      console.error('');
      console.error('Error Name:', error.name);
      console.error('Error Message:', error.message);
      console.error('Error Stack:', error.stack);
      console.error('Full Error Object:', error);
      console.error('');
      console.error('URL:', window.location.href);
      console.error('Search Params:', Object.fromEntries(searchParams.entries()));
      console.error('');
      console.error('Session Data:', getSessionData());
      console.error('');
      console.error('═══════════════════════════════════════════════════════════');
      
      // Store full error details
      const fullErrorDetails = {
        name: error.name,
        message: error.message,
        stack: error.stack,
        toString: error.toString(),
        url: typeof window !== 'undefined' ? window.location.href : 'N/A',
        searchParams: Object.fromEntries(searchParams.entries()),
        sessionData: getSessionData(),
        timestamp: new Date().toISOString(),
      };
      
      setErrorDetails(fullErrorDetails);
      setStatus('error');
      setMessage(error.message || 'An unexpected error occurred');
      
      setTimeout(() => {
        redirectToChromeSafari();
      }, 10000); // Increased timeout to allow user to read error
    }
  };

  const handleConnectCallback = async () => {
    try {
      logWalletStep('STEP_12_CONNECT_CALLBACK_START', {
        action: 'connect_callback_started',
      });
      
      // Check for errors
      const errorCode = searchParams.get('errorCode') || searchParams.get('error_code') || searchParams.get('error');
      const errorMessage = searchParams.get('errorMessage') || searchParams.get('error_message');
      if (errorCode) {
        throw new Error(errorMessage || `Error: ${errorCode}`);
      }

      // Check if cancelled
      const cancelled = searchParams.get('cancelled') === 'true';
      if (cancelled) {
        throw new Error('Connection cancelled by user');
      }

      // Get session data with dApp keypair
      const sessionData = getSessionData();


      logWalletStep('STEP_13_SESSION_DATA_RETRIEVED', {
        action: 'session_data_retrieved',
        hasSessionData: !!sessionData,
        hasDappKeyPair: !!sessionData?.dappKeyPair,
        hasPendingConnection: sessionData?.pendingConnection,
        sessionDataKeys: sessionData ? Object.keys(sessionData) : [],
      });

      // Get Phantom's response parameters
      const phantomPublicKeyBs58 = searchParams.get('phantom_encryption_public_key');
      const nonceBs58 = searchParams.get('nonce');
      const dataBs58 = searchParams.get('data') || searchParams.get('payload');

      let publicKeyParam = null;
      let sessionToken = null;
      let sharedSecretParam = null;

      // Try decryption if we have encrypted data
      if (phantomPublicKeyBs58 && nonceBs58 && dataBs58 && sessionData?.dappKeyPair?.secretKey) {
        try {
          
          logWalletStep('STEP_14_DECRYPTION_ATTEMPT', {
            action: 'decryption_attempt',
            hasEncryptedData: true,
            hasPhantomPublicKey: !!phantomPublicKeyBs58,
            hasNonce: !!nonceBs58,
            hasData: !!dataBs58,
            hasDappSecretKey: !!sessionData?.dappKeyPair?.secretKey,
          });
          
          // Convert from base58
          const phantomPublicKey = bs58.decode(phantomPublicKeyBs58);
          const nonce = bs58.decode(nonceBs58);
          const data = bs58.decode(dataBs58);
          const dappSecretKey = bs58.decode(sessionData.dappKeyPair.secretKey);

          // Compute shared secret
          const sharedSecret = nacl.box.before(phantomPublicKey, dappSecretKey);

          // Decrypt data
          const decryptedData = nacl.box.open.after(data, nonce, sharedSecret);
          
          if (!decryptedData) {
            throw new Error('Decryption returned null');
          }

          // Parse decrypted JSON
          const decryptedText = new TextDecoder().decode(decryptedData);
          const response = JSON.parse(decryptedText);

          // Extract public key and session
          publicKeyParam = response.public_key || response.publicKey;
          sessionToken = response.session || response.signature;
          sharedSecretParam = bs58.encode(sharedSecret);

          if (publicKeyParam) {
            
            logWalletStep('STEP_15_DECRYPTION_SUCCESS', {
              action: 'decryption_successful',
              hasPublicKey: !!publicKeyParam,
              publicKeyPreview: publicKeyParam.substring(0, 20) + '...',
            });
          } else {
            console.warn('⚠️ [PHANTOM CALLBACK] No public_key in decrypted response');
            
            logWalletStep('STEP_15_DECRYPTION_FAILED', {
              action: 'decryption_failed_no_public_key',
            });
          }

        } catch (decryptError) {
          console.error('❌ [PHANTOM CALLBACK] Decryption error:', decryptError);
          console.error('❌ Error details:', {
            message: decryptError.message,
            name: decryptError.name,
          });
          
          logWalletStep('STEP_15_DECRYPTION_FAILED', {
            action: 'decryption_failed',
            error: decryptError.message,
          });
        }
      } else {
        console.log('ℹ️ [PHANTOM CALLBACK] No encrypted params found, checking unencrypted...');
        console.log('');
      }

      // Fallback: Try unencrypted params
      if (!publicKeyParam) {
        const unencryptedParams = {
          public_key: searchParams.get('public_key'),
          dapp_encryption_public_key: searchParams.get('dapp_encryption_public_key'),
          pubkey: searchParams.get('pubkey'),
          wallet: searchParams.get('wallet'),
          address: searchParams.get('address'),
        };
        
        
        publicKeyParam = 
          unencryptedParams.public_key ||
          unencryptedParams.dapp_encryption_public_key ||
          unencryptedParams.pubkey ||
          unencryptedParams.wallet ||
          unencryptedParams.address;
        
        sessionToken = 
          searchParams.get('session') ||
          searchParams.get('shared_secret') ||
          searchParams.get('sharedSecret');
      }

      // Check hash fragment
      if (!publicKeyParam && window.location.hash) {
        const hash = window.location.hash.substring(1);
        const hashParams = new URLSearchParams(hash);
        
        
        publicKeyParam = 
          hashParams.get('phantom_encryption_public_key') ||
          hashParams.get('public_key') ||
          hashParams.get('pubkey') ||
          hashParams.get('wallet') ||
          hashParams.get('address');
        
        if (!sessionToken) {
          sessionToken = 
            hashParams.get('session') ||
            hashParams.get('shared_secret');
        }
      }

      if (!publicKeyParam) {
        throw new Error('No public key received from Phantom. Please try connecting again.');
      }

      logWalletStep('STEP_16_PUBLIC_KEY_EXTRACTED', {
        action: 'public_key_extracted',
        publicKeyPreview: publicKeyParam.substring(0, 20) + '...',
        hasSessionToken: !!sessionToken,
      });

      await storeConnection(publicKeyParam, sessionToken, sharedSecretParam);

    } catch (error) {
      console.error('');
      console.error('❌ [PHANTOM CALLBACK - CONNECT] Error:', error);
      console.error('');
      throw error;
    }
  };

  const storeConnection = async (walletPublicKey, sessionToken, sharedSecret = null) => {


    logWalletStep('STEP_17_STORING_CONNECTION', {
      action: 'storing_connection',
      walletPublicKeyPreview: walletPublicKey.substring(0, 20) + '...',
      hasSessionToken: !!sessionToken,
      hasSharedSecret: !!sharedSecret,
    });

    // Store in sessionStorage
    const sessionData = getSessionData() || {};
    const newSessionData = {
      ...sessionData,
      publicKey: walletPublicKey,
      sharedSecret: sharedSecret,
      session: sessionToken,
      walletType: 'mobile',
      connected: true,
      timestamp: Date.now(),
    };

    storeSessionData(newSessionData);
    
    // Also store public key separately for easy access (but NOT phantom_session - that's the full session object!)
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('phantom_public_key', walletPublicKey);
      // ✅ REMOVED: Don't overwrite phantom_session here - it's the full session data object!
      // storeSessionData() already stores everything correctly
    }

    logWalletStep('STEP_18_CONNECTION_STORED', {
      action: 'connection_stored_successfully',
      walletPublicKeyPreview: walletPublicKey.substring(0, 20) + '...',
      connected: true,
      walletType: 'mobile',
    });

    setPublicKey(walletPublicKey);
    setSignature(sessionToken);
    setStatus('success');
    setMessage('Wallet connected successfully!');

    setTimeout(() => {
      redirectToChromeSafari();
    }, 2000);
  };

  // ✅ NEW: Handle signTransaction (for Phantom Mobile - doesn't support signAndSendTransaction)
  const handleSignTransactionCallback = async () => {
    try {
      
      
      // Check for errors
      const errorCode = searchParams.get('errorCode') || searchParams.get('error_code');
      const errorMessage = searchParams.get('errorMessage') || searchParams.get('error_message');
      if (errorCode) {
        console.error('❌ Phantom returned error code:', errorCode);
        console.error('❌ Error message:', errorMessage);
        throw new Error(errorMessage || `Error: ${errorCode}`);
      }

      // Check if cancelled
      const cancelled = searchParams.get('cancelled') === 'true';
      if (cancelled) {
        console.error('❌ Transaction was cancelled by user');
        throw new Error('Transaction cancelled by user');
      }

      // ✅ CRITICAL: Phantom signTransaction returns ENCRYPTED response per official docs
      // Format: { nonce: base58, data: base58 (encrypted) }
      // Decrypted data contains: { transaction: base58 (signed transaction) }
      
      // Get session data for decryption
      const sessionData = getSessionData();
      if (!sessionData?.dappKeyPair?.secretKey || !sessionData?.sharedSecret) {
        throw new Error('Session not found. Please connect wallet first.');
      }

      // Phantom returns encrypted response
      // For signTransaction, Phantom sends: nonce, data (but NOT phantom_encryption_public_key)
      // We use the stored sharedSecret from the connect session
      const nonceBs58 = searchParams.get('nonce');
      const dataBs58 = searchParams.get('data') || searchParams.get('payload');

      if (!nonceBs58 || !dataBs58) {
        throw new Error('Missing encrypted response parameters (nonce or data) from Phantom');
      }

      if (!sessionData.sharedSecret) {
        throw new Error('Missing sharedSecret in session data. Please reconnect wallet.');
      }

      let signedTransactionBs58 = null;

      // Decrypt using stored sharedSecret (from connect session)
      try {
        
        // Decode from base58
        const nonce = bs58.decode(nonceBs58);
        const encryptedData = bs58.decode(dataBs58);
        const sharedSecretBytes = bs58.decode(sessionData.sharedSecret);

        // Decrypt data using stored shared secret
        const decryptedData = nacl.box.open.after(encryptedData, nonce, sharedSecretBytes);
        
        if (!decryptedData) {
          throw new Error('Decryption returned null - invalid shared secret or corrupted data');
        }

        // Parse decrypted JSON
        const decryptedText = new TextDecoder().decode(decryptedData);
        const response = JSON.parse(decryptedText);
        
       
        
        // Per Phantom docs: response contains { transaction: base58 }
        signedTransactionBs58 = response.transaction;
      } catch (decryptError) {
        console.error('❌ [PHANTOM CALLBACK] Decryption error:', decryptError);
        console.error('❌ [PHANTOM CALLBACK] Decryption error details:', {
          errorMessage: decryptError.message,
          errorStack: decryptError.stack,
          hasNonce: !!nonceBs58,
          hasData: !!dataBs58,
          hasSharedSecret: !!sessionData.sharedSecret,
        });
        throw new Error('Failed to decrypt signed transaction: ' + decryptError.message);
      }

      if (!signedTransactionBs58) {
        throw new Error('No signed transaction in decrypted response');
      }

     

      // ✅ Decode base58 signed transaction (per Phantom docs)
      // Phantom returns a fully signed and serialized transaction
      const signedTxBytes = bs58.decode(signedTransactionBs58);
      
    

      // Send via RPC (uses RPC URL from lib/config/solana.js)
      // For mainnet: Uses Helius RPC (https://april-ybrd7e-fast-mainnet.helius-rpc.com) by default
      // Can be overridden with NEXT_PUBLIC_SOLANA_RPC_URL environment variable
      const rpcUrl = getSolanaRpcUrl();
      const connection = new Connection(rpcUrl, 'confirmed');
      
      
      // ✅ Send the raw signed transaction bytes directly
      // No need to reconstruct Transaction object - Phantom already signed and serialized it
      // sendRawTransaction accepts Buffer | Uint8Array
      const signature = await connection.sendRawTransaction(signedTxBytes, {
        skipPreflight: false,  // Run preflight checks to catch errors early
        maxRetries: 3,          // Retry up to 3 times on network errors
      });

     

      // Log transaction sent to server
      logWalletStep('TRANSACTION_SENT', {
        action: 'transaction_sent_to_rpc',
        transactionHash: signature,
        rpcUrl: rpcUrl,
        timestamp: new Date().toISOString(),
      });

      // ✅ IMPORTANT: Wait for transaction confirmation using getSignatureStatuses (non-deprecated API)
      // This ensures the transaction is actually included in a block
      // Use 'confirmed' commitment level (1 confirmation) for faster response
      // Timeout after 30 seconds to avoid hanging
      try {
        // Use getSignatureStatuses with polling (non-deprecated API)
        // Replaces deprecated confirmTransaction(signature, commitment)
        const startTime = Date.now();
        const timeout = 30000; // 30 seconds
        let confirmationStatus = null;
        
        while (Date.now() - startTime < timeout) {
          const statuses = await connection.getSignatureStatuses([signature], {
            searchTransactionHistory: true,
          });
          
          const status = statuses.value[0];
          
          if (!status) {
            // Transaction not found yet, wait a bit and retry
            await new Promise(resolve => setTimeout(resolve, 500));
            continue;
          }
          
          if (status.err) {
            throw new Error(`Transaction failed: ${JSON.stringify(status.err)}`);
          }
          
          // Check if confirmed or finalized
          if (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized') {
            confirmationStatus = status.confirmationStatus;
            break;
          }
          
          // Still processing, wait and retry
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
        if (!confirmationStatus) {
          throw new Error('Transaction confirmation timeout');
        }

       

        // ✅ Comprehensive transaction logging
        const transactionLogData = {
          transactionHash: signature,
          confirmationStatus: confirmationStatus,
          timestamp: new Date().toISOString(),
          sessionData: {
            publicKey: sessionData?.publicKey,
            walletType: sessionData?.walletType,
            connected: sessionData?.connected,
          },
        };
        
       

        // Log to server via logWalletStep
        logWalletStep('TRANSACTION_CONFIRMED', {
          action: 'transaction_confirmed_on_chain',
          transactionHash: signature,
          confirmationStatus: confirmationStatus,
          walletAddress: sessionData?.publicKey,
          walletType: sessionData?.walletType,
          timestamp: transactionLogData.timestamp,
        });

        // Store signature
        const newSessionData = {
          ...sessionData,
          lastTransactionSignature: signature,
          lastTransactionConfirmed: true,
          timestamp: Date.now(),
        };
        storeSessionData(newSessionData);
        
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('phantom_last_signature', signature);
          sessionStorage.setItem('phantom_last_signature_confirmed', 'true');
        }

        setSignature(signature);
        setStatus('processing');
        setMessage('Transaction confirmed! Verifying payment...');

        // ✅ Step 3: Verify and process payment on backend (same as desktop flow)
        try {
          // Get payment parameters from sessionStorage or localStorage (backup)
          // Check for both PPV (contentId) and Subscription (subscriptionTierId) payments
          // sessionStorage can be cleared on mobile redirects, so we check both
          let paymentParamsJson = null;
          let paymentType = null; // 'ppv' or 'subscription'
          
          if (typeof window !== 'undefined') {
            // Try PPV payment params first
            paymentParamsJson = sessionStorage.getItem('phantom_ppv_payment_params');
            if (paymentParamsJson) {
              paymentType = 'ppv';
            } else {
              // Try subscription payment params
              paymentParamsJson = sessionStorage.getItem('phantom_subscription_payment_params');
              if (paymentParamsJson) {
                paymentType = 'subscription';
              }
            }
            
            // If not in sessionStorage, try localStorage as backup
            if (!paymentParamsJson) {
              paymentParamsJson = localStorage.getItem('phantom_ppv_payment_params');
              if (paymentParamsJson) {
                paymentType = 'ppv';
              } else {
                paymentParamsJson = localStorage.getItem('phantom_subscription_payment_params');
                if (paymentParamsJson) {
                  paymentType = 'subscription';
                }
              }
            }
          }
          
          if (!paymentParamsJson || !paymentType) {
            console.warn('⚠️ [PHANTOM CALLBACK] No payment params found in sessionStorage or localStorage');
            console.warn('⚠️ [PHANTOM CALLBACK] Available sessionStorage keys:', typeof window !== 'undefined' ? Object.keys(sessionStorage) : []);
            console.warn('⚠️ [PHANTOM CALLBACK] Available localStorage keys:', typeof window !== 'undefined' ? Object.keys(localStorage).filter(k => k.includes('phantom') || k.includes('payment')) : []);
            
            // Log this issue to server
            logWalletStep('PAYMENT_PARAMS_MISSING', {
              action: 'payment_params_not_found',
              transactionHash: signature,
              sessionStorageKeys: typeof window !== 'undefined' ? Object.keys(sessionStorage) : [],
              localStorageKeys: typeof window !== 'undefined' ? Object.keys(localStorage).filter(k => k.includes('phantom') || k.includes('payment')) : [],
              timestamp: new Date().toISOString(),
            });
            
            // Still show success but can't verify payment
            setStatus('success');
            setMessage('Transaction confirmed! Payment verification unavailable.');
            setTimeout(() => {
              redirectToChromeSafari('/fan/dashboard/subscriptions');
            }, 2000);
            return;
          }

          const paymentParams = JSON.parse(paymentParamsJson);

          // ✅ Log payment params before verification
         

          // ✅ Log payment params to server
          logWalletStep('PAYMENT_VERIFICATION_START', {
            action: 'payment_verification_started',
            paymentType: paymentType,
            transactionHash: signature,
            creatorId: paymentParams.creatorId,
            contentId: paymentParams.contentId,
            subscriptionTierId: paymentParams.subscriptionTierId,
            coin: paymentParams.coin || 'SOL',
            timestamp: new Date().toISOString(),
          });

          // Call verifyAndProcessSolanaPayment (supports both PPV and Subscription)
          const verifyResult = await api.verifyAndProcessSolanaPayment({
            signature: signature,
            creatorId: paymentParams.creatorId,
            ...(paymentType === 'ppv' 
              ? { contentId: paymentParams.contentId }
              : { subscriptionTierId: paymentParams.subscriptionTierId }
            ),
            coin: paymentParams.coin || 'SOL',
          });

         
          // ✅ Log backend verification response to server
          logWalletStep('PAYMENT_VERIFICATION_RESPONSE', {
            action: 'payment_verification_response_received',
            paymentType: paymentType,
            transactionHash: signature,
            creatorId: paymentParams.creatorId,
            contentId: paymentParams.contentId,
            subscriptionTierId: paymentParams.subscriptionTierId,
            verificationResult: verifyResult,
            hasSuccess: 'success' in verifyResult,
            hasTransactionId: !!(verifyResult.data?.transactionId || verifyResult.transactionId),
            timestamp: new Date().toISOString(),
          });

          // Handle response - backend returns { message, transactionId } or wrapped in { success: true, data: { message, transactionId } }
          const responseData = verifyResult.data || verifyResult;
          const isSuccess = verifyResult.success !== false && (responseData.message || responseData.transactionId);

          if (isSuccess) {
            // ✅ Success! Extract transactionId and message from response
            const transactionId = responseData.transactionId || verifyResult.transactionId;
            const successMessage = responseData.message || verifyResult.message || 'Payment completed successfully!';
            
            // ✅ Comprehensive success logging
           
           
            
           
            

            // ✅ Log complete transaction data to server with full details
            logWalletStep('PAYMENT_COMPLETE', {
              action: 'payment_complete_success',
              paymentType: paymentType,
              transactionHash: signature,
              backendTransactionId: transactionId,
              creatorId: paymentParams.creatorId,
              contentId: paymentParams.contentId,
              subscriptionTierId: paymentParams.subscriptionTierId,
              coin: paymentParams.coin || 'SOL',
              message: successMessage,
              walletAddress: sessionData?.publicKey,
              walletType: sessionData?.walletType,
              confirmationStatus: confirmationStatus,
              explorerUrl: `https://solscan.io/tx/${signature}`,
              redirectUrl: `/fan/dashboard/subscriptions`,
              timestamp: new Date().toISOString(),
            });

            setStatus('success');
            setMessage(successMessage);

            // Save transaction hash to history (same as desktop)
            try {
              const { addTransactionToHistory } = await import('@/lib/utils/transactionHistory');
              if (paymentType === 'ppv') {
                addTransactionToHistory(signature, 'ppv', paymentParams.creatorId, paymentParams.contentId);
              } else {
                addTransactionToHistory(signature, 'subscription', paymentParams.creatorId);
              }
            } catch (historyError) {
              console.warn('⚠️ [PHANTOM CALLBACK] Could not save to transaction history:', historyError);
            }

            // Store transactionId in sessionStorage (only for PPV - subscriptions don't need it)
            if (typeof window !== 'undefined' && transactionId && paymentType === 'ppv') {
              sessionStorage.setItem(`ppv_transaction_${paymentParams.contentId}`, transactionId);
              sessionStorage.setItem(`ppv_transaction_hash_${paymentParams.contentId}`, signature);
             
            }

            // Clean up payment params from both sessionStorage and localStorage
            if (typeof window !== 'undefined') {
              try {
                if (paymentType === 'ppv') {
                  sessionStorage.removeItem('phantom_ppv_payment_params');
                  localStorage.removeItem('phantom_ppv_payment_params');
                } else {
                  sessionStorage.removeItem('phantom_subscription_payment_params');
                  localStorage.removeItem('phantom_subscription_payment_params');
                }
               
              } catch (e) {
                console.warn('⚠️ [PHANTOM CALLBACK] Failed to clean up payment params:', e);
              }
            }

            // Redirect to subscriptions page after short delay
            setTimeout(() => {
              const subscriptionsPath = '/fan/dashboard/subscriptions';
              redirectToChromeSafari(subscriptionsPath);
            }, 3000); // Increased delay to show success message longer
          } else {
            throw new Error(responseData.message || verifyResult.message || 'Payment verification failed');
          }
        } catch (verifyError) {
          console.error('❌ [PHANTOM CALLBACK] Payment verification error:', verifyError);
          
          // ✅ Log verification error to server
          try {
            const paymentParamsForError = paymentParams || {};
            logWalletStep('PAYMENT_VERIFICATION_ERROR', {
              action: 'payment_verification_failed',
              transactionHash: signature,
              creatorId: paymentParamsForError.creatorId,
              contentId: paymentParamsForError.contentId,
              errorName: verifyError.name || 'VerificationError',
              errorMessage: verifyError.message || 'Payment verification failed',
              errorStack: verifyError.stack,
              timestamp: new Date().toISOString(),
            });
          } catch (logError) {
            console.warn('⚠️ Failed to log verification error:', logError);
          }
          
          // Show error but transaction was successful
          setStatus('error');
          setMessage(`Transaction confirmed but payment verification failed: ${verifyError.message || 'Unknown error'}`);
          setErrorDetails({
            name: verifyError.name || 'VerificationError',
            message: verifyError.message || 'Payment verification failed',
            stack: verifyError.stack,
            url: window.location.href,
            searchParams: Object.fromEntries(searchParams.entries()),
            sessionData: getSessionData(),
            timestamp: new Date().toISOString(),
          });
          // Still redirect after delay (user can check transaction)
          setTimeout(() => {
            redirectToChromeSafari();
          }, 5000);
        }

      } catch (confirmError) {
        // Transaction was sent but confirmation failed/timed out
        // Still store signature - user can check on explorer
        console.warn('⚠️ Transaction sent but confirmation failed:', confirmError.message);
        console.warn('⚠️ Transaction signature:', signature);
        console.warn('⚠️ You can check status on Solana Explorer:', `https://solscan.io/tx/${signature}`);

        const newSessionData = {
          ...sessionData,
          lastTransactionSignature: signature,
          lastTransactionConfirmed: false,
          lastTransactionConfirmError: confirmError.message,
          timestamp: Date.now(),
        };
        storeSessionData(newSessionData);
        
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('phantom_last_signature', signature);
          sessionStorage.setItem('phantom_last_signature_confirmed', 'false');
        }

        setSignature(signature);
        setStatus('error'); // Show as error since confirmation failed
        setMessage(`Transaction sent but confirmation timeout. Please check explorer.`);
        setErrorDetails({
          name: 'ConfirmationTimeout',
          message: confirmError.message || 'Transaction confirmation timeout',
          stack: confirmError.stack,
          url: window.location.href,
          searchParams: Object.fromEntries(searchParams.entries()),
          sessionData: getSessionData(),
          timestamp: new Date().toISOString(),
        });
        
        setTimeout(() => {
          redirectToChromeSafari();
        }, 5000);
      }

    } catch (error) {
      console.error('');
      console.error('═══════════════════════════════════════════════════════════');
      console.error('❌❌❌ [PHANTOM CALLBACK - SIGN TRANSACTION] ERROR ❌❌❌');
      console.error('═══════════════════════════════════════════════════════════');
      console.error('');
      console.error('Error Name:', error.name);
      console.error('Error Message:', error.message);
      console.error('Error Stack:', error.stack);
      console.error('Full Error Object:', error);
      console.error('');
      console.error('URL:', window.location.href);
      console.error('Search Params:', Object.fromEntries(searchParams.entries()));
      console.error('');
      console.error('Session Data:', getSessionData());
      console.error('');
      console.error('═══════════════════════════════════════════════════════════');
      
      // Store full error details
      const fullErrorDetails = {
        name: error.name,
        message: error.message,
        stack: error.stack,
        toString: error.toString(),
        url: typeof window !== 'undefined' ? window.location.href : 'N/A',
        searchParams: Object.fromEntries(searchParams.entries()),
        sessionData: getSessionData(),
        timestamp: new Date().toISOString(),
      };
      
      setErrorDetails(fullErrorDetails);
      setStatus('error');
      setMessage(error.message || 'Failed to send transaction');
      setTimeout(() => {
        redirectToChromeSafari();
      }, 10000); // Increased timeout to allow user to read error
    }
  };

  const handleTransactionCallback = async () => {
    try {
      
      // Check for errors
      const errorCode = searchParams.get('errorCode') || searchParams.get('error_code');
      const errorMessage = searchParams.get('errorMessage') || searchParams.get('error_message');
      if (errorCode) {
        throw new Error(errorMessage || `Error: ${errorCode}`);
      }

      // Check if cancelled
      const cancelled = searchParams.get('cancelled') === 'true';
      if (cancelled) {
        throw new Error('Transaction cancelled by user');
      }

      // Try to get signature
      let txSignature = searchParams.get('signature') || 
                       searchParams.get('transaction_signature') ||
                       searchParams.get('txHash');

      if (!txSignature) {
        // Check hash fragment
        const hash = window.location.hash.substring(1);
        const hashParams = new URLSearchParams(hash);
        txSignature = hashParams.get('signature') || 
                     hashParams.get('transaction_signature') ||
                     hashParams.get('txHash');
      }

      if (!txSignature) {
        throw new Error('No transaction signature received from Phantom');
      }

     

      // Store signature
      const sessionData = getSessionData() || {};
      const newSessionData = {
        ...sessionData,
        lastTransactionSignature: txSignature,
        timestamp: Date.now(),
      };

      storeSessionData(newSessionData);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('phantom_last_signature', txSignature);
      }

      setSignature(txSignature);
      setStatus('success');
      setMessage('Transaction sent successfully!');

      setTimeout(() => {
        redirectToChromeSafari();
      }, 2000);

    } catch (error) {
      console.error('❌ [PHANTOM CALLBACK - TRANSACTION] Error:', error);
      throw error;
    }
  };

  return (
    <div className="min-h-screen bg-[#1a0b2e] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-gradient-to-br from-[#1a0b2e] to-[#2d1b3d] rounded-2xl border border-purple-500/30 shadow-2xl p-8 text-center relative">
        {status === 'processing' && (
          <>
            <Loader2 className="w-16 h-16 text-purple-400 animate-spin mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Processing...</h2>
            <p className="text-white/70">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            {/* Animated Success Icon */}
            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-20 h-20 bg-green-400/20 rounded-full animate-ping"></div>
              </div>
              <div className="relative">
                <CheckCircle className="w-20 h-20 text-green-400 mx-auto drop-shadow-lg" />
              </div>
            </div>

            {/* Success Title */}
            <h2 className="text-3xl font-bold text-white mb-3 bg-gradient-to-r from-green-400 to-emerald-300 bg-clip-text text-transparent">
              Success!
            </h2>
            
            {/* Success Message */}
            <p className="text-lg text-white/90 mb-6 font-medium">{message}</p>

            {/* Transaction Hash Card */}
            {signature && (
              <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-xl p-4 mb-4 border border-purple-400/20 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-purple-300 uppercase tracking-wider">Transaction Hash</p>
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(signature);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      } catch (err) {
                        console.error('Failed to copy:', err);
                      }
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs bg-purple-500/20 hover:bg-purple-500/30 rounded border border-purple-400/30 text-purple-200 transition-all hover:scale-105"
                    title="Copy transaction hash"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-white/90 font-mono break-all leading-relaxed">{signature}</p>
                <a
                  href={`https://solscan.io/tx/${signature}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mt-2 text-xs text-purple-300 hover:text-purple-200 transition-colors"
                >
                  View on Solscan →
                </a>
              </div>
            )}

            {/* Connected Wallet (if available) */}
            {publicKey && (
              <div className="bg-white/5 rounded-lg p-3 mb-4 border border-white/10">
                <p className="text-xs text-white/50 mb-1 font-medium">Connected Wallet</p>
                <p className="text-sm text-white/80 font-mono break-all">{publicKey}</p>
              </div>
            )}

            {/* Redirecting Indicator */}
            <div className="flex items-center justify-center gap-2 mt-6">
              <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />
              <p className="text-white/60 text-sm font-medium">Redirecting to subscriptions...</p>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            {/* Close Button */}
            <div className="absolute top-4 right-4">
              <button
                onClick={() => redirectToChromeSafari()}
                className="p-2 hover:bg-white/10 rounded-full transition-all duration-200 group"
                aria-label="Close"
                title="Close"
              >
                <X className="w-6 h-6 text-white/70 group-hover:text-white transition-colors" />
              </button>
            </div>
            
            <XCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Error</h2>
            <p className="text-white/70 mb-4">{message}</p>
            
            {/* Full Error Details - Commented out for production (kept for debugging purposes) */}
            {/* {errorDetails && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-4 text-left max-h-96 overflow-y-auto">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold text-red-400">Full Error Details:</p>
                  <button
                    onClick={async () => {
                      try {
                        const errorText = JSON.stringify(errorDetails, null, 2);
                        await navigator.clipboard.writeText(errorText);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      } catch (err) {
                        console.error('Failed to copy:', err);
                      }
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs bg-red-500/20 hover:bg-red-500/30 rounded border border-red-500/30 text-red-300 transition-colors"
                    title="Copy error details"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <span className="text-white/70">Error Name: </span>
                    <span className="text-white font-mono">{errorDetails.name || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-white/70">Message: </span>
                    <span className="text-white font-mono break-all">{errorDetails.message || 'N/A'}</span>
                  </div>
                  {errorDetails.stack && (
                    <div>
                      <span className="text-white/70">Stack: </span>
                      <pre className="text-white/80 font-mono text-xs whitespace-pre-wrap break-all mt-1 bg-black/20 p-2 rounded">
                        {errorDetails.stack}
                      </pre>
                    </div>
                  )}
                  <div className="mt-3 pt-3 border-t border-red-500/20">
                    <span className="text-white/70 font-bold">Debug Info:</span>
                    <div className="mt-2 space-y-1">
                      <div>
                        <span className="text-white/60">URL: </span>
                        <span className="text-white/80 font-mono text-xs break-all">{errorDetails.url}</span>
                      </div>
                      {errorDetails.searchParams && Object.keys(errorDetails.searchParams).length > 0 && (
                        <div>
                          <span className="text-white/60">Params: </span>
                          <pre className="text-white/80 font-mono text-xs whitespace-pre-wrap break-all mt-1 bg-black/20 p-2 rounded">
                            {JSON.stringify(errorDetails.searchParams, null, 2)}
                          </pre>
                        </div>
                      )}
                      {errorDetails.sessionData && (
                        <div>
                          <span className="text-white/60">Session Keys: </span>
                          <span className="text-white/80 font-mono text-xs">
                            {Object.keys(errorDetails.sessionData).join(', ') || 'None'}
                          </span>
                        </div>
                      )}
                      <div>
                        <span className="text-white/60">Timestamp: </span>
                        <span className="text-white/80 font-mono text-xs">{errorDetails.timestamp}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )} */}
            
            <p className="text-white/50 text-sm">Redirecting in 10 seconds...</p>
          </>
        )}
      </div>
    </div>
  );
}
