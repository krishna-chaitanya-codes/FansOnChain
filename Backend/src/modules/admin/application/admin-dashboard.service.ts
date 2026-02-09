import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { User, UserRole, UserStatus } from '../../user/domain/user.entity';
import {
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../../transactions/domain/transaction.entity';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { Content, ContentModerationStatus } from '../../content/domain/content.entity';
import {
  AgentCreatorRelationship,
  RelationshipStatus,
} from '../../agent/domain/agent-creator-relationship.entity';

export interface UserStats {
  totalUsers: number;
  totalFans: number;
  totalCreators: number;
  totalAgents: number;
  totalAdmins: number;
  totalSubAdmins: number;
  activeUsers: number;
  suspendedUsers: number;
  newUsersToday: number;
  newUsersThisWeek: number;
  newUsersThisMonth: number;
}

export interface AgentStats {
  totalAgents: number;
  totalCreatorsUnderAgents: number;
  totalCreatorsNotUnderAgents: number;
  activeAgentRelationships: number;
  pendingAgentRequests: number;
  averageAgentCommission: number;
  topAgentsByCreators: Array<{
    agentId: string;
    agentName: string;
    creatorCount: number;
  }>;
}

export interface FinancialStats {
  // Total amounts
  totalTransactionVolume: number;
  totalPlatformRevenue: number;
  totalCreatorEarnings: number;
  totalAgentEarnings: number;
  
  // By transaction type
  totalSubscriptionRevenue: number;
  totalPpvRevenue: number;
  totalTipRevenue: number;
  
  // Time-based
  revenueToday: number;
  revenueThisWeek: number;
  revenueThisMonth: number;
  
  // Platform fees
  platformFeeToday: number;
  platformFeeThisWeek: number;
  platformFeeThisMonth: number;
  
  // Transaction counts
  totalTransactions: number;
  successfulTransactions: number;
  pendingTransactions: number;
  failedTransactions: number;
}

export interface ContentStats {
  totalContent: number;
  approvedContent: number;
  pendingContent: number;
  rejectedContent: number;
  contentToday: number;
  contentThisWeek: number;
  contentThisMonth: number;
}

export interface SubscriptionStats {
  totalSubscriptions: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  cancelledSubscriptions: number;
  newSubscriptionsToday: number;
  newSubscriptionsThisWeek: number;
  newSubscriptionsThisMonth: number;
  averageSubscriptionValue: number;
}

export interface DashboardSummary {
  userStats: UserStats;
  agentStats: AgentStats;
  financialStats: FinancialStats;
  contentStats: ContentStats;
  subscriptionStats: SubscriptionStats;
  lastUpdated: Date;
}

@Injectable()
export class AdminDashboardService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
    @InjectRepository(AgentCreatorRelationship)
    private readonly agentRelationshipRepo: Repository<AgentCreatorRelationship>,
  ) {}

  /**
   * Get complete dashboard summary with all analytics
   */
  async getDashboardSummary(): Promise<DashboardSummary> {
    const [userStats, agentStats, financialStats, contentStats, subscriptionStats] =
      await Promise.all([
        this.getUserStats(),
        this.getAgentStats(),
        this.getFinancialStats(),
        this.getContentStats(),
        this.getSubscriptionStats(),
      ]);

    return {
      userStats,
      agentStats,
      financialStats,
      contentStats,
      subscriptionStats,
      lastUpdated: new Date(),
    };
  }

  /**
   * Get user statistics
   */
  async getUserStats(): Promise<UserStats> {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(now);
    monthStart.setDate(monthStart.getDate() - 30);

    const [
      totalUsers,
      totalFans,
      totalCreators,
      totalAgents,
      totalAdmins,
      totalSubAdmins,
      activeUsers,
      suspendedUsers,
      newUsersToday,
      newUsersThisWeek,
      newUsersThisMonth,
    ] = await Promise.all([
      this.userRepo.count(),
      this.userRepo.count({ where: { role: UserRole.FAN } }),
      this.userRepo.count({ where: { role: UserRole.CREATOR } }),
      this.userRepo.count({ where: { role: UserRole.AGENT } }),
      this.userRepo.count({ where: { role: UserRole.ADMIN } }),
      this.userRepo.count({ where: { role: UserRole.SUB_ADMIN } }),
      this.userRepo.count({ where: { status: UserStatus.ACTIVE } }),
      this.userRepo.count({ where: { status: UserStatus.SUSPENDED } }),
      this.userRepo.count({
        where: { createdAt: Between(todayStart, now) } as any,
      }),
      this.userRepo.count({
        where: { createdAt: Between(weekStart, now) } as any,
      }),
      this.userRepo.count({
        where: { createdAt: Between(monthStart, now) } as any,
      }),
    ]);

    return {
      totalUsers,
      totalFans,
      totalCreators,
      totalAgents,
      totalAdmins,
      totalSubAdmins,
      activeUsers,
      suspendedUsers,
      newUsersToday,
      newUsersThisWeek,
      newUsersThisMonth,
    };
  }

  /**
   * Get agent-related statistics
   */
  async getAgentStats(): Promise<AgentStats> {
    const totalAgents = await this.userRepo.count({
      where: { role: UserRole.AGENT },
    });

    const activeRelationships = await this.agentRelationshipRepo.count({
      where: { status: RelationshipStatus.ACTIVE },
    });

    const pendingRequests = await this.agentRelationshipRepo.count({
      where: { status: RelationshipStatus.PENDING },
    });

    // Get unique creators under agents
    const creatorsUnderAgents = await this.agentRelationshipRepo
      .createQueryBuilder('rel')
      .select('COUNT(DISTINCT rel.creator_id)', 'count')
      .where('rel.status = :status', { status: RelationshipStatus.ACTIVE })
      .getRawOne();

    const totalCreatorsUnderAgents = parseInt(creatorsUnderAgents?.count || '0', 10);

    // Get total creators
    const totalCreators = await this.userRepo.count({
      where: { role: UserRole.CREATOR },
    });

    const totalCreatorsNotUnderAgents = totalCreators - totalCreatorsUnderAgents;

    // Calculate average commission
    const avgCommission = await this.agentRelationshipRepo
      .createQueryBuilder('rel')
      .select('AVG(CAST(rel.commission_percent AS DECIMAL))', 'avg')
      .where('rel.status = :status', { status: RelationshipStatus.ACTIVE })
      .andWhere('rel.commission_percent IS NOT NULL')
      .getRawOne();

    const averageAgentCommission = parseFloat(avgCommission?.avg || '0');

    // Get top agents by creator count
    const topAgents = await this.agentRelationshipRepo
      .createQueryBuilder('rel')
      .select('rel.agent_id', 'agentId')
      .addSelect('COUNT(rel.creator_id)', 'creatorCount')
      .leftJoin('users', 'agent', 'agent.id = rel.agent_id')
      .addSelect("CONCAT(agent.first_name, ' ', agent.last_name)", 'agentName')
      .where('rel.status = :status', { status: RelationshipStatus.ACTIVE })
      .groupBy('rel.agent_id')
      .addGroupBy('agent.first_name')
      .addGroupBy('agent.last_name')
      .orderBy('COUNT(rel.creator_id)', 'DESC')
      .limit(10)
      .getRawMany();

    return {
      totalAgents,
      totalCreatorsUnderAgents,
      totalCreatorsNotUnderAgents,
      activeAgentRelationships: activeRelationships,
      pendingAgentRequests: pendingRequests,
      averageAgentCommission: Math.round(averageAgentCommission * 100) / 100,
      topAgentsByCreators: topAgents.map((a) => ({
        agentId: a.agentId,
        agentName: a.agentName?.trim() || 'Unknown',
        creatorCount: parseInt(a.creatorCount, 10),
      })),
    };
  }

  /**
   * Get financial statistics
   */
  async getFinancialStats(): Promise<FinancialStats> {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(now);
    monthStart.setDate(monthStart.getDate() - 30);

    // Get all successful transactions
    const allTransactions = await this.transactionRepo.find({
      where: {
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
      },
    });

    // Calculate totals from paymentSplits
    let totalTransactionVolume = 0;
    let totalPlatformRevenue = 0;
    let totalCreatorEarnings = 0;
    let totalAgentEarnings = 0;
    let totalSubscriptionRevenue = 0;
    let totalPpvRevenue = 0;
    let totalTipRevenue = 0;

    allTransactions.forEach((tx) => {
      const totalAmount = Number(tx.totalAmountUsd || tx.totalAmountCrypto || 0);
      totalTransactionVolume += totalAmount;

      // By transaction type
      if (tx.transactionType === TransactionType.SUBSCRIPTION) {
        totalSubscriptionRevenue += totalAmount;
      } else if (tx.transactionType === TransactionType.PPV) {
        totalPpvRevenue += totalAmount;
      } else if (tx.transactionType === TransactionType.TIP) {
        totalTipRevenue += totalAmount;
      }

      // Extract from paymentSplits
      if (tx.paymentSplits && Array.isArray(tx.paymentSplits)) {
        tx.paymentSplits.forEach((split) => {
          const amount = Number(split.amountUsd || split.amountCrypto || 0);
          if (split.recipientType === 'platform') {
            totalPlatformRevenue += amount;
          } else if (split.recipientType === 'creator') {
            totalCreatorEarnings += amount;
          } else if (split.recipientType === 'agent') {
            totalAgentEarnings += amount;
          }
        });
      }
    });

    // Time-based calculations
    const todayTransactions = allTransactions.filter(
      (tx) => tx.createdAt >= todayStart,
    );
    const weekTransactions = allTransactions.filter(
      (tx) => tx.createdAt >= weekStart,
    );
    const monthTransactions = allTransactions.filter(
      (tx) => tx.createdAt >= monthStart,
    );

    const revenueToday = this.calculateTotalVolume(todayTransactions);
    const revenueThisWeek = this.calculateTotalVolume(weekTransactions);
    const revenueThisMonth = this.calculateTotalVolume(monthTransactions);

    const platformFeeToday = this.calculatePlatformFee(todayTransactions);
    const platformFeeThisWeek = this.calculatePlatformFee(weekTransactions);
    const platformFeeThisMonth = this.calculatePlatformFee(monthTransactions);

    // Transaction counts
    const [successfulTransactions, pendingTransactions, failedTransactions] =
      await Promise.all([
        this.transactionRepo.count({ where: { status: TransactionStatus.SUCCESS } }),
        this.transactionRepo.count({ where: { status: TransactionStatus.PENDING } }),
        this.transactionRepo.count({ where: { status: TransactionStatus.FAILED } }),
      ]);

    const totalTransactions =
      successfulTransactions + pendingTransactions + failedTransactions;

    return {
      totalTransactionVolume: Math.round(totalTransactionVolume * 100) / 100,
      totalPlatformRevenue: Math.round(totalPlatformRevenue * 100) / 100,
      totalCreatorEarnings: Math.round(totalCreatorEarnings * 100) / 100,
      totalAgentEarnings: Math.round(totalAgentEarnings * 100) / 100,
      totalSubscriptionRevenue: Math.round(totalSubscriptionRevenue * 100) / 100,
      totalPpvRevenue: Math.round(totalPpvRevenue * 100) / 100,
      totalTipRevenue: Math.round(totalTipRevenue * 100) / 100,
      revenueToday: Math.round(revenueToday * 100) / 100,
      revenueThisWeek: Math.round(revenueThisWeek * 100) / 100,
      revenueThisMonth: Math.round(revenueThisMonth * 100) / 100,
      platformFeeToday: Math.round(platformFeeToday * 100) / 100,
      platformFeeThisWeek: Math.round(platformFeeThisWeek * 100) / 100,
      platformFeeThisMonth: Math.round(platformFeeThisMonth * 100) / 100,
      totalTransactions,
      successfulTransactions,
      pendingTransactions,
      failedTransactions,
    };
  }

  /**
   * Get content statistics
   */
  async getContentStats(): Promise<ContentStats> {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(now);
    monthStart.setDate(monthStart.getDate() - 30);

    const [
      totalContent,
      approvedContent,
      pendingContent,
      rejectedContent,
      contentToday,
      contentThisWeek,
      contentThisMonth,
    ] = await Promise.all([
      this.contentRepo.count(),
      this.contentRepo.count({
        where: { moderationStatus: ContentModerationStatus.APPROVED },
      }),
      this.contentRepo.count({
        where: { moderationStatus: ContentModerationStatus.PENDING },
      }),
      this.contentRepo.count({
        where: { moderationStatus: ContentModerationStatus.REJECTED },
      }),
      this.contentRepo.count({
        where: { createdAt: Between(todayStart, now) } as any,
      }),
      this.contentRepo.count({
        where: { createdAt: Between(weekStart, now) } as any,
      }),
      this.contentRepo.count({
        where: { createdAt: Between(monthStart, now) } as any,
      }),
    ]);

    return {
      totalContent,
      approvedContent,
      pendingContent,
      rejectedContent,
      contentToday,
      contentThisWeek,
      contentThisMonth,
    };
  }

  /**
   * Get subscription statistics
   */
  async getSubscriptionStats(): Promise<SubscriptionStats> {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - 7);
    const monthStart = new Date(now);
    monthStart.setDate(monthStart.getDate() - 30);

    const [
      totalSubscriptions,
      activeSubscriptions,
      expiredSubscriptions,
      cancelledSubscriptions,
      newSubscriptionsToday,
      newSubscriptionsThisWeek,
      newSubscriptionsThisMonth,
    ] = await Promise.all([
      this.subscriptionRepo.count(),
      this.subscriptionRepo.count({ where: { status: 'active' } }),
      this.subscriptionRepo.count({ where: { status: 'expired' } }),
      this.subscriptionRepo.count({ where: { status: 'cancelled' } }),
      this.subscriptionRepo.count({
        where: { createdAt: Between(todayStart, now) } as any,
      }),
      this.subscriptionRepo.count({
        where: { createdAt: Between(weekStart, now) } as any,
      }),
      this.subscriptionRepo.count({
        where: { createdAt: Between(monthStart, now) } as any,
      }),
    ]);

    // Calculate average subscription value
    const avgValue = await this.subscriptionRepo
      .createQueryBuilder('sub')
      .select('AVG(CAST(sub.amount_in_usd AS DECIMAL))', 'avg')
      .where('sub.amount_in_usd IS NOT NULL')
      .getRawOne();

    const averageSubscriptionValue = parseFloat(avgValue?.avg || '0');

    return {
      totalSubscriptions,
      activeSubscriptions,
      expiredSubscriptions,
      cancelledSubscriptions,
      newSubscriptionsToday,
      newSubscriptionsThisWeek,
      newSubscriptionsThisMonth,
      averageSubscriptionValue: Math.round(averageSubscriptionValue * 100) / 100,
    };
  }

  /**
   * Get revenue trends for charts
   */
  async getRevenueTrends(
    period: 'daily' | 'weekly' | 'monthly' = 'monthly',
  ): Promise<Array<{ date: string; revenue: number; platformFee: number; transactions: number }>> {
    const now = new Date();
    const data: Array<{ date: string; revenue: number; platformFee: number; transactions: number }> = [];

    if (period === 'daily') {
      // Last 30 days
      for (let i = 29; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const endOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);

        const transactions = await this.transactionRepo.find({
          where: {
            status: TransactionStatus.SUCCESS,
            transactionType: In([
              TransactionType.SUBSCRIPTION,
              TransactionType.PPV,
              TransactionType.TIP,
            ]),
            createdAt: Between(startOfDay, endOfDay),
          } as any,
        });

        data.push({
          date: startOfDay.toISOString().split('T')[0],
          revenue: this.calculateTotalVolume(transactions),
          platformFee: this.calculatePlatformFee(transactions),
          transactions: transactions.length,
        });
      }
    } else if (period === 'weekly') {
      // Last 12 weeks
      for (let i = 11; i >= 0; i--) {
        const weekEnd = new Date(now);
        weekEnd.setDate(weekEnd.getDate() - i * 7);
        const weekStart = new Date(weekEnd);
        weekStart.setDate(weekStart.getDate() - 6);

        const transactions = await this.transactionRepo.find({
          where: {
            status: TransactionStatus.SUCCESS,
            transactionType: In([
              TransactionType.SUBSCRIPTION,
              TransactionType.PPV,
              TransactionType.TIP,
            ]),
            createdAt: Between(weekStart, weekEnd),
          } as any,
        });

        data.push({
          date: `${weekStart.toISOString().split('T')[0]} - ${weekEnd.toISOString().split('T')[0]}`,
          revenue: this.calculateTotalVolume(transactions),
          platformFee: this.calculatePlatformFee(transactions),
          transactions: transactions.length,
        });
      }
    } else {
      // Last 12 months
      for (let i = 11; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);

        const transactions = await this.transactionRepo.find({
          where: {
            status: TransactionStatus.SUCCESS,
            transactionType: In([
              TransactionType.SUBSCRIPTION,
              TransactionType.PPV,
              TransactionType.TIP,
            ]),
            createdAt: Between(monthDate, monthEnd),
          } as any,
        });

        const monthName = monthDate.toLocaleString('default', {
          month: 'short',
          year: 'numeric',
        });

        data.push({
          date: monthName,
          revenue: this.calculateTotalVolume(transactions),
          platformFee: this.calculatePlatformFee(transactions),
          transactions: transactions.length,
        });
      }
    }

    return data;
  }

  /**
   * Get top creators by earnings
   */
  async getTopCreators(
    limit: number = 10,
  ): Promise<Array<{ creatorId: string; name: string; earnings: number; subscribers: number }>> {
    const transactions = await this.transactionRepo.find({
      where: {
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
      },
    });

    // Aggregate earnings by creator
    const creatorEarnings = new Map<string, number>();
    transactions.forEach((tx) => {
      if (tx.paymentSplits && Array.isArray(tx.paymentSplits)) {
        tx.paymentSplits.forEach((split) => {
          if (split.recipientType === 'creator' && split.recipientId) {
            const current = creatorEarnings.get(split.recipientId) || 0;
            creatorEarnings.set(
              split.recipientId,
              current + Number(split.amountUsd || split.amountCrypto || 0),
            );
          }
        });
      }
    });

    // Sort and get top creators
    const sortedCreators = Array.from(creatorEarnings.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    // Get creator details and subscriber counts
    const results = await Promise.all(
      sortedCreators.map(async ([creatorId, earnings]) => {
        const creator = await this.userRepo.findOne({ where: { id: creatorId } });
        const subscriberCount = await this.subscriptionRepo.count({
          where: { creatorUserId: Number(creatorId), status: 'active' },
        });

        return {
          creatorId,
          email: creator?.email,
          joinedDate: this.toIsoString(creator?.createdAt),
          name: creator
            ? `${creator.firstName || ''} ${creator.lastName || ''}`.trim() ||
              creator.username ||
              'Unknown'
            : 'Unknown',
          earnings: Math.round(earnings * 100) / 100,
          subscribers: subscriberCount,
        };
      }),
    );

    return results;
  }

  // Helper methods
  private toIsoString(date: Date | string | null | undefined): string | null {
    if (!date) {
      return null;
    }
    
    if (date instanceof Date) {
      return date.toISOString();
    }
    
    // Try to parse as date string
    const parsedDate = new Date(date);
    if (isNaN(parsedDate.getTime())) {
      return null;
    }
    
    return parsedDate.toISOString();
  }

  private calculateTotalVolume(transactions: Transaction[]): number {
    return transactions.reduce((sum, tx) => {
      return sum + Number(tx.totalAmountUsd || tx.totalAmountCrypto || 0);
    }, 0);
  }

  private calculatePlatformFee(transactions: Transaction[]): number {
    return transactions.reduce((sum, tx) => {
      if (tx.paymentSplits && Array.isArray(tx.paymentSplits)) {
        const platformSplit = tx.paymentSplits.find(
          (s) => s.recipientType === 'platform',
        );
        if (platformSplit) {
          return sum + Number(platformSplit.amountUsd || platformSplit.amountCrypto || 0);
        }
      }
      return sum;
    }, 0);
  }
}

