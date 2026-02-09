import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction, TransactionStatus, TransactionType } from '../domain/transaction.entity';
import { User } from '../../user/domain/user.entity';

export interface FanTransactionHistoryItem {
  id: string;
  transactionType: TransactionType;
  status: TransactionStatus;
  amountCrypto: string;
  cryptoSymbol: string;
  amountUsd: string | null;
  createdAt: Date;
  creator: {
    id: string;
    username: string | null;
    email: string;
    profileImage: string | null;
  };
  subscription?: {
    id: string;
    tierName?: string | null;
  };
  content?: {
    id: string;
    title?: string | null;
  };
  txHash: string;
  chainNetwork: string;
}

@Injectable()
export class FanTransactionHistoryService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  /**
   * Get transaction history for a fan
   * Returns all transactions where the fan is the payer (fromId)
   * Includes subscriptions and PPV purchases
   */
  async getTransactionHistory(
    fanId: string,
    page: number = 1,
    pageSize: number = 20,
    transactionType?: TransactionType,
  ): Promise<{
    items: FanTransactionHistoryItem[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const skip = (page - 1) * pageSize;

    // Build query
    const queryBuilder = this.transactionRepo
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.toUser', 'creator')
      .leftJoinAndSelect('transaction.subscription', 'subscription')
      .leftJoinAndSelect('transaction.tier', 'tier')
      .leftJoinAndSelect('transaction.referencedContent', 'content')
      .where('transaction.fromId = :fanId', { fanId })
      .andWhere('transaction.transactionType IN (:...types)', {
        types: [TransactionType.SUBSCRIPTION, TransactionType.PPV, TransactionType.TIP],
      })
      .orderBy('transaction.createdAt', 'DESC');

    // Filter by transaction type if provided
    if (transactionType) {
      queryBuilder.andWhere('transaction.transactionType = :transactionType', {
        transactionType,
      });
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Get paginated results
    const transactions = await queryBuilder.skip(skip).take(pageSize).getMany();

    // Map to response format
    const items: FanTransactionHistoryItem[] = transactions.map((tx) => ({
      id: tx.id,
      transactionType: tx.transactionType,
      status: tx.status,
      amountCrypto: tx.totalAmountCrypto,
      cryptoSymbol: tx.cryptoSymbol,
      amountUsd: tx.totalAmountUsd,
      createdAt: tx.createdAt,
      creator: {
        id: tx.toUser?.id || tx.toId,
        username: tx.toUser?.username || null,
        email: tx.toUser?.email || '',
        profileImage: tx.toUser?.profileImage || null,
      },
      subscription:
        tx.transactionType === TransactionType.SUBSCRIPTION && tx.subscription
          ? {
              id: tx.subscription.id.toString(),
              tierName: tx.tier?.name || null,
            }
          : undefined,
      content:
        tx.transactionType === TransactionType.PPV && tx.referencedContent
          ? {
              id: tx.referencedContent.id.toString(),
              title: tx.referencedContent.title || null,
            }
          : undefined,
      txHash: tx.txHash,
      chainNetwork: tx.chainNetwork,
    }));

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * Get transaction statistics for a fan
   */
  async getTransactionStats(fanId: string): Promise<{
    totalTransactions: number;
    totalSpentCrypto: string;
    totalSpentUsd: string | null;
    subscriptionsCount: number;
    ppvCount: number;
    tipsCount: number;
  }> {
    const transactions = await this.transactionRepo.find({
      where: {
        fromId: fanId,
        transactionType: TransactionType.SUBSCRIPTION,
        status: TransactionStatus.SUCCESS,
      },
    });

    const ppvTransactions = await this.transactionRepo.find({
      where: {
        fromId: fanId,
        transactionType: TransactionType.PPV,
        status: TransactionStatus.SUCCESS,
      },
    });

    const tipTransactions = await this.transactionRepo.find({
      where: {
        fromId: fanId,
        transactionType: TransactionType.TIP,
        status: TransactionStatus.SUCCESS,
      },
    });

    // Calculate totals
    const allTransactions = [...transactions, ...ppvTransactions, ...tipTransactions];

    const totalSpentCrypto = allTransactions.reduce((sum, tx) => {
      return sum + parseFloat(tx.totalAmountCrypto || '0');
    }, 0);

    const totalSpentUsd = allTransactions.reduce((sum, tx) => {
      return sum + (tx.totalAmountUsd ? parseFloat(tx.totalAmountUsd) : 0);
    }, 0);

    return {
      totalTransactions: allTransactions.length,
      totalSpentCrypto: totalSpentCrypto.toFixed(8),
      totalSpentUsd: totalSpentUsd > 0 ? totalSpentUsd.toFixed(2) : null,
      subscriptionsCount: transactions.length,
      ppvCount: ppvTransactions.length,
      tipsCount: tipTransactions.length,
    };
  }
}

