/**
 * Phantom Wallet Encryption Utilities
 * Handles encryption/decryption for Phantom deep link communication
 * Uses NaCl box encryption (shared secret from connect)
 * 
 * ⚠️ SECURITY WARNING:
 * SessionStorage is NOT secure for production payments.
 * This is for MVP/low-risk use only.
 * For production, use backend verification.
 */

import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { logWalletStep } from '@/lib/utils/walletDebugLogger';
import { cookieUtils } from '@/lib/cookies';

/**
 * Generate a new keypair for the dApp
 * Should be generated once per session
 */
export function generateDappKeyPair() {
  const keyPair = nacl.box.keyPair();
  return {
    publicKey: bs58.encode(keyPair.publicKey),
    secretKey: bs58.encode(keyPair.secretKey),
    keyPair, // Keep raw keypair for encryption/decryption
  };
}

/**
 * Encrypt data using NaCl box encryption
 * @param {string} data - Data to encrypt (JSON string)
 * @param {string} sharedSecret - Base58 encoded shared secret from Phantom
 * @param {string} dappSecretKey - Base58 encoded dApp secret key
 * @returns {string} Base58 encoded encrypted data
 */
export function encryptData(data, sharedSecret, dappSecretKey) {
  try {
    const sharedSecretBytes = bs58.decode(sharedSecret);
    const dappSecretKeyBytes = bs58.decode(dappSecretKey);
    
    // Convert data to Uint8Array
    const dataBytes = new TextEncoder().encode(data);
    
    // Generate nonce (random 24 bytes)
    const nonce = nacl.randomBytes(24);
    
    // Encrypt using box (which uses shared secret)
    // Note: Phantom uses a different encryption scheme, but we'll use box for compatibility
    const encrypted = nacl.box.after(dataBytes, nonce, sharedSecretBytes);
    
    // Combine nonce + encrypted data
    const combined = new Uint8Array(nonce.length + encrypted.length);
    combined.set(nonce, 0);
    combined.set(encrypted, nonce.length);
    
    return bs58.encode(combined);
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error(`Failed to encrypt data: ${error.message}`);
  }
}

/**
 * Decrypt data using NaCl box decryption
 * @param {string} encryptedData - Base58 encoded encrypted data
 * @param {string} sharedSecret - Base58 encoded shared secret from Phantom
 * @param {string} dappSecretKey - Base58 encoded dApp secret key
 * @returns {string} Decrypted JSON string
 */
export function decryptData(encryptedData, sharedSecret, dappSecretKey) {
  try {
    const sharedSecretBytes = bs58.decode(sharedSecret);
    const dappSecretKeyBytes = bs58.decode(dappSecretKey);
    const combinedBytes = bs58.decode(encryptedData);
    
    // Extract nonce (first 24 bytes)
    const nonce = combinedBytes.slice(0, 24);
    const encrypted = combinedBytes.slice(24);
    
    // Decrypt
    const decrypted = nacl.box.open.after(encrypted, nonce, sharedSecretBytes);
    
    if (!decrypted) {
      throw new Error('Decryption failed - invalid data or key');
    }
    
    return new TextDecoder().decode(decrypted);
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error(`Failed to decrypt data: ${error.message}`);
  }
}

/**
 * Store session data in sessionStorage + localStorage (dual storage for mobile redirects)
 * ⚠️ SECURITY WARNING: SessionStorage/localStorage is not secure for production
 * 
 * Uses localStorage as backup because sessionStorage gets cleared on mobile redirects
 */
export function storeSessionData(data) {
  if (typeof window === 'undefined') return;
  
  try {
   
    logWalletStep('STORAGE_STEP_1_START', {
      action: 'store_session_data_start',
      hasPendingConnection: data.pendingConnection === true,
      dataKeys: Object.keys(data),
    });
    
    // Get existing data from sessionStorage
    let existingStr = sessionStorage.getItem('phantom_session');
    let existing = existingStr ? JSON.parse(existingStr) : {};
    
    // If sessionStorage is empty, try localStorage as backup
    if (!existingStr || Object.keys(existing).length === 0) {
      try {
        const localStr = localStorage.getItem('phantom_session_backup');
        if (localStr) {
          existing = JSON.parse(localStr);
        }
      } catch (e) {
        console.warn('💾 [storeSessionData] Could not read localStorage backup:', e);
      }
    }
    
    // Merge with new data, ensuring pendingConnection and connected wallet data are preserved
    const sessionData = {
      ...existing,
      ...data,
      timestamp: data.timestamp || Date.now(),
      // FORCE preserve pendingConnection if it exists in input
      ...(data.pendingConnection !== undefined && { pendingConnection: data.pendingConnection }),
      // ✅ CRITICAL: Preserve connected wallet data (publicKey, connected, walletType, session) if it exists
      // Only overwrite if new data explicitly provides these fields
      ...(existing?.publicKey && !data?.publicKey && { publicKey: existing.publicKey }),
      ...(existing?.connected && !data?.connected && { connected: existing.connected }),
      ...(existing?.walletType && !data?.walletType && { walletType: existing.walletType }),
      ...(existing?.session && !data?.session && { session: existing.session }),
      ...(existing?.sharedSecret && !data?.sharedSecret && { sharedSecret: existing.sharedSecret }),
    };
    
    // Store in sessionStorage
    const jsonString = JSON.stringify(sessionData);
    sessionStorage.setItem('phantom_session', jsonString);
    
    // ✅ CRITICAL: Store dappKeyPair in cookies (survives browser context switches)
    // Cookies are shared across Chrome and Phantom browser contexts
    if (sessionData.dappKeyPair?.publicKey && sessionData.dappKeyPair?.secretKey) {
      try {
        cookieUtils.setPhantomDappKeyPair(sessionData.dappKeyPair);
      } catch (cookieError) {
        console.warn('💾 [storeSessionData] ⚠️ Could not store dappKeyPair in cookie:', cookieError);
      }
    }
    
    // Backup: localStorage (may not work across browsers, but helps)
    try {
      localStorage.setItem('phantom_session_backup', jsonString);
    } catch (localError) {
      console.warn('💾 [storeSessionData] ⚠️ Could not store to localStorage:', localError);
    }
    
    // IMMEDIATE VERIFICATION
    const verifyStr = sessionStorage.getItem('phantom_session');
    const verify = verifyStr ? JSON.parse(verifyStr) : null;
    
    logWalletStep('STORAGE_STEP_2_STORED', {
      action: 'session_data_stored',
      pendingConnection: verify?.pendingConnection,
      hasDappKeyPair: !!verify?.dappKeyPair,
      hasPublicKey: !!verify?.publicKey,
    });
    
    if (data.pendingConnection === true && verify?.pendingConnection !== true) {
      console.error('❌ [storeSessionData] CRITICAL: pendingConnection was NOT stored correctly!');
      console.error('❌ Input had pendingConnection: true');
      console.error('❌ But storage has:', verify?.pendingConnection);
      
      logWalletStep('STORAGE_STEP_3_FAILED', {
        action: 'pending_connection_not_stored',
        attempted: true,
        stored: verify?.pendingConnection,
      });
      
      // Try one more time with a simpler approach
      const fallbackData = {
        dappKeyPair: data.dappKeyPair || existing.dappKeyPair,
        pendingConnection: true,
        timestamp: Date.now(),
      };
      sessionStorage.setItem('phantom_session', JSON.stringify(fallbackData));
      
      const fallbackVerify = JSON.parse(sessionStorage.getItem('phantom_session'));
    }
    
  } catch (error) {
    console.error('❌ [storeSessionData] Failed to store session data:', error);
    console.error('❌ Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
    });
  }
}

