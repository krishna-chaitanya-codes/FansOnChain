/**
 * ============================================
 * API SERVICES
 * ============================================
 * Centralized API service functions using axios
 * All HTTP requests go through these functions
 *
 * Usage:
 * import { api } from '@/api/services';
 * const response = await api.login({ email, password });
 */

import axios from "axios";
import { API_ROUTES } from "./routes";
import { logger } from "../utils/logger";

/**
 * Get authentication headers from session storage
 * @returns {Object} Headers object with Authorization token
 */
const getAuthHeaders = () => {
  if (typeof window === "undefined") return {};

  const token = sessionStorage.getItem("token");
  
  if (!token) {
    logger.warn('⚠️ No authentication token found in sessionStorage');
  } else {
    logger.info('🔑 Token found:', token.substring(0, 20) + '...');
  }
  
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Generic API caller with error handling
 * @param {string} method - HTTP method (get, post, put, delete, patch)
 * @param {string} url - API endpoint URL
 * @param {Object|null} data - Request body data
 * @param {Object|null} params - URL query parameters
 * @param {Object|null} customHeaders - Additional custom headers
 * @param {boolean} skipAuth - Skip adding auth headers (for login/signup)
 * @returns {Promise} Axios response promise
 */
const apiCall = async (
  method,
  url,
  data = null,
  params = null,
  customHeaders = {},
  skipAuth = false
) => {
  try {
    const shouldSkipAuth =
      skipAuth || 
      url.includes('/login') || 
      url.includes('/signup') || 
      url.includes('/send-signup-otp') || 
      url.includes('/verify-signup-otp') ||
      url.includes('/send-forgot-password-otp') ||
      url.includes('/verify-forgot-password-otp') ||
      url.includes('/reset-password');

    const config = {
      method,
      url,
      headers: {
        'Content-Type': 'application/json',
        ...(shouldSkipAuth ? {} : getAuthHeaders()),
        ...customHeaders,
      },
      ...(data && { data }),
      ...(params && { params }),
      timeout: 30000, // 30 second timeout
    };

    logger.info('🚀 Making API request:', {
      method: method.toUpperCase(),
      url,
      params,
      data,
      headers: config.headers,
      skipAuth: shouldSkipAuth
    });

    const response = await axios(config);
    logger.info("✅ API Response:", response);
    return response;
  } catch (error) {
    // Log the full error for debugging
    logger.error('🔴 Full error object:', error);
    logger.error('🔴 Error response:', error.response);
    logger.error('🔴 Error message:', error.message);
    logger.error('🔴 Request config:', {
      method,
      url,
      params,
      data
    });
    
    // Enhanced error logging
    const errorDetails = {
      method: method.toUpperCase(),
      url,
      status: error.response?.status,
      statusText: error.response?.statusText,
      // Backend returns { error: "..." }, not { message: "..." }
      message:
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message,
      data: error.response?.data,
    };

    logger.error(
      `❌ API ${method.toUpperCase()} ${url} failed:`,
      errorDetails
    );

    // Re-throw with enhanced error object
    throw {
      ...error,
      apiError: errorDetails,
    };
  }
};

/**
 * Helper function: Makes API call and extracts data
 * This is the preferred way to make API calls - returns response.data directly
 *
 * @param {string} method - HTTP method
 * @param {string} url - API endpoint URL
 * @param {Object|null} data - Request body data
 * @param {Object|null} params - URL query parameters
 * @param {Object|null} customHeaders - Additional headers
 * @param {boolean} skipAuth - Skip adding auth headers
 * @returns {Promise} Response data (not full Axios response)
 */
const apiData = async (
  method,
  url,
  data = null,
  params = null,
  customHeaders = {},
  skipAuth = false
) => {
  const response = await apiCall(
    method,
    url,
    data,
    params,
    customHeaders,
    skipAuth
  );
  return response.data;
};

/**
 * Save authentication token and user role to sessionStorage
 * @param {string} token - Authentication token
 * @param {string} userRole - User role (e.g., "agent", "admin", "superadmin")
 */
const saveToken = (token, userRole) => {
  if (typeof window !== "undefined") {
    sessionStorage.setItem("token", token);
    sessionStorage.setItem("userRole", userRole);
    logger.info(`🔐 Token saved for role: ${userRole}`);
  }
};

/**
 * Get user role from sessionStorage
 * @returns {string|null} User role or null
 */
const getUserRole = () => {
  if (typeof window !== "undefined") {
    return sessionStorage.getItem("userRole");
  }
  return null;
};

/**
 * Get login type from sessionStorage (deprecated - use getUserRole instead)
 * @returns {string|null} User role or null
 * @deprecated Use getUserRole instead
 */
const getLoginType = () => {
  return getUserRole();
};

/**
 * Clear authentication data from sessionStorage
 */
const clearAuth = () => {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("userRole");
    // Also remove old LoginType for backward compatibility
    sessionStorage.removeItem("LoginType");
    logger.info("🚪 Authentication cleared");
  }
};

/**
 * ============================================
 * EXPORTED API SERVICE OBJECT
 * ============================================
 *
 * NOTE: All API functions return response.data directly (not the full Axios response).
 * This provides a consistent interface across all endpoints.
 *
 * If you need the full response object (status, headers, etc.), use apiCall directly.
 */
