/**
 * Virtual Ledger Row DTO
 * Represents a normalized view of a payment split from a bundled transaction
 * This is a READ-ONLY virtual representation for admin reporting
 */
export class LedgerRowDto {
  // Original transaction reference
  transactionId!: string;
  originalTxHash!: string;
  transactionType!: 'subscription' | 'ppv' | 'tip' | 'refund';
  transactionStatus!: 'pending' | 'processing' | 'success' | 'failed' | 'refunded';
  
  createdAt!: Date | string;

  // Logical flow (virtual)
  logicalFromId!: string | null; // Fan ID (for creator split) or Creator ID (for agent/platform splits)
  logicalToId!: string | null; // Creator ID, Agent ID, or null (for platform)
  logicalFromRole!: 'fan' | 'creator' | null;
  logicalToRole!: 'creator' | 'agent' | 'platform';

  // Amounts
  amountCrypto!: string;
  amountUsd!: string | null;
  cryptoSymbol!: string;
  percentage!: number;

  // Context
  creatorId!: string; // Always the primary creator
  agentId!: string | null; // Only for agent splits
  agentRelationshipId!: string | null; // Only for agent splits
  platformFee!: string; // Only for platform splits

  // Additional context
  subscriptionId!: string | null;
  tierId!: string | null;
  contentId!: string | null;
  chainNetwork!: string;
}

/**
 * Response for ledger queries
 */
export class LedgerResponseDto {
  rows!: LedgerRowDto[];
  total!: number;
  page!: number;
  pageSize!: number;
  totalPages!: number;
  summary?: {
    totalAmountCrypto: string;
    totalAmountUsd: string | null;
    totalRows: number;
  };
}

/**
 * Agent earnings response
 */
export class AgentEarningsDto {
  agentId!: string;
  agentName!: string;
  totalEarningsCrypto!: string;
  totalEarningsUsd!: string | null;
  transactionCount!: number;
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
 * Creator earnings response
 */
export class CreatorEarningsDto {
  creatorId!: string;
  creatorName!: string;
  totalEarningsCrypto!: string;
  totalEarningsUsd!: string | null;
  transactionCount!: number;
  earningsByType?: Array<{
    transactionType: 'subscription' | 'ppv' | 'tip';
    earningsCrypto: string;
    earningsUsd: string | null;
    transactionCount: number;
  }>;
  earningsByPeriod?: Array<{
    period: string; // '2025-01', '2025-02', etc.
    earningsCrypto: string;
    earningsUsd: string | null;
    transactionCount: number;
  }>;
}

/**
 * Platform fee response
 */
export class PlatformFeeDto {
  totalFeeCrypto!: string;
  totalFeeUsd!: string | null;
  transactionCount!: number;
  feesByPeriod?: Array<{
    period: string; // '2025-01-01', '2025-01-02', etc.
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
 * Transaction flow response
 * Shows the complete money flow for a single transaction
 */
export class TransactionFlowDto {
  transactionId!: string;
  txHash!: string;
  transactionType!: string;
  totalAmountCrypto!: string;
  totalAmountUsd!: string | null;
  createdAt!: Date | string;
  flows!: Array<{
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