/**
 * Get session data from sessionStorage (with localStorage fallback)
 * Checks localStorage if sessionStorage is empty (handles mobile redirects)
 */
export function getSessionData() {
  if (typeof window === 'undefined') return null;
  
  try {
    // Try sessionStorage first
    let stored = sessionStorage.getItem('phantom_session');
    let source = 'sessionStorage';
    
    // If sessionStorage is empty, try localStorage backup FIRST (has full session data)
    if (!stored) {
      try {
        const localStored = localStorage.getItem('phantom_session_backup');
        if (localStored) {
          stored = localStored;
          source = 'localStorage';
        }
      } catch (e) {
        console.warn('💾 [getSessionData] Could not read localStorage backup:', e);
      }
    }
    
    // If still empty, try cookie (only has dappKeyPair, use as last resort)
    if (!stored) {
      try {
        const cookieKeypair = cookieUtils.getPhantomDappKeyPair();
        if (cookieKeypair?.publicKey && cookieKeypair?.secretKey) {
          // Reconstruct minimal session data from cookie
          const restoredData = {
            dappKeyPair: cookieKeypair,
            timestamp: Date.now(),
            restoredFromCookie: true,
          };
          
          // Store it back to sessionStorage
          try {
            sessionStorage.setItem('phantom_session', JSON.stringify(restoredData));
          } catch (e) {
            console.warn('💾 [getSessionData] Could not restore to sessionStorage:', e);
          }
          
          stored = JSON.stringify(restoredData);
          source = 'cookie';
        }
      } catch (e) {
        console.warn('💾 [getSessionData] Could not read cookie:', e);
      }
    }
    
    if (!stored) return null;
    
    const data = JSON.parse(stored);
    
    // Check if session is expired (24 hours)
    const maxAge = 24 * 60 * 60 * 1000;
    if (Date.now() - data.timestamp > maxAge) {
      sessionStorage.removeItem('phantom_session');
      try {
        localStorage.removeItem('phantom_session_backup');
      } catch (e) {}
      return null;
    }
    
    // If we got data from cookie or localStorage, restore it to sessionStorage
    if (source === 'cookie' || source === 'localStorage') {
      try {
        sessionStorage.setItem('phantom_session', stored);
      } catch (e) {
        console.warn('💾 [getSessionData] Could not restore to sessionStorage:', e);
      }
    }
    
    return data;
  } catch (error) {
    console.error('❌ [getSessionData] Failed to get session data:', error);
    return null;
  }
}

/**
 * Clear session data (both sessionStorage and localStorage)
 */
// Track if we're currently clearing to prevent duplicate calls
let isClearing = false;

export function clearSessionData() {
  if (typeof window === 'undefined') return;
  
  // Prevent duplicate calls (e.g., from React StrictMode or multiple components)
  if (isClearing) {
    return;
  }
  
  isClearing = true;
  
  try {
    sessionStorage.removeItem('phantom_session');
    sessionStorage.removeItem('phantom_public_key');
    sessionStorage.removeItem('phantom_desktop_signature');
    sessionStorage.removeItem('phantom_original_browser_url');
    
    // Clear localStorage backup
    try {
      localStorage.removeItem('phantom_session_backup');
    } catch (e) {
      console.warn('⚠️ [clearSessionData] Could not clear localStorage:', e);
    }
    
    // Clear cookie
    try {
      cookieUtils.removePhantomDappKeyPair();
    } catch (e) {
      console.warn('⚠️ [clearSessionData] Could not clear cookie:', e);
    }
    
  } catch (error) {
    console.error('❌ [clearSessionData] Failed to clear session data:', error);
  } finally {
    // Reset flag after a short delay to allow for legitimate subsequent calls
    setTimeout(() => {
      isClearing = false;
    }, 100);
  }
}

