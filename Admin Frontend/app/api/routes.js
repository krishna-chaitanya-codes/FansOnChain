
const BASE_URL = "https://focapi.fansonchain.live";

export const API_ROUTES = {
 
  AUTH: {
    LOGIN: `${BASE_URL}/auth/login`,
    SIGNUP: `${BASE_URL}/auth/register`,
    LOGOUT: `${BASE_URL}/auth/logout`,
    SEND_SIGNUP_OTP: `${BASE_URL}/auth/send-signup-otp`,
    VERIFY_SIGNUP_OTP: `${BASE_URL}/auth/verify-signup-otp`,
    SEND_FORGOT_PASSWORD_OTP: `${BASE_URL}/auth/send-forgot-password-otp`,
    VERIFY_FORGOT_PASSWORD_OTP: `${BASE_URL}/auth/verify-forgot-password-otp`,
    RESET_PASSWORD: `${BASE_URL}/auth/reset-password`,
  },

  ACCOUNTS: {
    ADD_ACCOUNT: `${BASE_URL}/addaccount`,
    ADD_TIP_ACCOUNT: `${BASE_URL}/addtipaccount`,
    GET_ACCOUNTS: `${BASE_URL}/getaccount`,
    GET_TIP_ACCOUNTS: `${BASE_URL}/gettipaccount`,
    UPDATE_ACCOUNT: (id) => `${BASE_URL}/updateaccount/${id}`,
    DELETE_ACCOUNT: (id) => `${BASE_URL}/deleteaccount/${id}`,
  },

  BOTS: {
    // Add bots
    ADD_RATIO_BOT: `${BASE_URL}/addratiobot`,
    ADD_DEX_RATIO_BOT: `${BASE_URL}/adddexratiobot`,
    ADD_SPREAD_RATIO_BOT: `${BASE_URL}/addspreadratiobot`,
    ADD_OCO_GRID_BOT: `${BASE_URL}/addbot`,
    
    // Get bots
    GET_BOTS: `${BASE_URL}/getbots`,
    GET_SPREAD_BOTS: `${BASE_URL}/getspreadbots`,
    GET_OCO_GRID_BOTS: `${BASE_URL}/getbot`,
    GET_FILTERED_SPREAD_BOTS: `${BASE_URL}/get_filtered_spreadbots`,
    GET_FILTERED_SPREAD_BOTS_BY_NAME: `${BASE_URL}/get_filtered_spreadbotsByname`,
    GET_OCO_GRID_ORDERS: `${BASE_URL}/getorderswithorderid`,
    
    // Bot actions
    CANCEL_BOT: (id) => `${BASE_URL}/cancelbot/${id}`,
    CANCEL_BOT_POST: `${BASE_URL}/cancelbot`,
    CANCEL_SPREAD_BOT: `${BASE_URL}/cancelspreadbot`,
    ACTIVATE_BOT: `${BASE_URL}/editbot`,
    UPDATE_BOT: (id) => `${BASE_URL}/updatebot/${id}`,
  },

  TRANSACTIONS: {
    // General
    GET_ALL: `${BASE_URL}/gettransactions`,
    GET_CEX: `${BASE_URL}/getCextransactions`,
    GET_FUTURE: `${BASE_URL}/getfuturetransactions`,
    GET_PRICING: `${BASE_URL}/getPricingtransactions`,
    GET_BASE_PRICING: `${BASE_URL}/getBasePricingtransactions`,
    
    // Deribit
    GET_DERIBIT: `${BASE_URL}/getDeribitDetransactions`,
    
    // Binance - USDM
    GET_COINM: `${BASE_URL}/getCoinMDetransactions`,
    GET_USDM_TO_SPOT: `${BASE_URL}/getusdMToSpottransactions`,
    GET_USDM_TO_COINM: `${BASE_URL}/getusdMToCoinMtransactions`,
    GET_COINM_TO_USDM: `${BASE_URL}/getCoinMTousdMtransactions`,
    GET_COINM_TO_SPOT: `${BASE_URL}/getCoinMToSpottransactions`,
    
    // Bybit
    GET_BYBIT_SPOT: `${BASE_URL}/getBybitSpottransactions`,
    GET_BYBIT_FUT_LINEAR: `${BASE_URL}/getBybitFutLineartransactions`,
    GET_BYBIT_FUT_INVERSE: `${BASE_URL}/getBybitFutInversetransactions`,
    
    // HFT - Spot
    GET_SELLING_SPOT_HFT: `${BASE_URL}/getSellingSpotMHFTtransactions`,
    GET_BUYING_SPOT_HFT: `${BASE_URL}/getBuyingSpotMHFTtransactions`,
    
    // HFT - USDM
    GET_SELLING_HFT: `${BASE_URL}/getSellingHFTtransactions`,
    GET_BUYING_HFT: `${BASE_URL}/getBuyingHFTtransactions`,
    
    // HFT - CoinM
    GET_SELLING_COINM_HFT: `${BASE_URL}/getSellingCoinMHFTtransactions`,
    GET_BUYING_COINM_HFT: `${BASE_URL}/getBuyingCoinMHFTtransactions`,
    
    // HFT - Bybit Linear
    GET_SELLING_BYBIT_HFT: `${BASE_URL}/getSellingBybitLinearHFTtransactions`,
    GET_BUYING_BYBIT_HFT: `${BASE_URL}/getBuyingBybitLinearHFTtransactions`,
    
    // HFT - Bybit Spot
    GET_SELLING_BYBIT_SPOT_HFT: `${BASE_URL}/getSellingBybitSpotHFTtransactions`,
    GET_BUYING_BYBIT_SPOT_HFT: `${BASE_URL}/getBuyingBybitSpotHFTtransactions`,
    
    // HFT - Bybit Inverse
    GET_SELLING_BYBIT_COINM_HFT: `${BASE_URL}/getSellingBybitInverseHFTtransactions`,
    GET_BUYING_BYBIT_COINM_HFT: `${BASE_URL}/getBuyingBybitInverseHFTtransactions`,
    
    // Mean Spread
    GET_SELLING_MEAN_SPREAD: `${BASE_URL}/getsellingMeanSpreadtransaction`,
    GET_BUYING_MEAN_SPREAD: `${BASE_URL}/getbuyingMeanSpreadtransaction`,
    
    // Ratio transactions
    GET_BINANCE_COINM_RATIO: `${BASE_URL}/get_coinmratio_transactions`,
    GET_BINANCE_SPOT_RATIO: `${BASE_URL}/get_spotratio_transactions`,
    GET_BINANCE_RATIO: `${BASE_URL}/get_ratio_transactions`,
    GET_DERIBIT_RATIO: `${BASE_URL}/get_deribitratio_transactions`,
    GET_FILTERED_RATIO: `${BASE_URL}/get_filtered_ratio_transactions`,
    
    // Bot-specific transactions
    GET_BOT_TRANSACTIONS: (botId) => `${BASE_URL}/getbottransactions/${botId}`,
  },


  ORDER_BOOKS: {
    // Spot HFT
    GET_SELLING_SPOT_HFT: `${BASE_URL}/getSellingSpotHFTorders`,
    GET_BUYING_SPOT_HFT: `${BASE_URL}/getBuyingSpotHFTorders`,
    
    // USDM HFT
    GET_SELLING_HFT: `${BASE_URL}/getSellingHFTorders`,
    GET_BUYING_HFT: `${BASE_URL}/getBuyingHFTorders`,
    
    // CoinM HFT
    GET_SELLING_COINM_HFT: `${BASE_URL}/getSellingCoinMHFTorders`,
    GET_BUYING_COINM_HFT: `${BASE_URL}/getBuyingCoinMHFTorders`,
    
    // Bybit Linear HFT
    GET_SELLING_BYBIT_HFT: `${BASE_URL}/getSellingBybitLinearHFTorders`,
    GET_BUYING_BYBIT_HFT: `${BASE_URL}/getBuyingBybitLinearHFTorders`,
    
    // Bybit Spot HFT
    GET_SELLING_BYBIT_SPOT_HFT: `${BASE_URL}/getSellingBybitSpotHFTorders`,
    GET_BUYING_BYBIT_SPOT_HFT: `${BASE_URL}/getBuyingBybitSpotHFTorders`,
    
    // Bybit Inverse HFT
    GET_SELLING_BYBIT_COINM_HFT: `${BASE_URL}/getSellingBybitInverseHFTorders`,
    GET_BUYING_BYBIT_COINM_HFT: `${BASE_URL}/getBuyingBybitInverseHFTorders`,
    
    // Mean Spread Orders
    GET_SELLING_MEAN_SPREAD: `${BASE_URL}/getsellingMeanSpreadorders`,
    GET_BUYING_MEAN_SPREAD: `${BASE_URL}/get_buyingMeanSpreadorders`,
    
    // Ratio Orders
    GET_COINM_RATIO_ORDERS: `${BASE_URL}/get_coinmratio_orders`,
    GET_SPOT_RATIO_ORDERS: `${BASE_URL}/get_spotratio_orders`,
    GET_RATIO_ORDERS: `${BASE_URL}/get_ratio_orders`,
    GET_DERIBIT_RATIO_ORDERS: `${BASE_URL}/get_deribtratio_orders`,
  },

  ALERTS: {
    ADD_ALERT: `${BASE_URL}/addalert`,
    GET_ALERTS: `${BASE_URL}/getalerts`,
    UPDATE_ALERT: (id) => `${BASE_URL}/updatealert/${id}`,
    DELETE_ALERT: (id) => `${BASE_URL}/deletealert/${id}`,
  },


  AGENT_PLANS: {
    CREATE: `${BASE_URL}/agent/plans`,
    GET_MY: `${BASE_URL}/agent/plans/my`,
    UPDATE: (id) => `${BASE_URL}/agent/plans/${id}`,
    DELETE: (id) => `${BASE_URL}/agent/plans/${id}`,
  },

  AGENT_CREATORS: {
    GET_MY_CREATORS: `${BASE_URL}/agent/my-creators`,
    GET_PENDING_REQUESTS: `${BASE_URL}/agent/pending-requests`,
    APPROVE_CREATOR: (contractId) => `${BASE_URL}/agent/approve-creator/${contractId}`,
  },

  AGENT_RELATIONSHIPS: {
    // Agent endpoints
    GET_OVERVIEW: `${BASE_URL}/agent/overview`,
    GET_REFERRAL_LINK: `${BASE_URL}/agent/my-referral-link`,
    GET_PENDING_CREATORS: `${BASE_URL}/agent/pending-creators`,
    GET_MY_CREATORS: `${BASE_URL}/agent/my-creators`,
    GET_NOTIFICATIONS: `${BASE_URL}/notification/user`,
    SET_CREATOR_TERMS: (creatorId) => `${BASE_URL}/agent/set-creator-terms/${creatorId}`,
    APPROVE_CREATOR_REQUEST: (relationshipId) => `${BASE_URL}/agent/approve-creator-request/${relationshipId}`,
    REJECT_CREATOR_REQUEST: (relationshipId) => `${BASE_URL}/agent/reject-creator-request/${relationshipId}`,
    
    // Creator endpoints
    SEARCH_AGENTS: `${BASE_URL}/creator/search-agents`,
    REQUEST_AGENT: `${BASE_URL}/creator/request-agent`,
    GET_MY_AGENT: `${BASE_URL}/creator/my-agent`,
    LEAVE_AGENT: `${BASE_URL}/creator/leave-agent`,
  },


  CREATOR_ANALYTICS: {
    GET_DASHBOARD: (creatorId) => `${BASE_URL}/agent/dashboard?creatorId=${creatorId}`,
    GET_CONTENT: (creatorId) => `${BASE_URL}/agent/content?creatorId=${creatorId}`,
    GET_CONTENT_ANALYTICS: (creatorId) => `${BASE_URL}/agent/content/analytics/overview?creatorId=${creatorId}`,
    GET_TOP_CONTENT: (creatorId) => `${BASE_URL}/agent/content/top?creatorId=${creatorId}`,
    GET_EARNINGS_SUMMARY: (creatorId) => `${BASE_URL}/agent/earnings/summary?creatorId=${creatorId}`,
    GET_EARNINGS_TREND: (creatorId, period) => `${BASE_URL}/agent/earnings/trend?creatorId=${creatorId}&period=${period}`,
    GET_EARNINGS_HISTORY: (creatorId, page, pageSize) => `${BASE_URL}/agent/earnings/history?creatorId=${creatorId}&page=${page}&pageSize=${pageSize}`,
    GET_SUBSCRIBERS: (creatorId, page, pageSize) => `${BASE_URL}/agent/subscribers?creatorId=${creatorId}&page=${page}&pageSize=${pageSize}`,
    GET_SUBSCRIBER_TREND: (creatorId, period) => `${BASE_URL}/agent/subscribers/trend?creatorId=${creatorId}&period=${period}`,
    GET_FANS: (creatorId) => `${BASE_URL}/agent/fans?creatorId=${creatorId}`,
  },

  DEX: {
    ADD_DEX: `${BASE_URL}/adddex`,
    GET_PAIRS: `${BASE_URL}/getdextoken`,
    GET_DEX_DATA: `${BASE_URL}/getdexdata`,
  },

  SYMBOLS: {
    // Deribit
    GET_DERIBIT_CURRENCIES: `${BASE_URL}/getcurrencies`,
    GET_DERIBIT_SYMBOLS: `${BASE_URL}/gtSymbls`,
    
    // Binance
    GET_BINANCE_SPOT: `${BASE_URL}/getSpotBinanceSymbols`,
    GET_BINANCE_USDM: `${BASE_URL}/getUSDMBinanceSymbols`,
    GET_BINANCE_COINM: `${BASE_URL}/getCOINMBinanceSymbols`,
    // Asterdex
    GET_ASTERDEX_FUT: `${BASE_URL}/gtasterSymbls`,
    // Bybit
    GET_BYBIT_SPOT: `${BASE_URL}/getSpotBybitSymbols`,
    GET_BYBIT_LINEAR: `${BASE_URL}/getLinearBybitSymbols`,
    GET_BYBIT_INVERSE: `${BASE_URL}/getInverseBybitSymbols`,
    
    // Gate.io
    GET_GATE_SPOT: `${BASE_URL}/getSpotGateSymbols`,
    GET_GATE_FUT: `${BASE_URL}/getFutGateSymbols`,

    // Hyperliquid (dynamic endpoint with type parameter)
    GET_HYPERLIQUID_SYMBOLS: (type) => `${BASE_URL}/getHyperLiquidSymbols?type=${type}`,
  },

  DASHBOARD: {
    GET_DASHBOARD: `${BASE_URL}/dashboardData`,
    GET_CHART_DATA: `${BASE_URL}/StockPrice`,
    GET_SCANNING_LOGS: `${BASE_URL}/scanning_logs`,
    GET_ACTIVE_VOLUME_2PM: `${BASE_URL}/getactivevolume2pmdata`,
    GET_ACTIVE_VOLUME_2PM_TOTAL: `${BASE_URL}/getactivevolume2pmdatatotal`,
    GET_PORTFOLIO: `${BASE_URL}/get_portfolio`,
  },

  REPORTS: {
    // Summary Reports
    ADD_SUMMARY_REPORT: `${BASE_URL}/addsummaryreport`,
    GET_SUMMARY_REPORT: `${BASE_URL}/getsummaryreport`,
    UPDATE_SUMMARY_REPORT: (id) => `${BASE_URL}/updatesummaryreport/${id}`,
    DELETE_SUMMARY_REPORT: (id) => `${BASE_URL}/deletesummaryreport/${id}`,
    GET_SUMMARY_SYMBOLS_PRICE: `${BASE_URL}/getsummaryreportsymbolsprice`,
    
    // Volume Reports
    GET_VOLUME_REPORT: `${BASE_URL}/getvolumereport`,
    GET_VOLUME_REPORT_BY_TIME: `${BASE_URL}/getvolumereportbytime`,
    // GET_VOLUME_REPORT_TOTAL: `${BASE_URL}/getvolumereportTotal`,
    GET_VOLUME_REPORT_TOTAL: `${BASE_URL}/getvolumereport`,
    // GET_VOLUME_REPORT_BY_TIME_TOTAL: `${BASE_URL}/getvolumereportbytimeTotal`,
    GET_VOLUME_REPORT_BY_TIME_TOTAL: `${BASE_URL}/getvolumereportbytime`,
    
    // Investment Reports
    GET_RTPS_BY_EXCHANGE: `${BASE_URL}/getrtpsbyexchange`,
    ADD_TOTAL_INVESTMENT_APY: `${BASE_URL}/addTotalInvestmentApy`,
    GET_TOTAL_INVESTMENT_APY: `${BASE_URL}/getTotalInvestmentApyByExchange`,
    GET_TOTAL_INVESTMENT_APY_TOTAL: `${BASE_URL}/getTotalInvestmentApyByExchangeTotal`,
  },

  UTILS: {
    GET_PRICE: `${BASE_URL}/get_price`,
    UPDATE_SPREAD_QUANTITIES: `${BASE_URL}/update_spread_ratio_quantities`,
    GET_BOT_CONFIG: `${BASE_URL}/get_bot_config`,
    UPDATE_THRESHOLD: `${BASE_URL}/update-threshold`,
  },

  DEX_EXTERNAL: {
    BASE_URL: process.env.NEXT_PUBLIC_DEX_API_URL || "http://localhost:8085",
    LOGIN: "http://localhost:8085/login",
    GET_PAIRS: "http://localhost:8085/getdextoken",
    GET_WALLET: "http://localhost:8085/getwallet",
    GET_MULTI_WALLET: "http://localhost:8085/getmultiwallet",
  },

  ADMIN: {
    // Dashboard
    DASHBOARD: `${BASE_URL}/admin/dashboard`,
    REVENUE_TRENDS: `${BASE_URL}/admin/dashboard/revenue-trends`,
    TOP_CREATORS: `${BASE_URL}/admin/dashboard/top-creators`,
    
    // Settings
    SETTINGS: {
      BASE: `${BASE_URL}/admin/settings`,
      ALL: `${BASE_URL}/admin/settings/all`,
      PLATFORM_FEE: `${BASE_URL}/admin/settings/platform-fee`,
    },
    
    // Transactions
    TRANSACTIONS: {
      ALL: `${BASE_URL}/admin/transactions`,
      STATS: `${BASE_URL}/admin/transactions/stats`,
      BY_ID: (id) => `${BASE_URL}/admin/transactions/${id}`,
      // Ledger API endpoints
      LEDGER: {
        BASE: `${BASE_URL}/admin/transactions/ledger`,
        AGENT_EARNINGS: (agentId) => `${BASE_URL}/admin/transactions/ledger/agents/${agentId}/earnings`,
        CREATOR_EARNINGS: (creatorId) => `${BASE_URL}/admin/transactions/ledger/creators/${creatorId}/earnings`,
        PLATFORM_FEES: `${BASE_URL}/admin/transactions/ledger/platform/fees`,
        FLOW: (txHash) => `${BASE_URL}/admin/transactions/ledger/flow/${txHash}`,
      },
    },
    
    // Sub-Admins
    SUB_ADMINS: {
      ALL: `${BASE_URL}/admin/sub-admins`,
      CREATE: `${BASE_URL}/admin/sub-admins`,
      BY_ID: (id) => `${BASE_URL}/admin/sub-admins/${id}`,
      STATUS: (id) => `${BASE_URL}/admin/sub-admins/${id}/status`,
    },
    
    // Admins
    ADMINS: `${BASE_URL}/admin/admins`,
    
    // Users (fans, creators, agents with filtering)
    USERS: `${BASE_URL}/admin/users`,
    
    // Token Management
    TOKENS: {
      ACTIVE: `${BASE_URL}/admin/tokens/active`, // Public endpoint
      ALL: `${BASE_URL}/admin/tokens`,
      CREATE: `${BASE_URL}/admin/tokens`,
      BY_ID: (id) => `${BASE_URL}/admin/tokens/${id}`,
      UPDATE: (id) => `${BASE_URL}/admin/tokens/${id}`,
      DELETE: (id) => `${BASE_URL}/admin/tokens/${id}`,
      TOGGLE_STATUS: (id) => `${BASE_URL}/admin/tokens/${id}/toggle-status`,
    },
  },
  
  // Agent (for creator-agent relationships - accessible by admins too)
  AGENT: {
    ALL_AGENTS: `${BASE_URL}/creator/agents`,
    RELATIONSHIPS: `${BASE_URL}/admin/dashboard/agents`,
  },

  KYC: {
    START_KYC: (email, country) => `${BASE_URL}/kyc/start-kyc?country=${country}&email=${encodeURIComponent(email)}`,
    STATUS: (reference) => `${BASE_URL}/kyc/status?reference=${reference}`,
    STORE_DATA: `${BASE_URL}/kyc/store-data`,
    STORED_DATA: (reference) => `${BASE_URL}/kyc/stored-data?reference=${reference}`,
  },

// ============================================
  // USER MANAGEMENT
  // ============================================
  USER: {
    GET_ME: `${BASE_URL}/user/me`,
  },

  WALLET: {
    UPDATE_WALLET_ADDRESS: `${BASE_URL}/user/wallet-address`,
    GET_WALLET_ADDRESS: `${BASE_URL}/agent/wallet-address`,
  },
};
export const BASE_API_URL = BASE_URL;
export const isProduction = process.env.NODE_ENV === 'production';
export const isDevelopment = process.env.NODE_ENV === 'development';

