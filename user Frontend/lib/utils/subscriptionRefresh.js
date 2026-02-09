/**
 * Utility functions for refreshing data after subscription changes
 */

import { api } from '@/lib/api/services';

/**
 * Refresh APIs that need to be updated after a successful subscription
 * @param {number|string} creatorId - The creator ID that was subscribed to
 * @returns {Promise<void>}
 */
export async function refreshAfterSubscription(creatorId) {
  try {
    // Refresh all three APIs in parallel for better performance
    await Promise.all([
      // 1. Refresh trending content
      api.getTrendingContent().catch(err => {
        console.warn('Failed to refresh trending content:', err);
      }),
      
      // 2. Refresh fan feed with page=1 and pageSize=100
      api.getFanFeed(1, 100).catch(err => {
        console.warn('Failed to refresh fan feed:', err);
      }),
      
      // 3. Refresh subscribed creators list
      api.getSubscribedCreators().catch(err => {
        console.warn('Failed to refresh subscribed creators:', err);
      }),
    ]);
    
    console.log('✅ Successfully refreshed APIs after subscription');
  } catch (error) {
    // Log error but don't throw - subscription was successful, refresh is just a bonus
    console.error('Error refreshing APIs after subscription:', error);
  }
}