export const api = {
  // ============================================
  // AUTHENTICATION
  // ============================================

  /**
   * User login
   * @param {Object} data - { email, password }
   */
  login: (data) => apiData("post", API_ROUTES.AUTH.LOGIN, data),

  /**
   * User signup
   * @param {Object} data - { email, password, name, ... }
   */
  signup: (data) => apiData("post", API_ROUTES.AUTH.SIGNUP, data),

  /**
   * Send signup OTP
   * @param {Object} data - { email }
   */
  sendSignupOtp: (data) => apiData("post", API_ROUTES.AUTH.SEND_SIGNUP_OTP, data, null, {}, true),

  /**
   * Verify signup OTP
   * @param {Object} data - { email, code, otpType: "signup" }
   */
  verifySignupOtp: (data) => apiData("post", API_ROUTES.AUTH.VERIFY_SIGNUP_OTP, data, null, {}, true),

  /**
   * Send forgot password OTP
   * @param {Object} data - { email }
   */
  sendForgotPasswordOtp: (data) => apiData("post", API_ROUTES.AUTH.SEND_FORGOT_PASSWORD_OTP, data, null, {}, true),

  /**
   * Verify forgot password OTP
   * @param {Object} data - { email, code, otpType: "forgot_password" }
   */
  verifyForgotPasswordOtp: (data) => apiData("post", API_ROUTES.AUTH.VERIFY_FORGOT_PASSWORD_OTP, data, null, {}, true),

  /**
   * Reset password using reset token
   * @param {Object} data - { email, resetToken, newPassword, confirmPassword }
   */
  resetPassword: (data) => apiData("post", API_ROUTES.AUTH.RESET_PASSWORD, data, null, {}, true),

  /**
   * User logout
   */
  logout: () => apiData("post", API_ROUTES.AUTH.LOGOUT),

  // ============================================
  // ACCOUNTS MANAGEMENT
  // ============================================

  /**
   * Add a new trading account
   * @param {Object} data - Account details
   */
  addAccount: (data) => apiData("post", API_ROUTES.ACCOUNTS.ADD_ACCOUNT, data),

  /**
   * Add a tip account
   * @param {Object} data - Tip account details
   */
  addTipAccount: (data) =>
    apiData("post", API_ROUTES.ACCOUNTS.ADD_TIP_ACCOUNT, data),

  /**
   * Get all accounts
   */
  getAccounts: () => apiData("get", API_ROUTES.ACCOUNTS.GET_ACCOUNTS),

  /**
   * Get all tip accounts
   */
  getTipAccounts: () => apiData("get", API_ROUTES.ACCOUNTS.GET_TIP_ACCOUNTS),

  /**
   * Update account
   * @param {string} id - Account ID
   * @param {Object} data - Updated account data
   */
  updateAccount: (id, data) =>
    apiData("put", API_ROUTES.ACCOUNTS.UPDATE_ACCOUNT(id), data),

  /**
   * Delete account
   * @param {string} id - Account ID
   */
  deleteAccount: (id) =>
    apiData("delete", API_ROUTES.ACCOUNTS.DELETE_ACCOUNT(id)),

  // ============================================
  // BOTS & AGENTS
  // ============================================

  /**
   * Add ratio bot
   * @param {Object} data - Bot configuration
   */
  addRatiobot: (data) => apiData("post", API_ROUTES.BOTS.ADD_RATIO_BOT, data),

  /**
   * Add DEX ratio bot
   * @param {Object} data - Bot configuration
   */
  addDexRatiobot: (data) =>
    apiData("post", API_ROUTES.BOTS.ADD_DEX_RATIO_BOT, data),

  /**
   * Add spread ratio bot
   * @param {Object} data - Bot configuration
   */
  addSpreadRatiobot: (data) =>
    apiData("post", API_ROUTES.BOTS.ADD_SPREAD_RATIO_BOT, data),

  /**
   * Add OCO Grid bot
   * @param {Object} data - Bot configuration
   */
  addOCOGridbot: (data) =>
    apiData("post", API_ROUTES.BOTS.ADD_OCO_GRID_BOT, data),

  /**
   * Get all bots
   */
  getBots: () => apiData("get", API_ROUTES.BOTS.GET_BOTS),

  /**
   * Get spread bots
   */
  getSpreadBots: () => apiData("get", API_ROUTES.BOTS.GET_SPREAD_BOTS),

  /**
   * Get OCO Grid bots with filters
   * @param {string|Array} tradeType - Trade type filter (can be array)
   * @param {string} botStatus - Bot status filter
   */
  getOCOGridBots: async (tradeType, botStatus) => {
    try {
      // Build params object only with provided values
      const params = {};
      if (tradeType !== null && tradeType !== undefined) {
        params.Trade_type = tradeType;
      }
      if (botStatus !== null && botStatus !== undefined) {
        params.Bot_status = botStatus;
      }
      
      console.log('🔍 Fetching OCO Grid Bots with params:', params);
      
      const response = await apiData("get", API_ROUTES.BOTS.GET_OCO_GRID_BOTS, null, params);
      
      console.log('✅ OCO Grid Bots response:', response);
      
      // Return bots array if it exists, otherwise return the response as-is
      return response?.bots || response;
    } catch (error) {
      console.error('❌ Error in getOCOGridBots:', error);
      throw error;
    }
  },

  /**
   * Get OCO Grid Orders with Order IDs
   * @returns {Promise} - OCO Grid orders data
   */
  getOCOGridOrders: () => apiData("get", API_ROUTES.BOTS.GET_OCO_GRID_ORDERS),

  /**
   * Get filtered spread bots
   * @param {string} botType - Bot type
   * @param {string} botStatus - Bot status
   */
  getFilteredSpreadBots: async (botType, botStatus) => {
    const response = await apiCall(
      "post",
      API_ROUTES.BOTS.GET_FILTERED_SPREAD_BOTS,
      {
        Bot_type: botType,
        Bot_status: botStatus,
      }
    );
    return response.data;
  },

  /**
   * Get filtered spread bots by name
   * @param {string} botName - Bot name to filter
   */
  getFilteredSpreadBotsByName: async (botName) => {
    const response = await apiCall(
      "post",
      API_ROUTES.BOTS.GET_FILTERED_SPREAD_BOTS_BY_NAME,
      {
        Bot_name: botName,
      }
    );
    return response.data;
  },

  /**
   * Cancel a bot
   * @param {string} id - Bot ID
   */
  cancelBot: (id) => apiData("delete", API_ROUTES.BOTS.CANCEL_BOT(id)),

  /**
   * Cancel bot (POST method)
   * @param {Object} data - Bot cancellation data { bot_name, Token_A, Token_B, Bot_type }
   */
  cancelBotPost: (data) => apiData("post", API_ROUTES.BOTS.CANCEL_BOT_POST, data),

  /**
   * Cancel spread bot
   * @param {Object} data - Bot cancellation data
   */
  cancelSpreadBot: (data) =>
    apiData("post", API_ROUTES.BOTS.CANCEL_SPREAD_BOT, data),

  /**
   * Activate/edit bot
   * @param {Object} data - Bot activation data
   */
  activateBot: (data) => apiData("post", API_ROUTES.BOTS.ACTIVATE_BOT, data),

  // ============================================
  // TRANSACTIONS
  // ============================================

  /**
   * Get all transactions
   */
  getTransactions: () => apiData("get", API_ROUTES.TRANSACTIONS.GET_ALL),

  /**
   * Get CEX transactions
   */
  getCexTransactions: () => apiData("get", API_ROUTES.TRANSACTIONS.GET_CEX),

  /**
   * Get Binance ratio transactions
   */
  getBinanceRatioTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BINANCE_RATIO),

  /**
   * Get filtered ratio transactions
   * @param {string} botName - Bot name filter
   */
  getFilteredRatioTransactions: async (botName) => {
    const response = await apiCall(
      "post",
      API_ROUTES.TRANSACTIONS.GET_FILTERED_RATIO,
      {
        Bot_name: botName,
      }
    );
    return response.data;
  },

  /**
   * Get transactions for a specific bot
   * @param {string} botId - Bot ID
   */
  getBotTransactions: (botId) =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BOT_TRANSACTIONS(botId)),

  /**
   * Get selling HFT transactions (USDM)
   */
  getSellingHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_SELLING_HFT),

  /**
   * Get buying HFT transactions (USDM)
   */
  getBuyingHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BUYING_HFT),

  /**
   * Get selling Spot HFT transactions
   */
  getSellingSpotHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_SELLING_SPOT_HFT),

  /**
   * Get buying Spot HFT transactions
   */
  getBuyingSpotHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BUYING_SPOT_HFT),

  /**
   * Get selling CoinM HFT transactions
   */
  getSellingCoinMHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_SELLING_COINM_HFT),

  /**
   * Get buying CoinM HFT transactions
   */
  getBuyingCoinMHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BUYING_COINM_HFT),

  /**
   * Get selling Mean Spread transactions
   */
  getSellingMeanSpreadTransactions: async () => {
    const response = await apiCall(
      "get",
      API_ROUTES.TRANSACTIONS.GET_SELLING_MEAN_SPREAD
    );
    return response.data;
  },

  /**
   * Get buying Mean Spread transactions
   */
  getBuyingMeanSpreadTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BUYING_MEAN_SPREAD),

  /**
   * Get Bybit transactions (all variants available in routes)
   */
  getBybitLinearTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BYBIT_FUT_LINEAR),
  getBybitSpotTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BYBIT_SPOT),
  getBybitInverseTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BYBIT_FUT_INVERSE),

  // ============================================
  // ORDER BOOKS
  // ============================================

  /**
   * Get selling HFT orders (USDM)
   */
  getSellingHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_SELLING_HFT),

  /**
   * Get buying HFT orders (USDM)
   */
  getBuyingHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_BUYING_HFT),

  /**
   * Get Spot HFT orders
   */
  getSellingSpotHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_SELLING_SPOT_HFT),
  getBuyingSpotHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_BUYING_SPOT_HFT),

  /**
   * Get CoinM HFT orders
   */
  getSellingCoinMHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_SELLING_COINM_HFT),
  getBuyingCoinMHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_BUYING_COINM_HFT),

  /**
   * Get ratio orders
   */
  getRatioOrders: () => apiData("get", API_ROUTES.ORDER_BOOKS.GET_RATIO_ORDERS),
  getCoinMRatioOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_COINM_RATIO_ORDERS),
  getSpotRatioOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_SPOT_RATIO_ORDERS),

  // ============================================
  // SYMBOLS & MARKETS
  // ============================================

  /**
   * Get Binance spot symbols
   */
  getBinanceSpotSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BINANCE_SPOT),

  /**
   * Get Binance USDM symbols
   */
  getBinanceUSDMSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BINANCE_USDM),

  /**
   * Alias for getBinanceUSDMSymbols (for backward compatibility)
   */
  getBinanceUsdMSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BINANCE_USDM),

  /**
   * Get Binance CoinM symbols
   */
  getBinanceCoinMSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BINANCE_COINM),
  /**
   * Get Asterdex Fut symbols
   */
  getAsterdexFutSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_ASTERDEX_FUT),
  /**
   * Get Bybit symbols
   */
  getBybitSpotSymbols: () => apiData("get", API_ROUTES.SYMBOLS.GET_BYBIT_SPOT),
  getBybitLinearSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BYBIT_LINEAR),
  getBybitInverseSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BYBIT_INVERSE),

  /**
   * Get Deribit symbols
   * @param {string} currency - Currency filter
   */
  getDeribitSymbols: (currency) =>
    apiData("post", API_ROUTES.SYMBOLS.GET_DERIBIT_SYMBOLS, { currency }),

  /**
   * Get Deribit currencies
   */
  getDeribitCurrencies: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_DERIBIT_CURRENCIES),

  /**
   * Get Hyperliquid symbols
   * @param {string} type - 'perp' or 'spot'
   */
  getHyperLiqSymbols: (type) =>
    apiData("get", API_ROUTES.SYMBOLS.GET_HYPERLIQUID_SYMBOLS(type)),

  /**
   * Get Gate.io spot symbols
   */
  getGateSpotSymbols: () => apiData("get", API_ROUTES.SYMBOLS.GET_GATE_SPOT),

  /**
   * Get Gate.io futures symbols
   */
  getGateFutSymbols: () => apiData("get", API_ROUTES.SYMBOLS.GET_GATE_FUT),

  // ============================================
  // DASHBOARD & ANALYTICS
  // ============================================

  /**
   * Get dashboard data
   */
  getDashboard: () => apiData("get", API_ROUTES.DASHBOARD.GET_DASHBOARD),

  /**
   * Get chart data (stock prices)
   */
  getChartData: () => apiData("get", API_ROUTES.DASHBOARD.GET_CHART_DATA),

  /**
   * Get scanning logs
   */
  getScanningLogs: () => apiData("get", API_ROUTES.DASHBOARD.GET_SCANNING_LOGS),

  /**
   * Get portfolio data
   */
  getPortfolio: () => apiData("get", API_ROUTES.DASHBOARD.GET_PORTFOLIO),

  /**
   * Get active volume 2PM data
   */
  getActiveVolume2PM: () =>
    apiData("get", API_ROUTES.DASHBOARD.GET_ACTIVE_VOLUME_2PM),
  getActiveVolume2PMTotal: () =>
    apiData("get", API_ROUTES.DASHBOARD.GET_ACTIVE_VOLUME_2PM_TOTAL),

  // ============================================
  // REPORTS
  // ============================================

  getVolumeReportTotal: () =>
    apiData("get", API_ROUTES.REPORTS.GET_VOLUME_REPORT_TOTAL),
  getVolumeReportByTimeTotal: () =>
    apiData("get", API_ROUTES.REPORTS.GET_VOLUME_REPORT_BY_TIME_TOTAL),

  // ============================================
  // UTILITIES
  // ============================================

  /**
   * Get current price for a symbol
   * @param {string} symbol - Trading symbol
   * @param {string} priceSource - Price source (exchange)
   */
  getCurrentPrice: (symbol, priceSource) =>
    apiData("post", API_ROUTES.UTILS.GET_PRICE, { symbol, priceSource }),

  /**
   * Get bot configuration
   * @param {string} botName - Bot name
   */
  getBotConfig: (botName) =>
    apiData("post", API_ROUTES.UTILS.GET_BOT_CONFIG, { Bot_name: botName }),

  /**
   * Update spread quantities
   * @param {Object} data - Quantity update data
   */
  updateSpreadQuantities: (data) =>
    apiData("post", API_ROUTES.UTILS.UPDATE_SPREAD_QUANTITIES, data),

  /**
   * Update threshold
   * @param {Object} data - Threshold data
   */
  updateThreshold: (data) =>
    apiData("post", API_ROUTES.UTILS.UPDATE_THRESHOLD, data),

  // ============================================
  // ALERTS
  // ============================================

  /**
   * Add alert
   * @param {Object} data - Alert configuration
   */
  addAlert: (data) => apiData("post", API_ROUTES.ALERTS.ADD_ALERT, data),

  /**
   * Get all alerts
   */
  getAlerts: () => apiData("get", API_ROUTES.ALERTS.GET_ALERTS),

  // ============================================
  // AGENT PLANS
  // ============================================

  /**
   * Get plans created by the authenticated agent
   */
  getAgentPlans: () => apiData("get", API_ROUTES.AGENT_PLANS.GET_MY),

  /**
   * Create a new agent plan
   * @param {Object} data - Plan payload
   */
  createAgentPlan: (data) => apiData("post", API_ROUTES.AGENT_PLANS.CREATE, data),

  /**
   * Update an existing agent plan
   * @param {string|number} id - Plan ID
   * @param {Object} data - Fields to update
   */
  updateAgentPlan: (id, data) =>
    apiData("patch", API_ROUTES.AGENT_PLANS.UPDATE(id), data),

  /**
   * Delete (deactivate) an agent plan
   * @param {string|number} id - Plan ID
   */
  deleteAgentPlan: (id) =>
    apiData("delete", API_ROUTES.AGENT_PLANS.DELETE(id)),

  // ============================================
  // AGENT CREATORS
  // ============================================

  /**
   * Get all creators under the authenticated agent (approved contracts)
   */
  getMyCreators: () => apiData("get", API_ROUTES.AGENT_CREATORS.GET_MY_CREATORS),

  /**
   * Get all pending creator requests waiting for agent approval
   */
  getPendingRequests: () => apiData("get", API_ROUTES.AGENT_CREATORS.GET_PENDING_REQUESTS),

  /**
   * Agent approves a creator request
   * @param {string|number} contractId - Contract ID
   */
  approveCreator: (contractId) =>
    apiData("patch", API_ROUTES.AGENT_CREATORS.APPROVE_CREATOR(contractId)),

  // ============================================
  // DEX (Decentralized Exchange)
  // ============================================

  /**
   * Add DEX configuration
   * @param {Object} data - DEX config
   */
  addDex: (data) => apiData("post", API_ROUTES.DEX.ADD_DEX, data),

  /**
   * Get DEX token pairs
   */
  getDexPairs: () => apiData("get", API_ROUTES.DEX.GET_PAIRS),

  /**
   * Get DEX pairs from external service (with auto-login)
   * @returns {Promise} DEX pairs data
   */
  getDexPairsExternal: async () => {
    try {
      // Auto-login to external DEX service
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      });

      const token = loginRes.data.accessToken;

      // Fetch DEX pairs with token
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_PAIRS, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return res.data;
    } catch (error) {
      console.error("❌ External DEX API failed:", error.message);
      throw error;
    }
  },

  /**
   * Get wallet from external DEX service
   * @returns {Promise} Wallet data
   */
  getDexWallet: async () => {
    try {
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      });

      const token = loginRes.data.accessToken;
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_WALLET, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return res.data;
    } catch (error) {
      console.error("❌ External DEX Wallet API failed:", error.message);
      throw error;
    }
  },

  /**
   * Get DEX pairs (alias for getDexPairsExternal for backward compatibility)
   * @returns {Promise} Pairs data with dex_Del array
   */
  getPairs: async () => {
    try {
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      }, {
        timeout: 5000, // 5 second timeout
      });

      const token = loginRes.data.accessToken;
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_PAIRS, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 5000, // 5 second timeout
      });

      return res.data;
    } catch (error) {
      // Silently handle network errors - return empty structure instead of throwing
      // This allows Promise.allSettled to work gracefully without logging errors
      // The component already handles empty pairs array correctly
      if (process.env.NODE_ENV === 'development') {
        // Only show warning in dev, not error
        console.warn("⚠️ getPairs unavailable (using empty pairs):", error.message || 'Network error');
      }
      return { dex_Del: [] };
    }
  },

  /**
   * Get wallet ledger from external DEX service
   * @returns {Promise} Wallet ledger data with wallets array
   */
  getWalletLedger: async () => {
    try {
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      }, {
        timeout: 5000, // 5 second timeout
      });

      const token = loginRes.data.accessToken;
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_WALLET, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 5000, // 5 second timeout
      });

      return res.data;
    } catch (error) {
      // Silently handle network errors - return empty structure instead of throwing
      if (process.env.NODE_ENV === 'development') {
        console.warn("⚠️ getWalletLedger unavailable (using empty wallets):", error.message || 'Network error');
      }
      return { wallets: [] };
    }
  },

  /**
   * Get multi-wallet ledger from external DEX service
   * @returns {Promise} Multi-wallet ledger data with walletgroup array
   */
  getMultiWalletLedger: async () => {
    try {
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      }, {
        timeout: 5000, // 5 second timeout
      });

      const token = loginRes.data.accessToken;
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_MULTI_WALLET, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 5000, // 5 second timeout
      });

      return res.data;
    } catch (error) {
      // Silently handle network errors - return empty structure instead of throwing
      if (process.env.NODE_ENV === 'development') {
        console.warn("⚠️ getMultiWalletLedger unavailable (using empty wallet groups):", error.message || 'Network error');
      }
      return { walletgroup: [] };
    }
  },

  // ============================================
  // AGENT RELATIONSHIPS (NEW SIMPLIFIED API)
  // ============================================

  /**
   * Get agent overview statistics
   * @returns {Promise} {activeCreatorsCount, pendingCreatorsCount, totalCommissionEarned, currency}
   */
  getAgentOverview: () => apiData("get", API_ROUTES.AGENT_RELATIONSHIPS.GET_OVERVIEW),

  /**
   * Get agent's referral link and code
   * @returns {Promise} {referralCode, referralLink}
   */
  getAgentReferralLink: () => apiData("get", API_ROUTES.AGENT_RELATIONSHIPS.GET_REFERRAL_LINK),

  /**
   * Get pending creators (both referral signups and manual requests)
   * @returns {Promise} Array of pending relationships
   */
  getAgentPendingCreators: () => apiData("get", API_ROUTES.AGENT_RELATIONSHIPS.GET_PENDING_CREATORS),

  /**
   * Get agent notifications
   * @returns {Promise} Array of notifications
   */
  getAgentNotifications: () => apiData("get", API_ROUTES.AGENT_RELATIONSHIPS.GET_NOTIFICATIONS),

  /**
   * Get active creators under agent
   * @returns {Promise} Array of active relationships
   */
  getAgentCreators: () => apiData("get", API_ROUTES.AGENT_RELATIONSHIPS.GET_MY_CREATORS),

  /**
   * Set terms for a creator (for referral signups)
   * @param {string} creatorId - Creator user ID
   * @param {Object} terms - {commissionPercent: number, lockPeriodMonths: number}
   * @returns {Promise} Updated relationship
   */
  setCreatorTerms: (creatorId, terms) => 
    apiData("post", API_ROUTES.AGENT_RELATIONSHIPS.SET_CREATOR_TERMS(creatorId), terms),

  /**
   * Approve creator request (for manual requests)
   * @param {string} relationshipId - Relationship ID
   * @param {boolean} acceptProposal - Whether to accept creator's proposed terms
   * @param {Object} customTerms - Optional custom terms if not accepting proposal
   * @returns {Promise} Updated relationship
   */
  approveCreatorRequest: (relationshipId, acceptProposal = true, customTerms = null) => 
    apiData("patch", API_ROUTES.AGENT_RELATIONSHIPS.APPROVE_CREATOR_REQUEST(relationshipId), {
      acceptProposal,
      customTerms
    }),

  /**
   * Reject creator request
   * @param {string} relationshipId - Relationship ID
   * @returns {Promise} Success message
   */
  rejectCreatorRequest: (relationshipId) => 
    apiData("patch", API_ROUTES.AGENT_RELATIONSHIPS.REJECT_CREATOR_REQUEST(relationshipId)),

  /**
   * Search for agents (creator endpoint)
   * @param {string} searchTerm - Search term
   * @returns {Promise} Array of agents
   */
  searchAgents: (searchTerm) => 
    apiData("get", API_ROUTES.AGENT_RELATIONSHIPS.SEARCH_AGENTS, null, { search: searchTerm }),

  /**
   * Request to join agent (creator endpoint)
   * @param {Object} data - {agentIdentifier, proposedCommissionPercent, proposedLockPeriodMonths}
   * @returns {Promise} Created relationship
   */
  requestAgent: (data) => 
    apiData("post", API_ROUTES.AGENT_RELATIONSHIPS.REQUEST_AGENT, data),

  /**
   * Get creator's current agent
   * @returns {Promise} Active relationship or null
   */
  getCreatorAgent: () => 
    apiData("get", API_ROUTES.AGENT_RELATIONSHIPS.GET_MY_AGENT),

  /**
   * Leave current agent (creator endpoint)
   * @returns {Promise} Success message
   */
  leaveAgent: () => 
    apiData("post", API_ROUTES.AGENT_RELATIONSHIPS.LEAVE_AGENT),

  // ============================================
  // CREATOR ANALYTICS (For Agent View)
  // ============================================

  /**
   * Get creator dashboard summary
   * @param {string} creatorId - Creator user ID
   * @returns {Promise} Dashboard metrics
   */
  getCreatorDashboard: (creatorId) =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_DASHBOARD(creatorId)),

  /**
   * Get creator content list
   * @param {string} creatorId - Creator user ID
   * @returns {Promise} Array of content
   */
  getCreatorContent: (creatorId) =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_CONTENT(creatorId)),

  /**
   * Get creator content analytics
   * @param {string} creatorId - Creator user ID
   * @returns {Promise} Content analytics overview
   */
  getCreatorContentAnalytics: (creatorId) =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_CONTENT_ANALYTICS(creatorId)),

  /**
   * Get creator top content
   * @param {string} creatorId - Creator user ID
   * @returns {Promise} Top content by various metrics
   */
  getCreatorTopContent: (creatorId) =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_TOP_CONTENT(creatorId)),

  /**
   * Get creator earnings summary
   * @param {string} creatorId - Creator user ID
   * @returns {Promise} Earnings summary
   */
  getCreatorEarningsSummary: (creatorId) =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_EARNINGS_SUMMARY(creatorId)),

  /**
   * Get creator earnings trend
   * @param {string} creatorId - Creator user ID
   * @param {string} period - 'weekly', 'monthly', or 'yearly'
   * @returns {Promise} Earnings trend data
   */
  getCreatorEarningsTrend: (creatorId, period = 'monthly') =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_EARNINGS_TREND(creatorId, period)),

  /**
   * Get creator earnings history
   * @param {string} creatorId - Creator user ID
   * @param {number} page - Page number
   * @param {number} pageSize - Items per page
   * @returns {Promise} Paginated earnings history
   */
  getCreatorEarningsHistory: (creatorId, page = 1, pageSize = 20) =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_EARNINGS_HISTORY(creatorId, page, pageSize)),

  /**
   * Get creator subscribers
   * @param {string} creatorId - Creator user ID
   * @param {number} page - Page number
   * @param {number} pageSize - Items per page
   * @returns {Promise} Paginated subscribers list
   */
  getCreatorSubscribers: (creatorId, page = 1, pageSize = 20) =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_SUBSCRIBERS(creatorId, page, pageSize)),

  /**
   * Get creator subscriber trend
   * @param {string} creatorId - Creator user ID
   * @param {string} period - 'weekly', 'monthly', or 'yearly'
   * @returns {Promise} Subscriber trend data
   */
  getCreatorSubscriberTrend: (creatorId, period = 'monthly') =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_SUBSCRIBER_TREND(creatorId, period)),

  /**
   * Get creator fans (subscribed users)
   * @param {string} creatorId - Creator user ID
   * @returns {Promise} Array of fans
   */
  getCreatorFans: (creatorId) =>
    apiData("get", API_ROUTES.CREATOR_ANALYTICS.GET_FANS(creatorId)),

  /**
   * ============================================
   * ADMIN API FUNCTIONS
   * ============================================
   */
  admin: {
    // Dashboard
    getDashboard: () => apiData("get", API_ROUTES.ADMIN.DASHBOARD),
    getRevenueTrends: (period = 'monthly') => apiData("get", API_ROUTES.ADMIN.REVENUE_TRENDS, null, { period }),
    getTopCreators: (limit = 10) => apiData("get", API_ROUTES.ADMIN.TOP_CREATORS, null, { limit }),
    getFinancial: () => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/financial`),
    getUsers: () => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/users`),
    getAgents: () => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/agents`),
    getContent: () => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/content`),
    getSubscriptions: () => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/subscriptions`),
    
    // Settings
    getSettings: () => apiData("get", API_ROUTES.ADMIN.SETTINGS.BASE),
    getAllSettings: () => apiData("get", API_ROUTES.ADMIN.SETTINGS.ALL),
    getPlatformFee: () => apiData("get", API_ROUTES.ADMIN.SETTINGS.PLATFORM_FEE),
    updatePlatformFee: (platformFeePercent) => apiData("patch", API_ROUTES.ADMIN.SETTINGS.PLATFORM_FEE, { platformFeePercent }),
    
    // Transactions
    getAllTransactions: (params) => apiData("get", API_ROUTES.ADMIN.TRANSACTIONS.ALL, null, params),
    getTransactionStats: () => apiData("get", API_ROUTES.ADMIN.TRANSACTIONS.STATS),
    getTransactionById: (id) => apiData("get", API_ROUTES.ADMIN.TRANSACTIONS.BY_ID(id)),
    addTransactionNote: (id, note) => apiData("post", `${API_ROUTES.ADMIN.TRANSACTIONS.BY_ID(id)}/notes`, { note }),
    resolveTransaction: (id, data) => apiData("patch", `${API_ROUTES.ADMIN.TRANSACTIONS.BY_ID(id)}/resolve`, data),
    retryTransaction: (id) => apiData("post", `${API_ROUTES.ADMIN.TRANSACTIONS.BY_ID(id)}/retry`),
    refundTransaction: (id, data) => apiData("patch", `${API_ROUTES.ADMIN.TRANSACTIONS.BY_ID(id)}/refund`, data),
    updateTransactionStatus: (id, status) => apiData("patch", `${API_ROUTES.ADMIN.TRANSACTIONS.BY_ID(id)}/status`, { status }),
    
    // Sub-Admins
    getAllSubAdmins: () => apiData("get", API_ROUTES.ADMIN.SUB_ADMINS.ALL),
    createSubAdmin: (data) => apiData("post", API_ROUTES.ADMIN.SUB_ADMINS.ALL, data),
    getSubAdminById: (id) => apiData("get", API_ROUTES.ADMIN.SUB_ADMINS.BY_ID(id)),
    updateSubAdminStatus: (id, status) => apiData("patch", API_ROUTES.ADMIN.SUB_ADMINS.STATUS(id), { status }),
    deleteSubAdmin: (id) => apiData("delete", API_ROUTES.ADMIN.SUB_ADMINS.BY_ID(id)),
    
    // Admins
    getAllAdmins: () => apiData("get", API_ROUTES.ADMIN.ADMINS),
    
    // Users (fans, creators, agents with filtering)
    getUsers: (params) => apiData("get", API_ROUTES.ADMIN.USERS, null, params),
    
    // Agent Relationships (for creator-agent management)
    getAgentRelationships: () => apiData("get", API_ROUTES.AGENT.RELATIONSHIPS),
    getAllAgentsList: () => apiData("get", API_ROUTES.AGENT.ALL_AGENTS),
    
    // Users
    getAllUsers: (params) => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/users`, null, params),
    getUserActivity: (userId) => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/users/${userId}/activity`),
    
    // Creators
    getAllCreators: (params) => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/creators`, null, params),
    getCreatorById: (id) => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/creators/${id}`),
    
    // Content
    getPendingContent: () => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/content/pending`),
    getContentModeration: () => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/content/moderation`),
    approveContent: (id) => apiData("patch", `${API_ROUTES.ADMIN.DASHBOARD}/content/${id}/approve`),
    rejectContent: (id, reason) => apiData("patch", `${API_ROUTES.ADMIN.DASHBOARD}/content/${id}/reject`, { reason }),
    
    // Subscriptions
    getActiveSubscriptions: () => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/subscriptions/active`),
    getExpiredSubscriptions: () => apiData("get", `${API_ROUTES.ADMIN.DASHBOARD}/subscriptions/expired`),
    
    // Transaction Ledger API
    getLedger: (filters) => apiData("get", API_ROUTES.ADMIN.TRANSACTIONS.LEDGER.BASE, null, filters),
    getAgentEarnings: (agentId, filters) => apiData("get", API_ROUTES.ADMIN.TRANSACTIONS.LEDGER.AGENT_EARNINGS(agentId), null, filters),
    getCreatorEarnings: (creatorId, filters) => apiData("get", API_ROUTES.ADMIN.TRANSACTIONS.LEDGER.CREATOR_EARNINGS(creatorId), null, filters),
    getPlatformFees: (filters) => apiData("get", API_ROUTES.ADMIN.TRANSACTIONS.LEDGER.PLATFORM_FEES, null, filters),
    getTransactionFlow: (txHash) => apiData("get", API_ROUTES.ADMIN.TRANSACTIONS.LEDGER.FLOW(txHash)),
  },

  // ============================================
  // KYC (Know Your Customer)
  // ============================================

  /**
   * Start KYC Verification
   * @param {Object} data - { email, country, redirectUrl? }
   * @returns {Promise} KYC verification response with verificationUrl and reference
   */
  startKyc: async (data) => {
    try {
      const { email, country = 'IN', redirectUrl } = data;

      if (!email || !email.trim()) {
        throw new Error('Email is required for KYC verification');
      }

      if (!country || !country.trim()) {
        throw new Error('Country is required for KYC verification');
      }

      // Ensure country code is uppercase (ISO 3166-1 alpha-2 format)
      const countryCode = country.trim().toUpperCase();

      // Build URL with query parameters for GET request
      let url = API_ROUTES.KYC.START_KYC(email.trim(), countryCode);

      // Add redirectUrl as query parameter if provided (URL-encoded)
      // For localhost, don't send redirectUrl to avoid domain registration issues
      if (redirectUrl) {
        url += `&redirectUrl=${encodeURIComponent(redirectUrl)}`;
      }

      // KYC endpoint uses GET with query parameters (before user is registered)
      const response = await apiData('get', url, null, null, {}, true);

      // Store reference in sessionStorage for later use
      if (response.reference && typeof window !== 'undefined') {
        sessionStorage.setItem('kycReference', response.reference);
      }

      logger.info('✅ KYC verification started successfully');
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      let errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to start KYC verification. Please try again.';

      // Provide helpful error message for domain registration issues
      if (errorMessage.includes('redirect domain is not registered')) {
        errorMessage = 'KYC redirect domain is not registered. Please contact support or use a registered domain. For localhost, ensure FRONTEND_URL is set in backend environment.';
      }

      logger.error('❌ KYC verification failed:', errorMessage);
      throw error;
    }
  },

  /**
   * Check KYC Status
   * @param {string} reference - KYC reference ID
   * @returns {Promise} KYC status response
   */
  checkKycStatus: async (reference) => {
    try {
      if (!reference) {
        throw new Error('KYC reference is required');
      }

      const response = await apiData('get', API_ROUTES.KYC.STATUS(reference), null, null, {}, true);
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to check KYC status. Please try again.';

      logger.error('❌ KYC status check failed:', errorMessage);
      throw error;
    }
  },

  /**
   * Store pre-signup user data (before or during KYC)
   * This data will be used to create user account after KYC verification
   * @param {Object} data - { reference, firstName?, lastName?, username?, walletAddress?, networkType?, role?, password?, referredBy?, termsAccepted?, country? }
   * @returns {Promise} Success response
   */
  storeKycData: async (data) => {
    try {
      if (!data.email || !data.email.trim()) {
        throw new Error('Email is required for KYC data storage');
      }

      if (!data.country || !data.country.trim()) {
        throw new Error('Country is required for KYC data storage');
      }

      // Ensure country is included in the request
      const requestData = {
        ...data,
        country: data.country.trim(),
      };

      // Remove reference if it's not provided (backend will generate it)
      if (!requestData.reference) {
        delete requestData.reference;
      }

      // Use START_KYC endpoint instead of STORE_DATA
      // Build URL with email and country as query parameters, then send POST with other data
      const countryCode = requestData.country.trim().toUpperCase();
      const email = requestData.email.trim();
      const url = API_ROUTES.KYC.START_KYC(email, countryCode);

      // Send POST request to START_KYC endpoint with all data in body
      const response = await apiData('get', url, requestData, null, {}, true);
      
      // Store reference in sessionStorage if returned
      if (response.reference && typeof window !== 'undefined') {
        sessionStorage.setItem('kycReference', response.reference);
      }
      
      logger.info('✅ KYC data stored successfully with country:', requestData.country);
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to store KYC data. Please try again.';

      logger.error('❌ KYC data storage failed:', errorMessage);
      throw error;
    }
  },

  /**
   * Get stored user data by reference
   * @param {string} reference - KYC reference ID
   * @returns {Promise} Stored data response
   */
  getStoredKycData: async (reference) => {
    try {
      if (!reference) {
        throw new Error('KYC reference is required');
      }

      const response = await apiData('get', API_ROUTES.KYC.STORED_DATA(reference), null, null, {}, true);
      return response;
    } catch (error) {
      const backendData = error.response?.data || {};
      const errorMessage =
        backendData.message ||
        backendData.error ||
        error.apiError?.message ||
        error.message ||
        'Failed to retrieve stored KYC data. Please try again.';

      logger.error('❌ KYC data retrieval failed:', errorMessage);
      throw error;
    }
  },

  // ============================================
  // ADMIN TOKEN MANAGEMENT
  // ============================================

  /**
   * Get active tokens (Public endpoint - no auth required)
   * @returns {Promise} {tokens: Array, count: number}
   */
  getActiveTokens: () => apiData("get", API_ROUTES.ADMIN.TOKENS.ACTIVE, null, null, {}, true),

  /**
   * Get all tokens (ADMIN only)
   * @param {boolean} includeInactive - Include inactive tokens
   * @returns {Promise} {tokens: Array, count: number}
   */
  getAllTokens: (includeInactive = false) => {
    const params = includeInactive ? { includeInactive: "true" } : null;
    return apiData("get", API_ROUTES.ADMIN.TOKENS.ALL, null, params);
  },

  /**
   * Get token by ID (ADMIN only)
   * @param {string} id - Token ID
   * @returns {Promise} {token: Object}
   */
  getTokenById: (id) => apiData("get", API_ROUTES.ADMIN.TOKENS.BY_ID(id)),

  /**
   * Create a new token (ADMIN only)
   * @param {Object} tokenData - Token data
   * @param {string} tokenData.symbol - Token symbol (required)
   * @param {string} tokenData.name - Token display name (required)
   * @param {string} tokenData.address - Token contract address (required)
   * @param {string} tokenData.chain - Blockchain network (optional, default: "solana")
   * @param {boolean} tokenData.isActive - Whether token is active (optional, default: true)
   * @param {number} tokenData.decimals - Token decimal places (optional, default: 8)
   * @param {string} tokenData.description - Optional description (optional)
   * @param {string} tokenData.iconUrl - Optional icon URL (optional)
   * @returns {Promise} {message: string, token: Object}
   */
  createToken: (tokenData) => apiData("post", API_ROUTES.ADMIN.TOKENS.CREATE, tokenData),

  /**
   * Update token (ADMIN only)
   * @param {string} id - Token ID
   * @param {Object} updates - Partial token data to update
   * @returns {Promise} {message: string, token: Object}
   */
  updateToken: (id, updates) => apiData("patch", API_ROUTES.ADMIN.TOKENS.UPDATE(id), updates),

  /**
   * Delete token (ADMIN only)
   * @param {string} id - Token ID
   * @returns {Promise} {message: string}
   */
  deleteToken: (id) => apiData("delete", API_ROUTES.ADMIN.TOKENS.DELETE(id)),

  /**
   * Toggle token status (ADMIN only)
   * @param {string} id - Token ID
   * @returns {Promise} {message: string, token: Object}
   */
  toggleTokenStatus: (id) => apiData("patch", API_ROUTES.ADMIN.TOKENS.TOGGLE_STATUS(id)),

  // ============================================
  // USER MANAGEMENT
  // ============================================

  /**
   * Get current user profile
   * @returns {Promise} User profile data
   */
  getCurrentUser: () => apiData("get", API_ROUTES.USER.GET_ME),

  // ============================================
  // WALLET MANAGEMENT
  // ============================================

  /**
   * Update wallet address (requires password verification)
   * @param {Object} data - { walletAddress: string, password: string }
   * @returns {Promise} Success message
   */
  updateWalletAddress: (data) => apiData("patch", API_ROUTES.WALLET.UPDATE_WALLET_ADDRESS, data),

  /**
   * Get wallet address (for agents)
   * @returns {Promise} {walletAddress: string}
   */
  getWalletAddress: () => apiData("get", API_ROUTES.WALLET.GET_WALLET_ADDRESS),
};

/**
 * Export helper functions for direct use
 */
export { getAuthHeaders, apiCall, saveToken, getUserRole, getLoginType, clearAuth };

/**
 * Export default as api object
 */
export default api;
