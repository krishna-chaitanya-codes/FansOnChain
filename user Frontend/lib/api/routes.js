/**
 * ============================================
 * API ROUTES CONFIGURATION
 * ============================================
 * Centralized API endpoint definitions
 * Organized by feature and functionality
 * 
 * Usage:
 * import { API_ROUTES } from '@/lib/api/routes';
 * const url = API_ROUTES.AUTH.LOGIN;
 */

// ============================================
// API BASE URL CONFIGURATION
// ============================================
// ⚙️ CHANGE THIS FOR PRODUCTION:
// Set NEXT_PUBLIC_API_URL in your .env.local or .env.production file
// 
// Development Example:
//   NEXT_PUBLIC_API_URL=http://localhost:3002
//   or
//   NEXT_PUBLIC_API_URL=http://192.168.7.111:3000
//
// Production Example:
//   NEXT_PUBLIC_API_URL=https://api.yourdomain.com 
//
// ⚠️ IMPORTANT: 
// - Must start with NEXT_PUBLIC_ to be available in browser
// - Use HTTPS in production
// - No trailing slash
// - Defaults to http://192.168.7.111:3000 if not set (development fallback)

const BASE_URL = process.env.NEXT_PUBLIC_API_URL 
|| 'https://focapi.fansonchain.live';
  // || 'http://localhost:3002';
  // || 'http://192.168.7.111:3002';
  // || 'http://localhost:3002';
  // || 'https://testback.fansonchain.live';
/**
 * All API endpoints organized by domain
 * Dynamic routes are exported as functions
 */
