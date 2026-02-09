/**
 * Phantom Wallet Hook - GUARANTEED STORAGE FIX
 * Ensures dappKeyPair is ALWAYS stored before connecting
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getSolanaRpcUrl, getSolanaCluster } from '@/lib/config/solana';
import { generateDappKeyPair, storeSessionData, getSessionData, clearSessionData, encryptData } from '@/lib/utils/phantomEncryption';
import { isMobileOrTablet } from '@/lib/utils/deviceDetection';
import { logWalletStep } from '@/lib/utils/walletDebugLogger';
import { cookieUtils } from '@/lib/cookies';
import bs58 from 'bs58';
import nacl from 'tweetnacl';

// Helper function to convert Uint8Array to base64
function uint8ArrayToBase64(uint8Array) {
  if (typeof window !== 'undefined' && window.btoa) {
    return btoa(String.fromCharCode(...uint8Array));
  } else {
    return Buffer.from(uint8Array).toString('base64');
  }
}

const PHANTOM_CONNECT_URL = 'https://phantom.app/ul/v1/connect';
const PHANTOM_SIGN_TRANSACTION_URL = 'https://phantom.app/ul/v1/signTransaction'; // Mobile only supports signTransaction, not signAndSendTransaction

const getAppUrl = () => {
  if (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_FRONTEND_URL) {
    const envUrl = process.env.NEXT_PUBLIC_FRONTEND_URL.trim();
    return envUrl.replace(/\/$/, '');
  }
  
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  
  return 'https://fansonchain.live';
  // return 'http://localhost:3001';
};

const APP_URL = getAppUrl();
const CLUSTER = 'mainnet-beta';

export function usePhantomWallet() {
  const [publicKey, setPublicKey] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [dappKeyPair, setDappKeyPair] = useState(null);
  const [sharedSecret, setSharedSecret] = useState(null);
  const [connection, setConnection] = useState(null);

  // ✅ CRITICAL: Initialize and ensure keypair is stored
  const initializeKeyPair = useCallback(() => {
    if (typeof window === 'undefined') return null;

    
    logWalletStep('STEP_1_INIT_KEYPAIR_START', {
      action: 'initializing_keypair',
    });
    
    // First, check if keypair already exists in sessionStorage
    const existingSession = getSessionData();
    
    // ✅ CRITICAL FIX 1: Don't overwrite if pendingConnection exists!
    // This means we're in the middle of a connection flow (callback page)
    if (existingSession?.pendingConnection === true) {
      
      if (existingSession?.dappKeyPair?.publicKey && existingSession?.dappKeyPair?.secretKey) {
        
        logWalletStep('STEP_2_KEYPAIR_FOUND', {
          action: 'found_existing_keypair_with_pending_connection',
          publicKeyPreview: existingSession.dappKeyPair.publicKey.substring(0, 20) + '...',
          hasPendingConnection: true,
        });
        
        setDappKeyPair(existingSession.dappKeyPair);
        return existingSession.dappKeyPair;
      }
    }
    
    // ✅ CRITICAL FIX 2: Don't generate new keypair if wallet is already connected!
    // If publicKey exists, try to restore dappKeyPair from cookie instead of generating new one
    if (existingSession?.publicKey && existingSession?.connected) {
    
      
      // Try to restore dappKeyPair from cookie if missing
      if (!existingSession?.dappKeyPair?.publicKey || !existingSession?.dappKeyPair?.secretKey) {
        const cookieKeypair = cookieUtils.getPhantomDappKeyPair();
        
        if (cookieKeypair?.publicKey && cookieKeypair?.secretKey) {
          // Restore the full session with both wallet and keypair
          const restoredSession = {
            ...existingSession,
            dappKeyPair: cookieKeypair,
          };
          storeSessionData(restoredSession);
          setDappKeyPair(cookieKeypair);
          return cookieKeypair;
        } else {
          // Wallet is connected but keypair missing - return null, don't generate new one
          // This preserves the connected wallet state
          return null;
        }
      } else {
        // Wallet connected and keypair exists - use it
        setDappKeyPair(existingSession.dappKeyPair);
        return existingSession.dappKeyPair;
      }
    }
    
    if (existingSession?.dappKeyPair?.publicKey && existingSession?.dappKeyPair?.secretKey) {
      
      logWalletStep('STEP_2_KEYPAIR_FOUND', {
        action: 'found_existing_keypair',
        publicKeyPreview: existingSession.dappKeyPair.publicKey.substring(0, 20) + '...',
      });
      
      setDappKeyPair(existingSession.dappKeyPair);
      return existingSession.dappKeyPair;
    }

    // Generate new keypair
    const keyPair = generateDappKeyPair();
    
    logWalletStep('STEP_3_KEYPAIR_GENERATED', {
      action: 'generating_new_keypair',
      publicKeyPreview: keyPair.publicKey.substring(0, 20) + '...',
    });
    
    // ✅ CRITICAL: Store immediately
    const sessionDataToStore = {
      dappKeyPair: {
        publicKey: keyPair.publicKey,
        secretKey: keyPair.secretKey,
      },
      timestamp: Date.now(),
    };
    
    storeSessionData(sessionDataToStore);
    
    // Verify it was stored
    const verifyStored = getSessionData();
    if (verifyStored?.dappKeyPair?.publicKey && verifyStored?.dappKeyPair?.secretKey) {
      
      logWalletStep('STEP_4_KEYPAIR_STORED', {
        action: 'keypair_stored_verified',
        success: true,
        publicKeyPreview: keyPair.publicKey.substring(0, 20) + '...',
      });
      
      setDappKeyPair(keyPair);
      return keyPair;
    } else {
      console.error('❌ [usePhantomWallet] FAILED to store keypair!');
      console.error('❌ Verification failed:', {
        hasSession: !!verifyStored,
        hasDappKeyPair: !!verifyStored?.dappKeyPair,
        hasPublicKey: !!verifyStored?.dappKeyPair?.publicKey,
        hasSecretKey: !!verifyStored?.dappKeyPair?.secretKey,
      });
      
      logWalletStep('STEP_4_KEYPAIR_STORAGE_FAILED', {
        action: 'keypair_storage_failed',
        success: false,
        hasSession: !!verifyStored,
        hasDappKeyPair: !!verifyStored?.dappKeyPair,
      });
      
      return null;
    }
  }, []);

  // Initialize
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // ✅ CRITICAL FIX: Don't initialize on callback page!
    // The callback page needs to use the EXISTING keypair for decryption
    if (window.location.pathname === '/phantom-callback') {
      
      setIsMobile(isMobileOrTablet());
      
      const rpcUrl = getSolanaRpcUrl();
      const conn = new Connection(rpcUrl, 'confirmed');
      setConnection(conn);
      
      // Still restore session if wallet is connected
      const sessionData = getSessionData();
      
      // Restore dappKeyPair from session if it exists (needed for decryption)
      if (sessionData?.dappKeyPair?.publicKey && sessionData?.dappKeyPair?.secretKey) {
        setDappKeyPair(sessionData.dappKeyPair);
      }
      
      if (sessionData?.publicKey) {
        setPublicKey(sessionData.publicKey);
        setIsConnected(true);
      }
      
      return; // Exit early - don't initialize new keypair
    }

    setIsMobile(isMobileOrTablet());

    const rpcUrl = getSolanaRpcUrl();
    const conn = new Connection(rpcUrl, 'confirmed');
    setConnection(conn);

    // ✅ CRITICAL: Restore session FIRST before initializing keypair
    // This ensures we check for connected wallet before generating new keypair
    const sessionData = getSessionData();
    
    if (sessionData?.publicKey && sessionData?.connected) {
      setPublicKey(sessionData.publicKey);
      setIsConnected(true);
      
      // Restore dappKeyPair if available
      if (sessionData?.dappKeyPair?.publicKey && sessionData?.dappKeyPair?.secretKey) {
        setDappKeyPair(sessionData.dappKeyPair);
      }
      
      // Don't initialize new keypair if wallet is already connected!
      return; // Exit early - wallet is connected, don't generate new keypair
    }

    // ✅ Only initialize keypair if wallet is NOT connected
    // This prevents overwriting connected wallet data
    initializeKeyPair();

    // Desktop extension handling
    if (!isMobileOrTablet() && window.solana?.isPhantom) {
      window.solana.on('connect', (publicKey) => {
        setPublicKey(publicKey.toString());
        setIsConnected(true);
        storeSessionData({
          publicKey: publicKey.toString(),
          walletType: 'extension',
          connected: true,
          timestamp: Date.now(),
        });
      });

      window.solana.on('disconnect', () => {
        setPublicKey(null);
        setIsConnected(false);
        clearSessionData();
      });

      if (window.solana.isConnected) {
        setPublicKey(window.solana.publicKey.toString());
        setIsConnected(true);
      }
    }
  }, [initializeKeyPair]);

  const connect = useCallback(async () => {
    if (isConnecting) return;

    setIsConnecting(true);

    try {
      if (isMobile) {
        // ✅ Ensure keypair exists
        if (!dappKeyPair || !dappKeyPair.publicKey || !dappKeyPair.secretKey) {
          const newKeyPair = initializeKeyPair();
          if (newKeyPair) {
            setDappKeyPair(newKeyPair);
            await new Promise(resolve => setTimeout(resolve, 100));
          } else {
            throw new Error('Failed to initialize dApp keypair');
          }
        }
        await connectMobile();
      } else {
        await connectDesktop();
      }
    } catch (error) {
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, [isMobile, isConnecting, dappKeyPair, initializeKeyPair]);

  const connectDesktop = async () => {
    if (!window.solana?.isPhantom) {
      throw new Error('Phantom extension not found. Please install Phantom wallet.');
    }

    try {
      const resp = await window.solana.connect();
      const pubKey = resp.publicKey.toString();
      
      setPublicKey(pubKey);
      setIsConnected(true);
      storeSessionData({
        publicKey: pubKey,
        walletType: 'extension',
        connected: true,
        timestamp: Date.now(),
        signature: resp.signature || null,
      });
      
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('phantom_public_key', pubKey);
        if (resp.signature) {
          sessionStorage.setItem('phantom_desktop_signature', resp.signature);
        }
      }
    } catch (error) {
      if (error.code === 4001) {
        throw new Error('User rejected connection request');
      }
      throw error;
    }
  };

  const connectMobile = async () => {

    logWalletStep('STEP_5_CONNECT_CLICKED', {
      action: 'connect_button_clicked',
      device: 'mobile',
    });

    // ✅ CRITICAL: Ensure keypair exists
    let currentKeyPair = dappKeyPair;
    
    if (!currentKeyPair || !currentKeyPair.publicKey || !currentKeyPair.secretKey) {
      currentKeyPair = initializeKeyPair();
      
      if (!currentKeyPair) {
        throw new Error('Failed to initialize dApp keypair. Please refresh and try again.');
      }
    }

    logWalletStep('STEP_6_KEYPAIR_VERIFIED', {
      action: 'keypair_verified_before_connect',
      hasKeyPair: !!currentKeyPair,
      publicKeyPreview: currentKeyPair?.publicKey?.substring(0, 20) + '...',
    });

    if (typeof window !== 'undefined') {
      try {
        const currentUrl = window.location.href;
        sessionStorage.setItem('phantom_original_browser_url', currentUrl);
        // Also store in localStorage as backup (survives redirects)
        try {
          localStorage.setItem('phantom_original_browser_url', currentUrl);
        } catch (e) {}
        console.log('💾 [usePhantomWallet] Saved original browser URL (sessionStorage + localStorage)');
      } catch (error) {
        console.warn('Failed to save original browser URL:', error);
      }
    }

    const redirectLink = `${APP_URL}/phantom-callback?action=connect`;
    
    const params = new URLSearchParams({
      dapp_encryption_public_key: currentKeyPair.publicKey,
      cluster: CLUSTER,
      app_url: APP_URL,
      redirect_link: redirectLink,
    });

    const connectUrl = `${PHANTOM_CONNECT_URL}?${params.toString()}`;

    // ✅ CRITICAL: GUARANTEED STORAGE - Try multiple methods
    const sessionDataToStore = {
      dappKeyPair: {
        publicKey: currentKeyPair.publicKey,
        secretKey: currentKeyPair.secretKey,
      },
      pendingConnection: true,
      timestamp: Date.now(),
    };
    
    // Method 1: Use storeSessionData helper
    storeSessionData(sessionDataToStore);
    
    // Method 2: ALSO store directly in sessionStorage as backup
    if (typeof window !== 'undefined') {
      try {
        const existingData = sessionStorage.getItem('phantom_session');
        const existing = existingData ? JSON.parse(existingData) : {};
        const merged = {
          ...existing,
          ...sessionDataToStore,
          pendingConnection: true, // Force set this flag
        };
        sessionStorage.setItem('phantom_session', JSON.stringify(merged));
      } catch (err) {
        console.error('❌ Direct sessionStorage write failed:', err);
      }
    }
    
    logWalletStep('STEP_7_SESSION_STORED', {
      action: 'session_data_stored',
      hasPendingConnection: true,
      publicKeyPreview: currentKeyPair.publicKey.substring(0, 20) + '...',
    });
    
    // ✅ VERIFICATION 1: Immediate check
    let verifyStored = getSessionData();

    logWalletStep('STEP_8_VERIFICATION_1', {
      action: 'verification_1_complete',
      pendingConnection: verifyStored?.pendingConnection,
      hasDappKeyPair: !!verifyStored?.dappKeyPair,
    });

    // ✅ VERIFICATION 2: After delay
    await new Promise(resolve => setTimeout(resolve, 150));
    verifyStored = getSessionData();
    
    logWalletStep('STEP_9_VERIFICATION_2', {
      action: 'verification_2_complete',
      pendingConnection: verifyStored?.pendingConnection,
    });
    
    // If pendingConnection is still false, try storing again
    if (!verifyStored?.pendingConnection) {
      
      // Force store with pendingConnection
      const forceStore = {
        ...sessionDataToStore,
        pendingConnection: true,
      };
      storeSessionData(forceStore);
      
      // Also try direct write again
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.setItem('phantom_session', JSON.stringify(forceStore));
        } catch (err) {}
      }
      
      await new Promise(resolve => setTimeout(resolve, 150));
    }

    // ✅ VERIFICATION 3: Final check before redirect
    verifyStored = getSessionData();

    logWalletStep('STEP_10_VERIFICATION_3', {
      action: 'verification_3_complete',
      pendingConnection: verifyStored?.pendingConnection,
      readyToRedirect: true,
      hasDappKeyPair: !!verifyStored?.dappKeyPair,
    });

    // Check if storage succeeded
    if (!verifyStored?.dappKeyPair?.publicKey || !verifyStored?.dappKeyPair?.secretKey) {
      throw new Error('Failed to store dApp keypair. Please refresh and try again.');
    }

    if (!verifyStored?.pendingConnection) {
      // One final attempt
      if (typeof window !== 'undefined') {
        try {
          const finalData = {
            dappKeyPair: verifyStored.dappKeyPair,
            pendingConnection: true,
            timestamp: Date.now(),
          };
          sessionStorage.setItem('phantom_session', JSON.stringify(finalData));
          
          // Verify one last time
          const finalCheck = JSON.parse(sessionStorage.getItem('phantom_session'));
          
          if (!finalCheck?.pendingConnection) {
            throw new Error('CRITICAL: Unable to set pendingConnection flag. Please refresh and try again.');
          }
        } catch (err) {
          throw new Error('Failed to set pendingConnection. Please refresh and try again.');
        }
      }
    }

    
    window.location.href = connectUrl;
  };

  const disconnect = useCallback(async () => {
    try {
      if (!isMobile && window.solana?.isPhantom) {
        await window.solana.disconnect();
      }
      
      setPublicKey(null);
      setIsConnected(false);
      setSharedSecret(null);
      clearSessionData();
    } catch (error) {
      console.error('Disconnect error:', error);
      throw error;
    }
  }, [isMobile]);

  const signAndSendTransaction = useCallback(async (transaction) => {
    if (!isConnected) {
      throw new Error('Wallet not connected');
    }

    if (!transaction || !(transaction instanceof Transaction)) {
      throw new Error('Invalid transaction');
    }

    try {
      if (isMobile) {
        return await signAndSendTransactionMobile(transaction);
      } else {
        return await signAndSendTransactionDesktop(transaction);
      }
    } catch (error) {
      console.error('Sign and send error:', error);
      throw error;
    }
  }, [isConnected, isMobile, sharedSecret, dappKeyPair]);

  const signAndSendTransactionDesktop = async (transaction) => {
    if (!window.solana?.isPhantom) {
      throw new Error('Phantom extension not found');
    }

    try {
      const signature = await window.solana.signAndSendTransaction(transaction);
      return signature;
    } catch (error) {
      if (error.code === 4001) {
        throw new Error('User rejected transaction');
      }
      throw error;
    }
  };

  const signAndSendTransactionMobile = async (transaction) => {
    // ✅ CRITICAL: Get session data for encryption (required by Phantom docs)
    const sessionData = getSessionData();
    
    if (!sessionData?.sharedSecret || !dappKeyPair) {
      throw new Error('Session not established. Please connect wallet first.');
    }

    if (!sessionData?.session) {
      throw new Error('Session token not found. Please reconnect wallet.');
    }

    if (!connection) {
      throw new Error('Connection not initialized');
    }

    // ✅ CRITICAL: Define redirectLink at the top (was missing!)
    const redirectLink = `${APP_URL}/phantom-callback?action=signTransaction`;

    // ✅ CRITICAL: Ensure feePayer is set
    if (!transaction.feePayer && publicKey) {
      transaction.feePayer = new PublicKey(publicKey);
    }

    // ✅ CRITICAL: Get FRESH blockhash right before signing (prevents expiration)
    const { blockhash } = await connection.getLatestBlockhash('finalized');
    
    // Update transaction with fresh blockhash
    transaction.recentBlockhash = blockhash;
    

    // ✅ OPTIONAL: Simulate transaction to catch errors early
    try {
      const simulation = await connection.simulateTransaction(transaction);
      if (simulation.value.err) {
        console.error('❌ [usePhantomWallet] Transaction simulation failed:', simulation.value.err);
        throw new Error('Transaction simulation failed: ' + JSON.stringify(simulation.value.err));
      }
    } catch (simError) {
      console.error('❌ [usePhantomWallet] Simulation error:', simError);
      throw simError;
    }

    // ✅ CRITICAL: Use serialize() (not serializeMessage()) per Phantom example code
    // Phantom example uses: transaction.serialize({ requireAllSignatures: false })
    const serializedTransaction = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });
    
    // ✅ CRITICAL: Use BASE58 encoding per Phantom example code
    const transactionBs58 = bs58.encode(serializedTransaction);

    // Save original URL for redirect back
    if (typeof window !== 'undefined') {
      try {
        const currentUrl = window.location.href;
        sessionStorage.setItem('phantom_original_browser_url', currentUrl);
        // Also store in localStorage as backup
        try {
          localStorage.setItem('phantom_original_browser_url', currentUrl);
        } catch (e) {}
      } catch (error) {}
    }

    // ✅ CRITICAL: Create encrypted payload per Phantom example code
    // Payload must contain: { transaction: base58, session: sessionToken }
    const payload = {
      transaction: transactionBs58,  // base58 encoded serialized transaction
      session: sessionData.session,  // session token from connect
    };

    // Encrypt payload using shared secret
    const sharedSecretBytes = bs58.decode(sessionData.sharedSecret);
    const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
    const nonce = nacl.randomBytes(24);
    const encryptedPayload = nacl.box.after(payloadBytes, nonce, sharedSecretBytes);
    const encryptedPayloadBs58 = bs58.encode(encryptedPayload);
    const nonceBs58 = bs58.encode(nonce);

    // ✅ CRITICAL: Use encrypted payload format per Phantom docs
    // Format per user requirement: dapp_encryption_public_key should use bs58.encode()
    // Note: dappKeyPair.publicKey is already base58 string, but we'll ensure it's properly formatted
    const dappPublicKey = dappKeyPair?.publicKey || sessionData?.dappKeyPair?.publicKey;
    if (!dappPublicKey) {
      throw new Error('dappKeyPair publicKey not found');
    }
    
    const params = new URLSearchParams({
      dapp_encryption_public_key: dappPublicKey, // Already base58 encoded from generateDappKeyPair
      nonce: nonceBs58, // base58 encoded
      redirect_link: redirectLink, // URL encoded (URLSearchParams handles this automatically)
      payload: encryptedPayloadBs58, // base58 encoded encrypted payload
    });

    const signUrl = `${PHANTOM_SIGN_TRANSACTION_URL.trim()}?${params.toString()}`;

    // ✅ Check URL length (some browsers/platforms have limits)
    if (signUrl.length > 2000) {
      console.warn(`⚠️ [usePhantomWallet] Generated signUrl is very long (${signUrl.length} chars). This might cause issues on some platforms.`);
    }

    // Store pending state (for callback reference)
    // DO NOT set pendingConnection here - that's only for connect flow
    try {
      const newSessionData = { ...sessionData };
      delete newSessionData.pendingConnection; // Remove if it exists
      delete newSessionData.transactionBase64; // Remove old transaction data if it exists
      storeSessionData({
        ...newSessionData,
        pendingTransaction: true,
        timestamp: Date.now(),
      });
    } catch (storageError) {
      console.warn('⚠️ [usePhantomWallet] Could not store pending transaction state:', storageError);
      // Continue anyway - transaction will still work
    }

    window.location.href = signUrl;

    // Return a promise that will be resolved when callback page sends the transaction
    return new Promise((resolve, reject) => {
      const pendingTxKey = 'phantom_pending_tx_' + Date.now();
      sessionStorage.setItem(pendingTxKey, JSON.stringify({
        resolve: true,
        timestamp: Date.now(),
      }));
      
      // Store reject/resolve in sessionStorage for callback page
      sessionStorage.setItem('phantom_tx_promise', JSON.stringify({
        pendingTxKey,
        timestamp: Date.now(),
      }));
    });
  };

  const createTransferTransaction = useCallback(async (toAddress, amountSOL) => {
    if (!connection || !publicKey) {
      throw new Error('Wallet not connected or connection not initialized');
    }

    try {
      const fromPubkey = new PublicKey(publicKey);
      const toPubkey = new PublicKey(toAddress);
      const lamports = amountSOL * LAMPORTS_PER_SOL;

      const { blockhash } = await connection.getLatestBlockhash('confirmed');

      const transaction = new Transaction({
        recentBlockhash: blockhash,
        feePayer: fromPubkey,
      });

      transaction.add(
        SystemProgram.transfer({
          fromPubkey: fromPubkey,
          toPubkey: toPubkey,
          lamports: lamports,
        })
      );

      return transaction;
    } catch (error) {
      console.error('Create transaction error:', error);
      throw error;
    }
  }, [connection, publicKey]);

  return {
    publicKey,
    isConnected,
    isConnecting,
    isMobile,
    connect,
    disconnect,
    signAndSendTransaction,
    createTransferTransaction,
    connection,
  };
}
