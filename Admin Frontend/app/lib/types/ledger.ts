/**
 * ============================================
 * TRANSACTION LEDGER TYPES
 * ============================================
 * TypeScript type definitions for Transaction Ledger API responses
 */

/**
 * Virtual Ledger Row
 * Represents a normalized view of a payment split from a bundled transaction
 */
export interface LedgerRow {
  transactionId: string;
  originalTxHash: string;
  transactionType: 'subscription' | 'ppv' | 'tip' | 'refund';
  transactionStatus: 'pending' | 'processing' | 'success' | 'failed' | 'refunded';
  createdAt: string;
  
  // Logical flow (virtual)
  logicalFromId: string | null;
  logicalToId: string | null;
  logicalFromRole: 'fan' | 'creator' | null;
  logicalToRole: 'creator' | 'agent' | 'platform';
  
  // Amounts
  amountCrypto: string;
  amountUsd: string | null;
  cryptoSymbol: string;
  percentage: number;
  
  // Context
  creatorId: string;
  agentId: string | null;
  agentRelationshipId: string | null;
  platformFee: string;
  
  // Additional context
  subscriptionId: string | null;
  tierId: string | null;
  contentId: string | null;
  chainNetwork: string;
}

/**
 * Ledger Response
 */
export interface LedgerResponse {
  rows: LedgerRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary?: {
    totalAmountCrypto: string;
    totalAmountUsd: string | null;
    totalRows: number;
  };
}

/**
 * Agent Earnings Response
 */
export interface AgentEarnings {
  agentId: string;
  agentName: string;
  totalEarningsCrypto: string;
  totalEarningsUsd: string | null;
  transactionCount: number;
  earningsByCreator?: Array<{
    creatorId: string;
    creatorName: string;
    earningsCrypto: string;
    earningsUsd: string | null;
    transactionCount: number;
  }>;
  earningsByType?: Array<{
    transactionType: string;
    earningsCrypto: string;
    earningsUsd: string | null;
    transactionCount: number;
  }>;
}

/**
 * Creator Earnings Response
 */
export interface CreatorEarnings {
  creatorId: string;
  creatorName: string;
  totalEarningsCrypto: string;
  totalEarningsUsd: string | null;
  transactionCount: number;
  earningsByType?: Array<{
    transactionType: 'subscription' | 'ppv' | 'tip';
    earningsCrypto: string;
    earningsUsd: string | null;
    transactionCount: number;
  }>;
  earningsByPeriod?: Array<{
    period: string;
    earningsCrypto: string;
    earningsUsd: string | null;
    transactionCount: number;
  }>;
}

/**
 * Platform Fees Response
 */
export interface PlatformFees {
  totalFeeCrypto: string;
  totalFeeUsd: string | null;
  transactionCount: number;
  feesByPeriod?: Array<{
    period: string;
    feeCrypto: string;
    feeUsd: string | null;
    transactionCount: number;
  }>;
  feesByType?: Array<{
    transactionType: string;
    feeCrypto: string;
    feeUsd: string | null;
    transactionCount: number;
  }>;
}

/**
 * Transaction Flow Response
 */
export interface TransactionFlow {
  transactionId: string;
  txHash: string;
  transactionType: string;
  totalAmountCrypto: string;
  totalAmountUsd: string | null;
  createdAt: string;
  flows: Array<{
    step: number;
    fromId: string | null;
    fromRole: string | null;
    fromName: string | null;
    toId: string | null;
    toRole: string;
    toName: string | null;
    amountCrypto: string;
    amountUsd: string | null;
    percentage: number;
    description: string;
  }>;
}

/**
 * Ledger Filters
 */
export interface LedgerFilters {
  startDate?: string;
  endDate?: string;
  transactionType?: 'subscription' | 'ppv' | 'tip' | 'refund';
  transactionStatus?: 'pending' | 'processing' | 'success' | 'failed' | 'refunded';
  creatorId?: string;
  agentId?: string;
  logicalToRole?: 'creator' | 'agent' | 'platform';
  page?: number;
  pageSize?: number;
}

/**
 * Date Filters
 */
export interface DateFilters {
  startDate?: string;
  endDate?: string;
}

/**
 * Platform Fee Filters
 */
export interface PlatformFeeFilters extends DateFilters {
  groupBy?: 'day' | 'month';
}