export const API_ROUTES = {
  // ============================================
  // AUTHENTICATION
  // ============================================
  AUTH: {
    LOGIN: `${BASE_URL}/auth/login`,
    REGISTER: `${BASE_URL}/auth/register`,
    LOGOUT: `${BASE_URL}/auth/logout`,
    SEND_SIGNUP_OTP: `${BASE_URL}/auth/send-signup-otp`,
    VERIFY_SIGNUP_OTP: `${BASE_URL}/auth/verify-signup-otp`,
    SEND_FORGOT_PASSWORD_OTP: `${BASE_URL}/auth/send-forgot-password-otp`,
    VERIFY_FORGOT_PASSWORD_OTP: `${BASE_URL}/auth/verify-forgot-password-otp`,
    RESET_PASSWORD: `${BASE_URL}/auth/reset-password`,
  },
  // ============================================
  // USER
  // ============================================
  USER: {
    ME: `${BASE_URL}/user/me`,
    UPDATE_PROFILE: `${BASE_URL}/user/me`,
    UPDATE_WALLET_ADDRESS: `${BASE_URL}/user/wallet-address`,
    PROFILE_IMAGE_TOKEN: (userId) => userId 
      ? `${BASE_URL}/user/token/user/profileimage?userId=${userId}`
      : `${BASE_URL}/user/token/user/profileimage`,
    PROFILE_IMAGE: (userId) => userId 
      ? `${BASE_URL}/user/user/profileimage?userId=${userId}`
      : `${BASE_URL}/user/user/profileimage`,
  },
  // ============================================
  // CREATOR
  // ============================================
  CREATOR: {
    DASHBOARD: `${BASE_URL}/creator/dashboard`,
    CREATE_CONTENT: `${BASE_URL}/content`,
    CONTENT_ITEM: (contentId) => `${BASE_URL}/content/${contentId}`,
    GET_CONTENT: `${BASE_URL}/content/mine`, // Use /mine endpoint to get creator's own content (including unapproved/drafts)
    CONTENT_ANALYTICS_OVERVIEW: `${BASE_URL}/creator/content/analytics/overview`,
    CONTENT_ANALYTICS_TOP: `${BASE_URL}/creator/content/top`,
    SUBSCRIBERS: `${BASE_URL}/creator/subscribers`,
    EARNINGS_TREND: `${BASE_URL}/creator/earnings/trend`,
    SUBSCRIPTION_TIERS: `${BASE_URL}/subscription/tiers`,
    SUBSCRIPTION_TIER: (subscriptionId) => `${BASE_URL}/subscription/tiers/${subscriptionId}`,
    PUBLIC_SEARCH: `${BASE_URL}/creator/public/search`,
    PUBLIC_CONTENT: (creatorId) => `${BASE_URL}/creator/public/${creatorId}/content`,
    MY_AGENT: `${BASE_URL}/creator/my-agent`,
    REQUEST_AGENT: `${BASE_URL}/creator/request-agent`,
    SEARCH_AGENTS: `${BASE_URL}/creator/agents`,
    AGENT_NOTIFICATIONS: `${BASE_URL}/notification/agent/for-creator`,
    PAYMENT_INFO: `${BASE_URL}/transactions/payment-info`,
  },
  // ============================================
  // AGENT
  // ============================================
  AGENT: {
    PLANS_ALL: `${BASE_URL}/agent/plans/all`,
  },
  // ============================================
  // SUBSCRIPTION
  // ============================================
  SUBSCRIPTION: {
    SUBSCRIBED_CREATORS: `${BASE_URL}/subscription/subscribed-creators`,
    SUBSCRIBE: `${BASE_URL}/subscription/subscribe`,
    UNSUBSCRIBE: `${BASE_URL}/subscription/unsubscribe`,
    DELETE_SUBSCRIPTION: (creatorId) => `${BASE_URL}/subscription/subscription/${creatorId}`,
    GET_CREATOR_TIERS: (creatorId) => `${BASE_URL}/subscription/tiers/creator/${creatorId}`,
  },
  // ============================================
  // FAN
  // ============================================
  FAN: {
    TRENDING_CONTENT: `${BASE_URL}/fan/trending-content`,
    FEED: `${BASE_URL}/fan/feed`,
    SUBSCRIBED_CREATOR_FEED: (creatorId) => `${BASE_URL}/fan/feed/subscription/${creatorId}`,
    FEED_CREATOR: (creatorId) => `${BASE_URL}/fan/feed/creator/${creatorId}`,
    UPCOMING_RENEWALS: `${BASE_URL}/fan/upcoming-renewals`,
    CREATOR_PROFILE: (creatorId) => `${BASE_URL}/fan/creator-profile/${creatorId}`,
    ADD_VIEW: (postId) => `${BASE_URL}/fan/posts/${postId}/add-view`,
    TRANSACTIONS_HISTORY: `${BASE_URL}/fan/transactions/history`,
    TRANSACTIONS_STATS: `${BASE_URL}/fan/transactions/stats`,
    // Next.js API Routes (client-side)
    DISCOVER_API: "/api/fan/discover",
    SUBSCRIPTIONS_API: "/api/fan/subscriptions",
    LIVE_API: "/api/fan/live",
    MESSAGES_API: "/api/fan/messages",
    PROFILE_API: "/api/fan/profile",
  },
  // ============================================
  // FOLLOW
  // ============================================
  FOLLOW: {
    FOLLOWING: `${BASE_URL}/follow/following`,
    FOLLOW: (creatorId) => `${BASE_URL}/follow/${creatorId}`,
    UNFOLLOW: (creatorId) => `${BASE_URL}/follow/${creatorId}`, // ✅ DELETE endpoint
  },
  // ============================================
  // USER LIKES
  // ============================================
  USER_LIKES: {
    LIKE: `${BASE_URL}/user-likes/like`,
    LIKED_CONTENT_IDS: `${BASE_URL}/user-likes/liked-content-ids`,
  },
  // ============================================
  // CONTENT
  // ============================================
  CONTENT: {
    PURCHASE: (contentId) => `${BASE_URL}/content/${contentId}/purchase`,
    MEDIA_TOKEN: (contentId, type = 'media') => `${BASE_URL}/content/${contentId}/token?type=${type}`,
    MEDIA: (contentId, type = 'media') => `${BASE_URL}/content/${contentId}/media?type=${type}`,
  },
  // ============================================
  // COMMENTS
  // ============================================
  COMMENT: {
    CREATE: `${BASE_URL}/comment`,
    GET_BY_CONTENT: (contentId) => `${BASE_URL}/comment/content/${contentId}`,
    DELETE: (commentId) => `${BASE_URL}/comment/${commentId}`,
  },
  // ============================================
  // NOTIFICATIONS
  // ============================================
  NOTIFICATION: {
    GET_USER_NOTIFICATIONS: `${BASE_URL}/notification/user`,
    GET_AGENT_NOTIFICATIONS: `${BASE_URL}/notification/agent`,
    MARK_READ: (notificationId) => `${BASE_URL}/notification/mark-read/${notificationId}`,
    MARK_ALL_READ: `${BASE_URL}/notification/mark-all-read`,
    UNREAD_COUNT: `${BASE_URL}/notification/unread-count`,
  },
  // ============================================
  // TRANSACTIONS
  // ============================================
  TRANSACTIONS: {
    PAYMENT_INFO: `${BASE_URL}/transactions/payment-info`,
    CONFIRM_PAYMENT: `${BASE_URL}/transactions/confirm-payment`,
    PAYMENT_STATUS: (paymentId) => `${BASE_URL}/transactions/payment-status/${paymentId}`,
    WEBHOOK: `${BASE_URL}/transactions/webhook`, // Backend webhook endpoint
    // Solana Pay Transaction Request API endpoints (Public - no auth required)
    SOLANA_COMMISSION_TX: `${BASE_URL}/transactions/solana/commission-tx`,
    SOLANA_VERIFY: `${BASE_URL}/transactions/solana/verify`,
    SOLANA_VERIFY_AND_PROCESS: `${BASE_URL}/transactions/solana/verify-and-process`, // Verify and process payment (requires auth)
    SOLANA_TRANSACTION: `${BASE_URL}/transactions/solana/transaction`,
    SOLANA_STATUS: (reference) => `${BASE_URL}/transactions/solana/status?reference=${reference}`, // Poll transaction status by reference (public, no auth)
    GENERATE_QR: `${BASE_URL}/transactions/generate-qr`, // New endpoint for QR generation
  },
  // ============================================
  // WEBHOOKS
  // ============================================
  WEBHOOKS: {
    HELIUS: '/api/webhooks/helius', // Frontend webhook endpoint (receives from Helius)
  },
  // ============================================
  // KYC
  // ============================================
  KYC: {
    START_KYC: (email, country) => `${BASE_URL}/kyc/start-kyc?country=${country}&email=${encodeURIComponent(email)}`,
    STATUS: (reference) => `${BASE_URL}/kyc/status?reference=${reference}`,
    STORE_DATA: `${BASE_URL}/kyc/store-data`,
    STORED_DATA: (reference) => `${BASE_URL}/kyc/stored-data?reference=${reference}`,
  },
  // ============================================
  // ADMIN - TOKENS
  // ============================================
  ADMIN: {
    TOKENS: {
      ACTIVE: `${BASE_URL}/admin/tokens/active`,
      ALL: `${BASE_URL}/admin/tokens`,
      BY_ID: (id) => `${BASE_URL}/admin/tokens/${id}`,
    },
  },
  // ============================================
  // HOMEPAGE
  // ============================================
  HOMEPAGE: {
    CONTENT: `${BASE_URL}/homepage/content`,
  },
  // ============================================
  // CONTACT
  // ============================================
  CONTACT: {
    SEND_MESSAGE: `${BASE_URL}/api/contact`,
  },
};

/**
 * Export base URL for custom endpoint building
 */
export const BASE_API_URL = BASE_URL;

/**
 * Export environment check helpers
 */
export const isProduction = process.env.NODE_ENV === 'production';
export const isDevelopment = process.env.NODE_ENV === 'development';
