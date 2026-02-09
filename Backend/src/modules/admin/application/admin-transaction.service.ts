import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In, FindOptionsWhere, ILike } from 'typeorm';
import {
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../../transactions/domain/transaction.entity';
import { User, UserRole } from '../../user/domain/user.entity';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { TransactionFilterDto } from '../dto/transaction-filter.dto';
import {
  AddTransactionNoteDto,
  ResolveTransactionDto,
  RetryTransactionDto,
  RefundTransactionDto,
  UpdateTransactionStatusDto,
} from '../dto/transaction-action.dto';

export interface TransactionStats {
  totalTransactions: number;
  totalVolume: number;
  byStatus: Record<string, { count: number; volume: number }>;
  byType: Record<string, { count: number; volume: number }>;
  failedTransactions: number;
  pendingTransactions: number;
  needsResolution: number;
}

export interface TransactionListResponse {
  items: any[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  stats?: TransactionStats;
}

@Injectable()
export class AdminTransactionService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
  ) {}

  /**
   * Get all transactions with advanced filtering
   */
  async getAllTransactions(
    filters: TransactionFilterDto,
  ): Promise<TransactionListResponse> {
    const {
      transactionType,
      status,
      userRole,
      userId,
      fromId,
      toId,
      startDate,
      endDate,
      txHash,
      minAmount,
      maxAmount,
      hasFailureReason,
      needsResolution,
      page = 1,
      pageSize = 20,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = filters;

    const qb = this.transactionRepo
      .createQueryBuilder('tx')
      .leftJoinAndSelect('tx.fromUser', 'fromUser')
      .leftJoinAndSelect('tx.toUser', 'toUser')
      .leftJoinAndSelect('tx.referencedContent', 'content')
      .leftJoinAndSelect('tx.subscription', 'subscription')
      .leftJoinAndSelect('tx.tier', 'tier');

    // Apply filters
    if (transactionType) {
      qb.andWhere('tx.transactionType = :transactionType', { transactionType });
    }

    if (status) {
      qb.andWhere('tx.status = :status', { status });
    }

    if (txHash) {
      qb.andWhere('tx.txHash ILIKE :txHash', { txHash: `%${txHash}%` });
    }

    if (fromId) {
      qb.andWhere('tx.fromId = :fromId', { fromId });
    }

    if (toId) {
      qb.andWhere('tx.toId = :toId', { toId });
    }

    // Filter by user (either from or to)
    if (userId) {
      qb.andWhere('(tx.fromId = :userId OR tx.toId = :userId)', { userId });
    }

    // Filter by user role
    if (userRole) {
      qb.andWhere('(fromUser.role = :userRole OR toUser.role = :userRole)', {
        userRole,
      });
    }

    if (startDate) {
      qb.andWhere('tx.createdAt >= :startDate', {
        startDate: new Date(startDate),
      });
    }

    if (endDate) {
      qb.andWhere('tx.createdAt <= :endDate', { endDate: new Date(endDate) });
    }

    if (minAmount !== undefined) {
      qb.andWhere('CAST(tx.totalAmountUsd AS DECIMAL) >= :minAmount', {
        minAmount,
      });
    }

    if (maxAmount !== undefined) {
      qb.andWhere('CAST(tx.totalAmountUsd AS DECIMAL) <= :maxAmount', {
        maxAmount,
      });
    }

    if (hasFailureReason === true) {
      qb.andWhere('tx.failureReason IS NOT NULL');
    }

    if (needsResolution === true) {
      qb.andWhere('tx.status IN (:...needsResolutionStatuses)', {
        needsResolutionStatuses: [
          TransactionStatus.FAILED,
          TransactionStatus.PENDING,
        ],
      });
      qb.andWhere('tx.resolvedAt IS NULL');
    }

    // Sorting
    const validSortFields = [
      'createdAt',
      'updatedAt',
      'totalAmountUsd',
      'status',
      'transactionType',
    ];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    qb.orderBy(`tx.${sortField}`, sortOrder);

    // Pagination
    const skip = (page - 1) * pageSize;
    qb.skip(skip).take(pageSize);

    const [items, total] = await qb.getManyAndCount();

    // Map to response format
    const mappedItems = items.map((tx) => this.mapTransactionToResponse(tx));

    return {
      items: mappedItems,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * Get transaction statistics
   */
  async getTransactionStats(
    startDate?: string,
    endDate?: string,
  ): Promise<TransactionStats> {
    const qb = this.transactionRepo.createQueryBuilder('tx');

    if (startDate) {
      qb.andWhere('tx.createdAt >= :startDate', {
        startDate: new Date(startDate),
      });
    }
    if (endDate) {
      qb.andWhere('tx.createdAt <= :endDate', { endDate: new Date(endDate) });
    }

    const transactions = await qb.getMany();

    const byStatus: Record<string, { count: number; volume: number }> = {};
    const byType: Record<string, { count: number; volume: number }> = {};
    let totalVolume = 0;
    let failedTransactions = 0;
    let pendingTransactions = 0;
    let needsResolution = 0;

    transactions.forEach((tx) => {
      const amount = Number(tx.totalAmountUsd || tx.totalAmountCrypto || 0);
      totalVolume += amount;

      // By status
      if (!byStatus[tx.status]) {
        byStatus[tx.status] = { count: 0, volume: 0 };
      }
      byStatus[tx.status].count++;
      byStatus[tx.status].volume += amount;

      // By type
      if (!byType[tx.transactionType]) {
        byType[tx.transactionType] = { count: 0, volume: 0 };
      }
      byType[tx.transactionType].count++;
      byType[tx.transactionType].volume += amount;

      // Counts
      if (tx.status === TransactionStatus.FAILED) failedTransactions++;
      if (tx.status === TransactionStatus.PENDING) pendingTransactions++;
      if (
        (tx.status === TransactionStatus.FAILED ||
          tx.status === TransactionStatus.PENDING) &&
        !tx.resolvedAt
      ) {
        needsResolution++;
      }
    });

    return {
      totalTransactions: transactions.length,
      totalVolume: Math.round(totalVolume * 100) / 100,
      byStatus,
      byType,
      failedTransactions,
      pendingTransactions,
      needsResolution,
    };
  }

  /**
   * Get single transaction by ID with full details
   */
  async getTransactionById(id: string): Promise<any> {
    const transaction = await this.transactionRepo.findOne({
      where: { id },
      relations: [
        'fromUser',
        'toUser',
        'referencedContent',
        'subscription',
        'tier',
      ],
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return this.mapTransactionToDetailedResponse(transaction);
  }

  /**
   * Get user's full transaction history
   */
  async getUserTransactionHistory(
    userId: string,
    page: number = 1,
    pageSize: number = 20,
  ): Promise<TransactionListResponse> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const [items, total] = await this.transactionRepo.findAndCount({
      where: [{ fromId: userId }, { toId: userId }],
      relations: ['fromUser', 'toUser', 'referencedContent', 'subscription'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    const mappedItems = items.map((tx) => ({
      ...this.mapTransactionToResponse(tx),
      direction: tx.fromId === userId ? 'outgoing' : 'incoming',
    }));

    return {
      items: mappedItems,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * Get failed transactions
   */
  async getFailedTransactions(
    page: number = 1,
    pageSize: number = 20,
  ): Promise<TransactionListResponse> {
    const [items, total] = await this.transactionRepo.findAndCount({
      where: { status: TransactionStatus.FAILED },
      relations: ['fromUser', 'toUser'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      items: items.map((tx) => this.mapTransactionToResponse(tx)),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * Get transactions that succeeded but didn't update subscription status
   */
  async getStuckTransactions(
    page: number = 1,
    pageSize: number = 20,
  ): Promise<TransactionListResponse> {
    // Find successful subscription transactions where subscription status is not active
    const qb = this.transactionRepo
      .createQueryBuilder('tx')
      .leftJoinAndSelect('tx.fromUser', 'fromUser')
      .leftJoinAndSelect('tx.toUser', 'toUser')
      .leftJoinAndSelect('tx.subscription', 'subscription')
      .where('tx.status = :status', { status: TransactionStatus.SUCCESS })
      .andWhere('tx.transactionType = :type', {
        type: TransactionType.SUBSCRIPTION,
      })
      .andWhere('tx.subscriptionId IS NOT NULL')
      .andWhere(
        "(subscription.status IS NULL OR subscription.status != 'active')",
      )
      .orderBy('tx.createdAt', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize);

    const [items, total] = await qb.getManyAndCount();

    return {
      items: items.map((tx) => ({
        ...this.mapTransactionToResponse(tx),
        subscriptionStatus: tx.subscription?.status || 'unknown',
        issue: 'Subscription not activated after successful payment',
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * Add internal note to a transaction
   */
  async addTransactionNote(
    transactionId: string,
    adminId: string,
    dto: AddTransactionNoteDto,
  ): Promise<any> {
    const transaction = await this.transactionRepo.findOne({
      where: { id: transactionId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const admin = await this.userRepo.findOne({ where: { id: adminId } });
    const adminName = admin
      ? `${admin.firstName || ''} ${admin.lastName || ''}`.trim() ||
        admin.username
      : 'Unknown Admin';

    // Append note with timestamp and admin info
    const timestamp = new Date().toISOString();
    const noteEntry = `[${timestamp}] ${adminName}: ${dto.note}`;

    const existingNotes = transaction.adminNotes || '';
    transaction.adminNotes = existingNotes
      ? `${existingNotes}\n\n${noteEntry}`
      : noteEntry;

    await this.transactionRepo.save(transaction);

    return {
      message: 'Note added successfully',
      transaction: this.mapTransactionToResponse(transaction),
    };
  }

  /**
   * Manually resolve a stuck/failed transaction
   */
  async resolveTransaction(
    transactionId: string,
    adminId: string,
    dto: ResolveTransactionDto,
  ): Promise<any> {
    const transaction = await this.transactionRepo.findOne({
      where: { id: transactionId },
      relations: ['subscription'],
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (transaction.resolvedAt) {
      throw new BadRequestException('Transaction has already been resolved');
    }

    // Update transaction
    transaction.status = dto.newStatus;
    transaction.resolutionType = dto.resolutionType;
    transaction.resolvedByAdminId = adminId;
    transaction.resolvedAt = new Date();

    if (dto.adminNotes) {
      const timestamp = new Date().toISOString();
      const noteEntry = `[${timestamp}] Resolution: ${dto.adminNotes}`;
      transaction.adminNotes = transaction.adminNotes
        ? `${transaction.adminNotes}\n\n${noteEntry}`
        : noteEntry;
    }

    await this.transactionRepo.save(transaction);

    // If resolving as success and it's a subscription transaction, activate the subscription
    if (
      dto.newStatus === TransactionStatus.SUCCESS &&
      transaction.transactionType === TransactionType.SUBSCRIPTION &&
      transaction.subscriptionId
    ) {
      await this.subscriptionRepo.update(
        { id: Number(transaction.subscriptionId) },
        { status: 'active' },
      );
    }

    return {
      message: 'Transaction resolved successfully',
      transaction: await this.getTransactionById(transactionId),
    };
  }

  /**
   * Retry a transaction webhook update
   */
  async retryTransaction(
    transactionId: string,
    adminId: string,
    dto: RetryTransactionDto,
  ): Promise<any> {
    const transaction = await this.transactionRepo.findOne({
      where: { id: transactionId },
      relations: ['subscription'],
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (transaction.status === TransactionStatus.SUCCESS) {
      throw new BadRequestException('Cannot retry a successful transaction');
    }

    // Increment retry count
    transaction.retryCount = (transaction.retryCount || 0) + 1;
    transaction.lastRetryAt = new Date();

    if (dto.adminNotes) {
      const timestamp = new Date().toISOString();
      const noteEntry = `[${timestamp}] Retry #${transaction.retryCount}: ${dto.adminNotes}`;
      transaction.adminNotes = transaction.adminNotes
        ? `${transaction.adminNotes}\n\n${noteEntry}`
        : noteEntry;
    }

    // Here you would typically call your payment processor to check/retry the transaction
    // For now, we'll just update the transaction status to processing
    transaction.status = TransactionStatus.PROCESSING;

    await this.transactionRepo.save(transaction);

    // TODO: Implement actual webhook retry logic
    // This would involve calling your blockchain verification service
    // or payment processor to recheck the transaction status

    return {
      message: 'Transaction retry initiated',
      retryCount: transaction.retryCount,
      transaction: this.mapTransactionToResponse(transaction),
    };
  }

  /**
   * Mark a transaction as refunded (ADMIN only - requires super admin permission check)
   */
  async refundTransaction(
    transactionId: string,
    adminId: string,
    adminRole: UserRole,
    dto: RefundTransactionDto,
  ): Promise<any> {
    // Only ADMIN (super admin) can refund, not SUB_ADMIN
    if (adminRole !== UserRole.ADMIN) {
      throw new ForbiddenException(
        'Only ADMIN can mark transactions as refunded',
      );
    }

    const transaction = await this.transactionRepo.findOne({
      where: { id: transactionId },
      relations: ['subscription'],
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (transaction.status === TransactionStatus.REFUNDED) {
      throw new BadRequestException('Transaction has already been refunded');
    }

    if (transaction.status !== TransactionStatus.SUCCESS) {
      throw new BadRequestException('Only successful transactions can be refunded');
    }

    // Update transaction
    transaction.status = TransactionStatus.REFUNDED;
    transaction.refundedByAdminId = adminId;
    transaction.refundedAt = new Date();
    transaction.refundReason = dto.refundReason;

    if (dto.adminNotes) {
      const timestamp = new Date().toISOString();
      const noteEntry = `[${timestamp}] Refund: ${dto.adminNotes}`;
      transaction.adminNotes = transaction.adminNotes
        ? `${transaction.adminNotes}\n\n${noteEntry}`
        : noteEntry;
    }

    await this.transactionRepo.save(transaction);

    // If it's a subscription transaction, deactivate the subscription
    if (
      transaction.transactionType === TransactionType.SUBSCRIPTION &&
      transaction.subscriptionId
    ) {
      await this.subscriptionRepo.update(
        { id: Number(transaction.subscriptionId) },
        { status: 'cancelled' },
      );
    }

    return {
      message: 'Transaction marked as refunded',
      transaction: await this.getTransactionById(transactionId),
    };
  }

  /**
   * Update transaction status
   */
  async updateTransactionStatus(
    transactionId: string,
    adminId: string,
    dto: UpdateTransactionStatusDto,
  ): Promise<any> {
    const transaction = await this.transactionRepo.findOne({
      where: { id: transactionId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const previousStatus = transaction.status;
    transaction.status = dto.status;

    if (dto.reason) {
      const timestamp = new Date().toISOString();
      const noteEntry = `[${timestamp}] Status changed from ${previousStatus} to ${dto.status}: ${dto.reason}`;
      transaction.adminNotes = transaction.adminNotes
        ? `${transaction.adminNotes}\n\n${noteEntry}`
        : noteEntry;
    }

    await this.transactionRepo.save(transaction);

    return {
      message: 'Transaction status updated',
      previousStatus,
      newStatus: dto.status,
      transaction: this.mapTransactionToResponse(transaction),
    };
  }

  /**
   * Get transactions by type
   */
  async getTransactionsByType(
    type: TransactionType,
    page: number = 1,
    pageSize: number = 20,
  ): Promise<TransactionListResponse> {
    const [items, total] = await this.transactionRepo.findAndCount({
      where: { transactionType: type },
      relations: ['fromUser', 'toUser'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      items: items.map((tx) => this.mapTransactionToResponse(tx)),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * Get transactions by status
   */
  async getTransactionsByStatus(
    status: TransactionStatus,
    page: number = 1,
    pageSize: number = 20,
  ): Promise<TransactionListResponse> {
    const [items, total] = await this.transactionRepo.findAndCount({
      where: { status },
      relations: ['fromUser', 'toUser'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      items: items.map((tx) => this.mapTransactionToResponse(tx)),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  // ==================== HELPER METHODS ====================

  private mapTransactionToResponse(tx: Transaction): any {
    return {
      id: tx.id,
      transactionType: tx.transactionType,
      status: tx.status,
      totalAmountCrypto: tx.totalAmountCrypto,
      totalAmountUsd: tx.totalAmountUsd,
      cryptoSymbol: tx.cryptoSymbol,
      chainNetwork: tx.chainNetwork,
      txHash: tx.txHash,
      fromId: tx.fromId,
      fromUser: tx.fromUser
        ? {
            id: tx.fromUser.id,
            email: tx.fromUser.email,
            username: tx.fromUser.username,
            role: tx.fromUser.role,
            fullName: `${tx.fromUser.firstName || ''} ${tx.fromUser.lastName || ''}`.trim(),
          }
        : null,
      toId: tx.toId,
      toUser: tx.toUser
        ? {
            id: tx.toUser.id,
            email: tx.toUser.email,
            username: tx.toUser.username,
            role: tx.toUser.role,
            fullName: `${tx.toUser.firstName || ''} ${tx.toUser.lastName || ''}`.trim(),
          }
        : null,
      referencedContentId: tx.referencedContentId,
      subscriptionId: tx.subscriptionId,
      tierId: tx.tierId,
      failureReason: tx.failureReason,
      retryCount: tx.retryCount,
      resolvedAt: tx.resolvedAt,
      resolutionType: tx.resolutionType,
      adminNotes: tx.adminNotes,
      createdAt: tx.createdAt,
      updatedAt: tx.updatedAt,
    };
  }

  private mapTransactionToDetailedResponse(tx: Transaction): any {
    return {
      ...this.mapTransactionToResponse(tx),
      paymentSplits: tx.paymentSplits,
      fromWallet: tx.fromWallet,
      confirmations: tx.confirmations,
      gasFee: tx.gasFee,
      resolvedByAdminId: tx.resolvedByAdminId,
      lastRetryAt: tx.lastRetryAt,
      refundedByAdminId: tx.refundedByAdminId,
      refundedAt: tx.refundedAt,
      refundReason: tx.refundReason,
      content: tx.referencedContent
        ? {
            id: tx.referencedContent.id,
            title: tx.referencedContent.title,
          }
        : null,
      subscription: tx.subscription
        ? {
            id: tx.subscription.id,
            status: tx.subscription.status,
            startDate: tx.subscription.startDate,
            endDate: tx.subscription.endDate,
          }
        : null,
      tier: tx.tier
        ? {
            id: tx.tier.id,
            name: tx.tier.name,
            billingCycle: tx.tier.billingCycle,
          }
        : null,
    };
  }
}

