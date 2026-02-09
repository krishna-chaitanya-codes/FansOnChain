/**
 * Helius Webhook API Utilities
 * 
 * Use Helius API to dynamically manage webhook addresses
 * This allows adding/removing wallet addresses from webhook monitoring
 * without manually updating in Helius dashboard
 */

const HELIUS_API_KEY = process.env.NEXT_PUBLIC_HELIUS_API_KEY || process.env.HELIUS_API_KEY;
const HELIUS_API_URL = 'https://api.helius.xyz/v0';

/**
 * Get webhook details
 * @param {string} webhookId - Helius webhook ID
 * @returns {Promise} Webhook details
 */
export async function getHeliusWebhook(webhookId) {
  if (!HELIUS_API_KEY) {
    throw new Error('Helius API key not configured');
  }

  const response = await fetch(`${HELIUS_API_URL}/webhooks/${webhookId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to get webhook: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Update webhook addresses
 * Adds new addresses to existing webhook monitoring
 * @param {string} webhookId - Helius webhook ID
 * @param {string[]} addresses - Array of wallet addresses to add
 * @returns {Promise} Updated webhook details
 */
export async function addAddressesToHeliusWebhook(webhookId, addresses) {
  if (!HELIUS_API_KEY) {
    throw new Error('Helius API key not configured');
  }

  if (!addresses || addresses.length === 0) {
    throw new Error('No addresses provided');
  }

  // Get current webhook config
  const currentWebhook = await getHeliusWebhook(webhookId);
  
  // Merge new addresses with existing ones
  const existingAddresses = currentWebhook.accountAddresses || [];
  const newAddresses = addresses.filter(addr => !existingAddresses.includes(addr));
  
  if (newAddresses.length === 0) {
    console.log('All addresses already monitored');
    return currentWebhook;
  }

  const allAddresses = [...existingAddresses, ...newAddresses];

  // Update webhook
  const response = await fetch(`${HELIUS_API_URL}/webhooks/${webhookId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...currentWebhook,
      accountAddresses: allAddresses,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to update webhook: ${errorText}`);
  }

  console.log(`✅ Added ${newAddresses.length} addresses to webhook monitoring`);
  return response.json();
}

/**
 * Remove addresses from webhook monitoring
 * @param {string} webhookId - Helius webhook ID
 * @param {string[]} addresses - Array of wallet addresses to remove
 * @returns {Promise} Updated webhook details
 */
export async function removeAddressesFromHeliusWebhook(webhookId, addresses) {
  if (!HELIUS_API_KEY) {
    throw new Error('Helius API key not configured');
  }

  // Get current webhook config
  const currentWebhook = await getHeliusWebhook(webhookId);
  
  // Remove addresses
  const existingAddresses = currentWebhook.accountAddresses || [];
  const updatedAddresses = existingAddresses.filter(addr => !addresses.includes(addr));

  // Update webhook
  const response = await fetch(`${HELIUS_API_URL}/webhooks/${webhookId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...currentWebhook,
      accountAddresses: updatedAddresses,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to update webhook: ${errorText}`);
  }

  console.log(`✅ Removed ${addresses.length} addresses from webhook monitoring`);
  return response.json();
}


