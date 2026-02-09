/**
 * Utility functions for encrypting/decrypting creatorId in URLs
 * Uses base64 encoding with a secret key for obfuscation
 * Returns UUID-like encrypted strings
 */

const SECRET_KEY = process.env.NEXT_PUBLIC_ENCRYPTION_KEY || 'fansonchain-secret-key-2024';

/**
 * Convert string to hex
 */
function stringToHex(str) {
  let hex = '';
  for (let i = 0; i < str.length; i++) {
    const charCode = str.charCodeAt(i);
    hex += charCode.toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Convert hex to string
 */
function hexToString(hex) {
  let str = '';
  for (let i = 0; i < hex.length; i += 2) {
    str += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
  }
  return str;
}

/**
 * Encrypt creatorId to a UUID-like encrypted string
 * @param {string|number} creatorId - Creator ID to encrypt
 * @returns {string} Encrypted UUID-like string
 */
export function encryptCreatorId(creatorId) {
  if (!creatorId) return null;
  
  try {
    const idString = String(creatorId);
    const timestamp = Date.now();
    
    // Create a payload with creatorId and timestamp
    const payload = `${idString}:${timestamp}`;
    
    // Simple XOR cipher with secret key
    let encrypted = '';
    for (let i = 0; i < payload.length; i++) {
      const charCode = payload.charCodeAt(i);
      const keyChar = SECRET_KEY.charCodeAt(i % SECRET_KEY.length);
      encrypted += String.fromCharCode(charCode ^ keyChar);
    }
    
    // Convert to hex and pad to ensure we have enough characters
    let hex = stringToHex(encrypted);
    
    // Pad hex string to at least 32 characters (for UUID format)
    while (hex.length < 32) {
      hex += Math.random().toString(16).substring(2, 18);
    }
    
    // Take first 32 hex characters and format as UUID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
    const uuidHex = hex.substring(0, 32);
    return `${uuidHex.substring(0, 8)}-${uuidHex.substring(8, 12)}-${uuidHex.substring(12, 16)}-${uuidHex.substring(16, 20)}-${uuidHex.substring(20, 32)}`;
  } catch (error) {
    console.error('Error encrypting creatorId:', error);
    return null;
  }
}

/**
 * Decrypt creatorId from encrypted UUID-like string
 * @param {string} encryptedId - Encrypted UUID-like string
 * @returns {string|null} Decrypted creatorId or null if invalid
 */
export function decryptCreatorId(encryptedId) {
  if (!encryptedId) return null;
  
  try {
    // Remove hyphens to get hex string
    const hex = encryptedId.replace(/-/g, '');
    
    // Convert hex back to string
    const encrypted = hexToString(hex);
    
    // Reverse XOR cipher
    let decrypted = '';
    for (let i = 0; i < encrypted.length; i++) {
      const charCode = encrypted.charCodeAt(i);
      const keyChar = SECRET_KEY.charCodeAt(i % SECRET_KEY.length);
      decrypted += String.fromCharCode(charCode ^ keyChar);
    }
    
    // Extract creatorId from payload (format: "creatorId:timestamp")
    const parts = decrypted.split(':');
    if (parts.length === 2) {
      return parts[0]; // Return creatorId
    }
    
    return null;
  } catch (error) {
    console.error('Error decrypting creatorId:', error);
    return null;
  }
}

/**
 * Check if a string looks like an encrypted creatorId (UUID format)
 * @param {string} value - Value to check
 * @returns {boolean} True if it looks like encrypted ID
 */
export function isEncryptedCreatorId(value) {
  if (!value || typeof value !== 'string') return false;
  // Check if it matches UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}

