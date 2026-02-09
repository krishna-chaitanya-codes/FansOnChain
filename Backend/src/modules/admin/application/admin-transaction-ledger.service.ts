import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Transaction, TransactionStatus, TransactionType, PaymentSplit } from '../../transactions/domain/transaction.entity';
import { User, UserRole } from '../../user/domain/user.entity';
import {
  LedgerRowDto,
  LedgerResponseDto,
  AgentEarningsDto,
  CreatorEarningsDto,
  PlatformFeeDto,
  TransactionFlowDto,
} from '../dto/ledger-row.dto';

/**
 * Admin Transaction Ledger Service
 * 
 * Transforms bundled transactions (with paymentSplits JSONB) into normalized virtual ledger rows
 * for admin reporting and analytics.
 * 
 * This is a READ-ONLY service that does NOT mutate original transaction data.
 * All transformations happen in-memory or via PostgreSQL JSONB queries.
 */
@Injectable()
export class AdminTransactionLedgerService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Helper function to remove all amountUsd fields from objects/arrays
   * This removes the field completely from responses
   */
  private removeAmountUsd(obj: any): any {
    if (obj === null || obj === undefined) {
      return obj;
    }
    
    if (Array.isArray(obj)) {
      return obj.map(item => this.removeAmountUsd(item));
    }
    
    if (typeof obj === 'object') {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        // Skip amountUsd field completely
        if (key === 'amountUsd' || key === 'totalAmountUsd' || key === 'totalEarningsUsd' || key === 'feeUsd' || key === 'totalFeeUsd' || key === 'earningsUsd') {
          continue;
        }
        // Recursively process nested objects
        result[key] = this.removeAmountUsd(value);
      }
      return result;
    }
    
    return obj;
  }

 
  private toIstIsoString(date: Date | string | null | undefined): string {
    let dateObj: Date;
    
    if (!date) {
      dateObj = new Date(); // Fallback to current time
    } else if (date instanceof Date) {
      dateObj = date;
    } else {
      // Try to parse as date string
      dateObj = new Date(date);
      if (isNaN(dateObj.getTime())) {
        dateObj = new Date(); // Invalid date, use current time
      }
    }
    
    // Date objects are stored in UTC internally
    // IST offset is UTC+5:30 (5 hours 30 minutes = 330 minutes = 19800000 ms)
    const istOffsetMs = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
    const istTime = new Date(dateObj.getTime() + istOffsetMs);
    
    // Format as ISO string with IST offset using UTC methods (since we added offset to UTC time)
    const year = istTime.getUTCFullYear();
    const month = String(istTime.getUTCMonth() + 1).padStart(2, '0');
    const day = String(istTime.getUTCDate()).padStart(2, '0');
    const hours = String(istTime.getUTCHours()).padStart(2, '0');
    const minutes = String(istTime.getUTCMinutes()).padStart(2, '0');
    const seconds = String(istTime.getUTCSeconds()).padStart(2, '0');
    const milliseconds = String(istTime.getUTCMilliseconds()).padStart(3, '0');
    
    return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}+05:30`;
  }

 
  private async resolveUserId(emailOrUserId?: string): Promise<string | undefined> {
    if (!emailOrUserId) return undefined;
    
    // Try as ID first (numeric string)
    if (/^\d+$/.test(emailOrUserId)) {
      const user = await this.userRepo.findOne({ where: { id: emailOrUserId } });
      if (user) return user.id;
    }
    
    // Try as email
    const user = await this.userRepo.findOne({ where: { email: emailOrUserId } });
    if (user) return user.id;
    
    // If not found, return undefined (filter will not be applied)
    return undefined;
  }

  /**
   * Transform a single bundled transaction into virtual ledger rows
   * 
   * Example: Fan pays 100 USDC
   * - Creator gets 80
   * - Platform gets 10
   * - Agent gets 10
   * 
   * Transforms to:
   * 1. Fan → Creator: 100 (total payment)
   * 2. Creator → Platform: 10 (platform fee)
   * 3. Creator → Agent: 10 (agent commission)
   */
  private transformTransactionToLedgerRows(tx: Transaction): LedgerRowDto[] {
  
    const createdAt = this.toIstIsoString(tx.createdAt);
    
    if (!tx.paymentSplits || tx.paymentSplits.length === 0) {
      // If no splits, create a single row: Fan → Creator
      return [{
        transactionId: tx.id,
        originalTxHash: tx.txHash,
        transactionType: tx.transactionType,
        transactionStatus: tx.status,
        createdAt,
        logicalFromId: tx.fromId,
        logicalToId: tx.toId,
        logicalFromRole: 'fan',
        logicalToRole: 'creator',
        amountCrypto: tx.totalAmountCrypto,
        amountUsd: tx.totalAmountUsd,
        cryptoSymbol: tx.cryptoSymbol,
        percentage: 100,
        creatorId: tx.toId,
        agentId: null,
        agentRelationshipId: null,
        platformFee: '0',
        subscriptionId: tx.subscriptionId,
        tierId: tx.tierId,
        contentId: tx.referencedContentId,
        chainNetwork: tx.chainNetwork,
      }];
    }

    const rows: LedgerRowDto[] = [];
    const creatorId = tx.toId;

    // Find creator split
    const creatorSplit = tx.paymentSplits.find(s => s.recipientType === 'creator');
    const platformSplit = tx.paymentSplits.find(s => s.recipientType === 'platform');
    const agentSplit = tx.paymentSplits.find(s => s.recipientType === 'agent');

    // Row 1: Fan → Creator (total payment)
    rows.push({
      transactionId: tx.id,
      originalTxHash: tx.txHash,
      transactionType: tx.transactionType,
      transactionStatus: tx.status,
      createdAt,
      logicalFromId: tx.fromId, // Fan
      logicalToId: creatorId, // Creator
      logicalFromRole: 'fan',
      logicalToRole: 'creator',
      amountCrypto: tx.totalAmountCrypto, // Full amount
      amountUsd: tx.totalAmountUsd,
      cryptoSymbol: tx.cryptoSymbol,
      percentage: 100,
      creatorId: creatorId,
      agentId: null,
      agentRelationshipId: null,
      platformFee: '0',
      subscriptionId: tx.subscriptionId,
      tierId: tx.tierId,
      contentId: tx.referencedContentId,
      chainNetwork: tx.chainNetwork,
    });

    // Row 2: Creator → Platform (platform fee)
    if (platformSplit) {
      rows.push({
        transactionId: tx.id,
        originalTxHash: tx.txHash,
        transactionType: tx.transactionType,
        transactionStatus: tx.status,
        createdAt,
        logicalFromId: creatorId, // Creator pays platform
        logicalToId: null, // Platform (no user ID)
        logicalFromRole: 'creator',
        logicalToRole: 'platform',
        amountCrypto: platformSplit.amountCrypto,
        amountUsd: platformSplit.amountUsd,
        cryptoSymbol: tx.cryptoSymbol,
        percentage: platformSplit.percentage,
        creatorId: creatorId,
        agentId: null,
        agentRelationshipId: null,
        platformFee: platformSplit.amountCrypto,
        subscriptionId: tx.subscriptionId,
        tierId: tx.tierId,
        contentId: tx.referencedContentId,
        chainNetwork: tx.chainNetwork,
      });
    }

    // Row 3: Creator → Agent (agent commission)
    if (agentSplit && agentSplit.recipientId) {
      rows.push({
        transactionId: tx.id,
        originalTxHash: tx.txHash,
        transactionType: tx.transactionType,
        transactionStatus: tx.status,
        createdAt,
        logicalFromId: creatorId, // Creator pays agent
        logicalToId: agentSplit.recipientId, // Agent
        logicalFromRole: 'creator',
        logicalToRole: 'agent',
        amountCrypto: agentSplit.amountCrypto,
        amountUsd: agentSplit.amountUsd,
        cryptoSymbol: tx.cryptoSymbol,
        percentage: agentSplit.percentage,
        creatorId: creatorId,
        agentId: agentSplit.recipientId,
        agentRelationshipId: agentSplit.agentRelationshipId || null,
        platformFee: '0',
        subscriptionId: tx.subscriptionId,
        tierId: tx.tierId,
        contentId: tx.referencedContentId,
        chainNetwork: tx.chainNetwork,
      });
    }

    return rows;
  }

  /**
   * Get virtual ledger with filtering and pagination
   */
  async getLedger(filters: {
    startDate?: string;
    endDate?: string;
    transactionType?: TransactionType;
    transactionStatus?: TransactionStatus;
    creatorId?: string;
    creatorEmail?: string;
    creatorUserId?: string;
    agentId?: string;
    agentEmail?: string;
    agentUserId?: string;
    logicalToRole?: 'creator' | 'agent' | 'platform';
    page?: number;
    pageSize?: number;
  }): Promise<LedgerResponseDto> {
    const {
      startDate,
      endDate,
      transactionType,
      transactionStatus,
      creatorId,
      creatorEmail,
      creatorUserId,
      agentId,
      agentEmail,
      agentUserId,
      logicalToRole,
      page = 1,
      pageSize = 20,
    } = filters;

    // Resolve email/userId to actual IDs
    let resolvedCreatorId = creatorId;
    if (!resolvedCreatorId && (creatorEmail || creatorUserId)) {
      resolvedCreatorId = await this.resolveUserId(creatorEmail || creatorUserId);
    }

    let resolvedAgentId = agentId;
    if (!resolvedAgentId && (agentEmail || agentUserId)) {
      resolvedAgentId = await this.resolveUserId(agentEmail || agentUserId);
    }

    // Build base query
    const qb = this.transactionRepo
      .createQueryBuilder('tx')
      .where('tx.payment_splits IS NOT NULL')
      .andWhere('jsonb_array_length(tx.payment_splits) > 0');

    // Apply filters
    if (transactionType) {
      qb.andWhere('tx.transaction_type = :transactionType', { transactionType });
    }

    if (transactionStatus) {
      qb.andWhere('tx.status = :status', { status: transactionStatus });
    }

    if (startDate) {
      qb.andWhere('tx.created_at >= :startDate', { startDate: new Date(startDate) });
    }

    if (endDate) {
      qb.andWhere('tx.created_at <= :endDate', { endDate: new Date(endDate) });
    }

    if (resolvedCreatorId) {
      qb.andWhere('tx.to_id = :creatorId', { creatorId: resolvedCreatorId });
    }

    // Filter by agent in paymentSplits (JSONB query)
    if (resolvedAgentId) {
      qb.andWhere(
        `tx.payment_splits @> :agentFilter::jsonb`,
        { agentFilter: JSON.stringify([{ recipientType: 'agent', recipientId: resolvedAgentId }]) },
      );
    }

    // Filter by recipient role in paymentSplits
    if (logicalToRole) {
      qb.andWhere(
        `tx.payment_splits @> :roleFilter::jsonb`,
        { roleFilter: JSON.stringify([{ recipientType: logicalToRole }]) },
      );
    }

    // Order and paginate
    qb.orderBy('tx.created_at', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [transactions, total] = await qb.getManyAndCount();

    // Transform to ledger rows
    const allRows: LedgerRowDto[] = [];
    transactions.forEach(tx => {
      const rows = this.transformTransactionToLedgerRows(tx);
      allRows.push(...rows);
    });

    // Calculate summary
    const totalAmountCrypto = allRows.reduce((sum, row) => {
      return sum + parseFloat(row.amountCrypto || '0');
    }, 0).toFixed(8);

    const totalAmountUsd = allRows.reduce((sum, row) => {
      return sum + parseFloat(row.amountUsd || '0');
    }, 0).toFixed(2);

    const response: LedgerResponseDto = {
      rows: allRows,
      total: allRows.length,
      page,
      pageSize,
      totalPages: Math.ceil(allRows.length / pageSize),
      summary: {
        totalAmountCrypto,
        totalAmountUsd: totalAmountUsd !== '0.00' ? totalAmountUsd : null,
        totalRows: allRows.length,
      },
    };
    
    // Remove amountUsd fields from response
    return this.removeAmountUsd(response) as LedgerResponseDto;
  }

  /**
   * Get agent earnings (total and by creator)
   * Uses optimized PostgreSQL JSONB queries
   */
  async getAgentEarnings(
    agentId: string,
    startDate?: string,
    endDate?: string,
  ): Promise<AgentEarningsDto> {
    // Build query to find all transactions with agent splits
    // Use parameterized query to prevent SQL injection
    const agentFilter = JSON.stringify([{ recipientType: 'agent', recipientId: agentId }]);
    
    let query = `
      SELECT 
        tx.id,
        tx.payment_splits,
        tx.transaction_type,
        tx.created_at,
        tx.to_id as creator_id,
        tx.total_amount_crypto,
        tx.total_amount_usd,
        tx.crypto_symbol
      FROM transactions tx
      WHERE tx.payment_splits @> $1::jsonb
        AND tx.status = 'success'
    `;

    const params: any[] = [agentFilter];
    if (startDate) {
      query += ` AND tx.created_at >= $${params.length + 1}`;
      params.push(new Date(startDate));
    }
    if (endDate) {
      query += ` AND tx.created_at <= $${params.length + 1}`;
      params.push(new Date(endDate));
    }

    query += ` ORDER BY tx.created_at DESC`;

    const transactions = await this.dataSource.query(query, params);

    // Get agent user info
    const agent = await this.userRepo.findOne({ where: { id: agentId } });
    const agentName = agent
      ? `${agent.firstName || ''} ${agent.lastName || ''}`.trim() || agent.username
      : 'Unknown Agent';

    // Aggregate earnings
    let totalEarningsCrypto = 0;
    let totalEarningsUsd = 0;
    const earningsByCreator = new Map<string, {
      creatorId: string;
      earningsCrypto: number;
      earningsUsd: number;
      transactionCount: number;
    }>();
    const earningsByType = new Map<string, {
      earningsCrypto: number;
      earningsUsd: number;
      transactionCount: number;
    }>();

    for (const tx of transactions) {
      const paymentSplits: PaymentSplit[] = tx.payment_splits || [];
      const agentSplit = paymentSplits.find(s => 
        s.recipientType === 'agent' && s.recipientId === agentId
      );

      if (agentSplit) {
        const amountCrypto = parseFloat(agentSplit.amountCrypto || '0');
        const amountUsd = parseFloat(agentSplit.amountUsd || '0');

        totalEarningsCrypto += amountCrypto;
        totalEarningsUsd += amountUsd;

        // By creator
        const creatorId = tx.creator_id;
        if (!earningsByCreator.has(creatorId)) {
          earningsByCreator.set(creatorId, {
            creatorId,
            earningsCrypto: 0,
            earningsUsd: 0,
            transactionCount: 0,
          });
        }
        const creatorEarnings = earningsByCreator.get(creatorId)!;
        creatorEarnings.earningsCrypto += amountCrypto;
        creatorEarnings.earningsUsd += amountUsd;
        creatorEarnings.transactionCount += 1;

        // By type
        const txType = tx.transaction_type;
        if (!earningsByType.has(txType)) {
          earningsByType.set(txType, {
            earningsCrypto: 0,
            earningsUsd: 0,
            transactionCount: 0,
          });
        }
        const typeEarnings = earningsByType.get(txType)!;
        typeEarnings.earningsCrypto += amountCrypto;
        typeEarnings.earningsUsd += amountUsd;
        typeEarnings.transactionCount += 1;
      }
    }

    // Get creator names
    const creatorIds = Array.from(earningsByCreator.keys());
    const creators = await this.userRepo.find({
      where: creatorIds.map(id => ({ id })),
    });
    const creatorMap = new Map(creators.map(c => [c.id, c]));

    const response: AgentEarningsDto = {
      agentId,
      agentName: agentName || 'Unknown Agent',
      totalEarningsCrypto: totalEarningsCrypto.toFixed(8),
      totalEarningsUsd: totalEarningsUsd > 0 ? totalEarningsUsd.toFixed(2) : null,
      transactionCount: transactions.length,
      earningsByCreator: Array.from(earningsByCreator.values()).map(earnings => {
        const creator = creatorMap.get(earnings.creatorId);
        let creatorName = 'Unknown';
        if (creator) {
          const fullName = `${creator.firstName || ''} ${creator.lastName || ''}`.trim();
          creatorName = fullName || creator.username || 'Unknown';
        }
        return {
          creatorId: earnings.creatorId,
          creatorName,
          earningsCrypto: earnings.earningsCrypto.toFixed(8),
          earningsUsd: earnings.earningsUsd > 0 ? earnings.earningsUsd.toFixed(2) : null,
          transactionCount: earnings.transactionCount,
        };
      }),
      earningsByType: Array.from(earningsByType.entries()).map(([type, earnings]) => ({
        transactionType: type,
        earningsCrypto: earnings.earningsCrypto.toFixed(8),
        earningsUsd: earnings.earningsUsd > 0 ? earnings.earningsUsd.toFixed(2) : null,
        transactionCount: earnings.transactionCount,
      })),
    };
    
    // Remove null amountUsd fields from response
    return this.removeAmountUsd(response) as AgentEarningsDto;
  }

  /**
   * Get creator earnings (total, by type, by period)
   */
  async getCreatorEarnings(
    creatorId: string,
    startDate?: string,
    endDate?: string,
  ): Promise<CreatorEarningsDto> {
    const qb = this.transactionRepo
      .createQueryBuilder('tx')
      .where('tx.to_id = :creatorId', { creatorId })
      .andWhere('tx.status = :status', { status: TransactionStatus.SUCCESS })
      .andWhere('tx.payment_splits IS NOT NULL');

    if (startDate) {
      qb.andWhere('tx.created_at >= :startDate', { startDate: new Date(startDate) });
    }
    if (endDate) {
      qb.andWhere('tx.created_at <= :endDate', { endDate: new Date(endDate) });
    }

    const transactions = await qb.orderBy('tx.created_at', 'DESC').getMany();

    // Get creator info
    const creator = await this.userRepo.findOne({ where: { id: creatorId } });
    const creatorName = creator
      ? `${creator.firstName || ''} ${creator.lastName || ''}`.trim() || creator.username
      : 'Unknown Creator';

    // Aggregate earnings
    let totalEarningsCrypto = 0;
    let totalEarningsUsd = 0;
    const earningsByType = new Map<string, {
      earningsCrypto: number;
      earningsUsd: number;
      transactionCount: number;
    }>();
    const earningsByPeriod = new Map<string, {
      earningsCrypto: number;
      earningsUsd: number;
      transactionCount: number;
    }>();

    for (const tx of transactions) {
      if (!tx.paymentSplits) continue;

      const creatorSplit = tx.paymentSplits.find(s => s.recipientType === 'creator');
      if (creatorSplit) {
        const amountCrypto = parseFloat(creatorSplit.amountCrypto || '0');
        const amountUsd = parseFloat(creatorSplit.amountUsd || '0');

        totalEarningsCrypto += amountCrypto;
        totalEarningsUsd += amountUsd;

        // By type
        const txType = tx.transactionType;
        if (!earningsByType.has(txType)) {
          earningsByType.set(txType, {
            earningsCrypto: 0,
            earningsUsd: 0,
            transactionCount: 0,
          });
        }
        const typeEarnings = earningsByType.get(txType)!;
        typeEarnings.earningsCrypto += amountCrypto;
        typeEarnings.earningsUsd += amountUsd;
        typeEarnings.transactionCount += 1;

        // By period (monthly)
        const period = tx.createdAt.toISOString().substring(0, 7); // '2025-01'
        if (!earningsByPeriod.has(period)) {
          earningsByPeriod.set(period, {
            earningsCrypto: 0,
            earningsUsd: 0,
            transactionCount: 0,
          });
        }
        const periodEarnings = earningsByPeriod.get(period)!;
        periodEarnings.earningsCrypto += amountCrypto;
        periodEarnings.earningsUsd += amountUsd;
        periodEarnings.transactionCount += 1;
      }
    }

    const response: CreatorEarningsDto = {
      creatorId,
      creatorName: creatorName || 'Unknown Creator',
      totalEarningsCrypto: totalEarningsCrypto.toFixed(8),
      totalEarningsUsd: totalEarningsUsd > 0 ? totalEarningsUsd.toFixed(2) : null,
      transactionCount: transactions.length,
      earningsByType: Array.from(earningsByType.entries())
        .filter(([type]) => ['subscription', 'ppv', 'tip'].includes(type))
        .map(([type, earnings]) => ({
          transactionType: type as 'subscription' | 'ppv' | 'tip',
          earningsCrypto: earnings.earningsCrypto.toFixed(8),
          earningsUsd: earnings.earningsUsd > 0 ? earnings.earningsUsd.toFixed(2) : null,
          transactionCount: earnings.transactionCount,
        })),
      earningsByPeriod: Array.from(earningsByPeriod.entries())
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([period, earnings]) => ({
          period,
          earningsCrypto: earnings.earningsCrypto.toFixed(8),
          earningsUsd: earnings.earningsUsd > 0 ? earnings.earningsUsd.toFixed(2) : null,
          transactionCount: earnings.transactionCount,
        })),
    };
    
    // Remove null amountUsd fields from response
    return this.removeAmountUsd(response) as CreatorEarningsDto;
  }

  /**
   * Get platform fees collected
   */
  async getPlatformFees(
    startDate?: string,
    endDate?: string,
    groupBy: 'day' | 'month' = 'day',
  ): Promise<PlatformFeeDto> {
    // Use parameterized query to prevent SQL injection
    const platformFilter = JSON.stringify([{ recipientType: 'platform' }]);
    
    let query = `
      SELECT 
        tx.id,
        tx.payment_splits,
        tx.transaction_type,
        tx.created_at,
        tx.total_amount_crypto,
        tx.total_amount_usd,
        tx.crypto_symbol
      FROM transactions tx
      WHERE tx.payment_splits @> $1::jsonb
        AND tx.status = 'success'
    `;

    const params: any[] = [platformFilter];
    if (startDate) {
      query += ` AND tx.created_at >= $${params.length + 1}`;
      params.push(new Date(startDate));
    }
    if (endDate) {
      query += ` AND tx.created_at <= $${params.length + 1}`;
      params.push(new Date(endDate));
    }

    query += ` ORDER BY tx.created_at DESC`;

    const transactions = await this.dataSource.query(query, params);

    let totalFeeCrypto = 0;
    let totalFeeUsd = 0;
    const feesByPeriod = new Map<string, {
      feeCrypto: number;
      feeUsd: number;
      transactionCount: number;
    }>();
    const feesByType = new Map<string, {
      feeCrypto: number;
      feeUsd: number;
      transactionCount: number;
    }>();

    for (const tx of transactions) {
      const paymentSplits: PaymentSplit[] = tx.payment_splits || [];
      const platformSplit = paymentSplits.find(s => s.recipientType === 'platform');

      if (platformSplit) {
        const feeCrypto = parseFloat(platformSplit.amountCrypto || '0');
        const feeUsd = parseFloat(platformSplit.amountUsd || '0');

        totalFeeCrypto += feeCrypto;
        totalFeeUsd += feeUsd;

        // By period
        const date = new Date(tx.created_at);
        const period = groupBy === 'day'
          ? date.toISOString().substring(0, 10) // '2025-01-15'
          : date.toISOString().substring(0, 7); // '2025-01'

        if (!feesByPeriod.has(period)) {
          feesByPeriod.set(period, {
            feeCrypto: 0,
            feeUsd: 0,
            transactionCount: 0,
          });
        }
        const periodFees = feesByPeriod.get(period)!;
        periodFees.feeCrypto += feeCrypto;
        periodFees.feeUsd += feeUsd;
        periodFees.transactionCount += 1;

        // By type
        const txType = tx.transaction_type;
        if (!feesByType.has(txType)) {
          feesByType.set(txType, {
            feeCrypto: 0,
            feeUsd: 0,
            transactionCount: 0,
          });
        }
        const typeFees = feesByType.get(txType)!;
        typeFees.feeCrypto += feeCrypto;
        typeFees.feeUsd += feeUsd;
        typeFees.transactionCount += 1;
      }
    }

    const response: PlatformFeeDto = {
      totalFeeCrypto: totalFeeCrypto.toFixed(8),
      totalFeeUsd: totalFeeUsd > 0 ? totalFeeUsd.toFixed(2) : null,
      transactionCount: transactions.length,
      feesByPeriod: Array.from(feesByPeriod.entries())
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([period, fees]) => ({
          period,
          feeCrypto: fees.feeCrypto.toFixed(8),
          feeUsd: fees.feeUsd > 0 ? fees.feeUsd.toFixed(2) : null,
          transactionCount: fees.transactionCount,
        })),
      feesByType: Array.from(feesByType.entries()).map(([type, fees]) => ({
        transactionType: type,
        feeCrypto: fees.feeCrypto.toFixed(8),
        feeUsd: fees.feeUsd > 0 ? fees.feeUsd.toFixed(2) : null,
        transactionCount: fees.transactionCount,
      })),
    };
    
    // Remove null amountUsd fields from response
    return this.removeAmountUsd(response) as PlatformFeeDto;
  }

  /**
   * Get complete money flow for a single transaction
   */
  async getTransactionFlow(txHash: string): Promise<TransactionFlowDto> {
    const transaction = await this.transactionRepo.findOne({
      where: { txHash },
      relations: ['fromUser', 'toUser'],
    });

    if (!transaction) {
      throw new NotFoundException(`Transaction not found: ${txHash}`);
    }

    const ledgerRows = this.transformTransactionToLedgerRows(transaction);

    // Get user names for flows
    const userIds = new Set<string>();
    ledgerRows.forEach(row => {
      if (row.logicalFromId) userIds.add(row.logicalFromId);
      if (row.logicalToId) userIds.add(row.logicalToId);
    });

    const users = await this.userRepo.find({
      where: Array.from(userIds).map(id => ({ id })),
    });
    const userMap = new Map(users.map(u => [u.id, u]));

    const flows = ledgerRows.map((row, index) => {
      const fromUser = row.logicalFromId ? userMap.get(row.logicalFromId) : null;
      const toUser = row.logicalToId ? userMap.get(row.logicalToId) : null;

      let description = '';
      if (row.logicalToRole === 'creator') {
        description = `Fan payment to creator`;
      } else if (row.logicalToRole === 'platform') {
        description = `Platform fee`;
      } else if (row.logicalToRole === 'agent') {
        description = `Agent commission`;
      }

      return {
        step: index + 1,
        fromId: row.logicalFromId,
        fromRole: row.logicalFromRole,
        fromName: fromUser
          ? `${fromUser.firstName || ''} ${fromUser.lastName || ''}`.trim() || fromUser.username
          : null,
        toId: row.logicalToId,
        toRole: row.logicalToRole,
        toName: toUser
          ? `${toUser.firstName || ''} ${toUser.lastName || ''}`.trim() || toUser.username
          : row.logicalToRole === 'platform' ? 'Platform' : null,
        amountCrypto: row.amountCrypto,
        amountUsd: row.amountUsd,
        percentage: row.percentage,
        description,
      };
    });

   
    const createdAt = this.toIstIsoString(transaction.createdAt);
    
    const response: TransactionFlowDto = {
      transactionId: transaction.id,
      txHash: transaction.txHash,
      transactionType: transaction.transactionType,
      totalAmountCrypto: transaction.totalAmountCrypto,
      totalAmountUsd: transaction.totalAmountUsd,
      createdAt,
      flows,
    };
    
    // Remove null amountUsd fields from response
    return this.removeAmountUsd(response) as TransactionFlowDto;
  }
}
