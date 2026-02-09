import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, Repository } from 'typeorm';
import {
  EarningsSummaryDto,
} from '../dto/earnings-summary.dto';
import {
  EarningsTrendDataPoint,
  EarningsTrendDto,
} from '../dto/earnings-trend.dto';
import {
  EarningsHistoryDto,
} from '../dto/earnings-history.dto';
import { SubscriberService } from './subscriber.service';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { Transaction, TransactionStatus, TransactionType } from '../../transactions/domain/transaction.entity';

@Injectable()
export class EarningsService {
  constructor(
    private readonly subscriberService: SubscriberService,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async getEarningsSummary(userId: string): Promise<any> {
    const now = new Date();

    // Calculate total earnings from transactions for creator
    const totalEarnings = await this.calculateTotalEarnings(userId);

    // Monthly earnings (last 30 days)
    const monthlyStart = new Date(now);
    monthlyStart.setDate(monthlyStart.getDate() - 30);
    const monthlyEarnings = await this.calculateEarningsInPeriod(
      userId,
      monthlyStart,
      now,
    );

    // Weekly earnings (last 7 days)
    const weeklyStart = new Date(now);
    weeklyStart.setDate(weeklyStart.getDate() - 7);
    const weeklyEarnings = await this.calculateEarningsInPeriod(
      userId,
      weeklyStart,
      now,
    );

    // Daily earnings (last 24 hours)
    const dailyStart = new Date(now);
    dailyStart.setHours(dailyStart.getHours() - 24);
    const dailyEarnings = await this.calculateEarningsInPeriod(
      userId,
      dailyStart,
      now,
    );

    // Pending payouts (active subscriptions not yet paid)
    const pendingPayouts = await this.calculatePendingPayouts(userId);

    // Withdrawn amount (from user's total earned minus current pending)
    const withdrawnAmount = Math.max(0, totalEarnings - pendingPayouts);

    // Calculate agent earnings for this creator's transactions
    const agentEarnings = await this.calculateAgentEarningsForCreator(userId);
    const agentMonthlyEarnings = await this.calculateAgentEarningsInPeriod(userId, monthlyStart, now);
    const agentWeeklyEarnings = await this.calculateAgentEarningsInPeriod(userId, weeklyStart, now);
    const agentDailyEarnings = await this.calculateAgentEarningsInPeriod(userId, dailyStart, now);

    // Calculate platform (admin) earnings for this creator's transactions
    const platformEarnings = await this.calculatePlatformEarningsForCreator(userId);
    const platformMonthlyEarnings = await this.calculatePlatformEarningsInPeriod(userId, monthlyStart, now);
    const platformWeeklyEarnings = await this.calculatePlatformEarningsInPeriod(userId, weeklyStart, now);
    const platformDailyEarnings = await this.calculatePlatformEarningsInPeriod(userId, dailyStart, now);

    return {
      // Creator earnings
      creatorEarnings: {
      totalEarnings,
      monthlyEarnings,
      weeklyEarnings,
      dailyEarnings,
      pendingPayouts,
      withdrawnAmount,
      },
      // Agent earnings (from this creator's transactions)
      agentEarnings: {
        totalEarnings: agentEarnings,
        monthlyEarnings: agentMonthlyEarnings,
        weeklyEarnings: agentWeeklyEarnings,
        dailyEarnings: agentDailyEarnings,
      },
      // Platform (admin) earnings (from this creator's transactions)
      platformEarnings: {
        totalEarnings: platformEarnings,
        monthlyEarnings: platformMonthlyEarnings,
        weeklyEarnings: platformWeeklyEarnings,
        dailyEarnings: platformDailyEarnings,
      },
      lastUpdateAt: new Date(),
    };
  }

  async getEarningsTrend(
    userId: string,
    period: 'weekly' | 'monthly' | 'yearly' = 'monthly',
  ): Promise<EarningsTrendDto> {
    const earningsData = await this.generateTrendData(userId, period);
    const subscriberTrend = await this.subscriberService.getSubscriberTrend(
      userId,
      period,
    );
    const amounts = earningsData.map((d) => d.amount);
    const totalAmount = amounts.reduce((sum, a) => sum + a, 0);
    const averageAmount = amounts.length > 0 ? totalAmount / amounts.length : 0;
    const highestAmount = amounts.length > 0 ? Math.max(...amounts) : 0;
    const lowestAmount = amounts.length > 0 ? Math.min(...amounts) : 0;

    return {
      period,
      data: earningsData,
      totalAmount,
      averageAmount,
      highestAmount,
      lowestAmount,
      monthlySubscribersGained: subscriberTrend.newSubscribersTotal,
      monthlySubscribersLost: subscriberTrend.churnedTotal,
      currentSubscriberTotal: subscriberTrend.currentTotal,
      monthlyEarnings:
        period === 'monthly'
          ? totalAmount
          : this.estimateMonthlyAmount(earningsData, period),
    };
  }

  async getEarningsHistory(
    userId: string,
    page: number = 1,
    pageSize: number = 20,
  ): Promise<any> {
    const skip = (page - 1) * pageSize;

    const [transactions, total] = await this.transactionRepo.findAndCount({
      where: {
        toId: userId,
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
      },
      order: { createdAt: 'DESC' },
      skip,
      take: pageSize,
    });

    const items = transactions.map((tx) => {
      let type: 'subscription' | 'tip' | 'purchase' | 'referral' = 'purchase';
      let description = 'Transaction';
      if (tx.transactionType === TransactionType.SUBSCRIPTION) {
        type = 'subscription';
        description = 'Subscription payment';
      } else if (tx.transactionType === TransactionType.TIP) {
        type = 'tip';
        description = 'Tip received';
      } else if (tx.transactionType === TransactionType.PPV) {
        type = 'purchase';
        description = 'PPV purchase';
      }

      // Get creator earnings from paymentSplits if available
      let amount = 0;
      if (tx.paymentSplits && tx.paymentSplits.length > 0) {
        const creatorSplit = tx.paymentSplits.find(
          (split) => split.recipientType === 'creator',
        );
        if (creatorSplit) {
          amount = Number(creatorSplit.amountUsd ?? creatorSplit.amountCrypto ?? 0);
        }
      }
      // Fallback to total amount if no splits
      if (amount === 0) {
        amount = Number(tx.totalAmountUsd ?? tx.totalAmountCrypto ?? 0);
      }

      return {
        id: String(tx.id),
        date: tx.createdAt,
        amount,
        type,
        description,
        currency: 'USD',
      };
    });

    return {
      items,
      total,
      count: items.length,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  private async calculateEarningsInPeriod(
    userId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    const transactions = await this.transactionRepo.find({
      where: {
        toId: userId,
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
        createdAt: Between(startDate, endDate),
      } as any,
    });

    return transactions.reduce((sum, tx) => {
      // Get creator earnings from paymentSplits if available
      if (tx.paymentSplits && tx.paymentSplits.length > 0) {
        const creatorSplit = tx.paymentSplits.find(
          (split) => split.recipientType === 'creator',
        );
        if (creatorSplit) {
          return sum + Number(creatorSplit.amountUsd ?? creatorSplit.amountCrypto ?? 0);
        }
      }
      // Fallback to total amount
      return sum + Number(tx.totalAmountUsd ?? tx.totalAmountCrypto ?? 0);
    }, 0);
  }

  private async getSubscribersCountAtDate(
    userId: string,
    endDate: Date,
  ): Promise<number> {
    // Count active subscriptions that started on or before the end date
    // and haven't ended yet, or ended after the end date
    const count = await this.subscriptionRepo
      .createQueryBuilder('sub')
      .where('sub.creator_user_id = :userId', { userId: Number(userId) })
      .andWhere('sub.status = :status', { status: 'active' })
      .andWhere('sub.start_date <= :endDate', { endDate })
      .andWhere('(sub.end_date IS NULL OR sub.end_date > :endDate)', { endDate })
      .getCount();

    return count;
  }

  private async calculatePendingPayouts(userId: string): Promise<number> {
    // Calculate from active subscriptions
    const activeSubscriptions = await this.subscriptionRepo.find({
      where: {
        creatorUserId: Number(userId),
        status: 'active',
      },
    });

    return activeSubscriptions.reduce((sum, sub) => {
      return sum + (sub.amountInUsd ? Number(sub.amountInUsd) : 0);
    }, 0);
  }

  private async calculateTotalEarnings(userId: string): Promise<number> {
    const transactions = await this.transactionRepo.find({
      where: {
        toId: userId,
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
      } as any,
    });

    return transactions.reduce((sum, tx) => {
      // Get creator earnings from paymentSplits if available
      if (tx.paymentSplits && tx.paymentSplits.length > 0) {
        const creatorSplit = tx.paymentSplits.find(
          (split) => split.recipientType === 'creator',
        );
        if (creatorSplit) {
          return sum + Number(creatorSplit.amountUsd ?? creatorSplit.amountCrypto ?? 0);
        }
      }
      // Fallback to total amount
      return sum + Number(tx.totalAmountUsd ?? tx.totalAmountCrypto ?? 0);
    }, 0);
  }

  /**
   * Calculate total agent earnings from a creator's transactions
   */
  private async calculateAgentEarningsForCreator(creatorId: string): Promise<number> {
    const transactions = await this.transactionRepo.find({
      where: {
        toId: creatorId,
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
      } as any,
    });

    return transactions.reduce((sum, tx) => {
      if (tx.paymentSplits && tx.paymentSplits.length > 0) {
        const agentSplit = tx.paymentSplits.find(
          (split) => split.recipientType === 'agent',
        );
        if (agentSplit) {
          return sum + Number(agentSplit.amountUsd ?? agentSplit.amountCrypto ?? 0);
      }
      }
      return sum;
    }, 0);
  }

  /**
   * Calculate agent earnings in a specific period for a creator's transactions
   */
  private async calculateAgentEarningsInPeriod(
    creatorId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    const transactions = await this.transactionRepo.find({
      where: {
        toId: creatorId,
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
        createdAt: Between(startDate, endDate),
      } as any,
    });

    return transactions.reduce((sum, tx) => {
      if (tx.paymentSplits && tx.paymentSplits.length > 0) {
        const agentSplit = tx.paymentSplits.find(
          (split) => split.recipientType === 'agent',
        );
        if (agentSplit) {
          return sum + Number(agentSplit.amountUsd ?? agentSplit.amountCrypto ?? 0);
        }
      }
      return sum;
    }, 0);
  }

  /**
   * Calculate total platform (admin) earnings from a creator's transactions
   */
  private async calculatePlatformEarningsForCreator(creatorId: string): Promise<number> {
    const transactions = await this.transactionRepo.find({
      where: {
        toId: creatorId,
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
      } as any,
    });

    return transactions.reduce((sum, tx) => {
      if (tx.paymentSplits && tx.paymentSplits.length > 0) {
        const platformSplit = tx.paymentSplits.find(
          (split) => split.recipientType === 'platform',
        );
        if (platformSplit) {
          return sum + Number(platformSplit.amountUsd ?? platformSplit.amountCrypto ?? 0);
        }
      }
      return sum;
    }, 0);
  }

  /**
   * Calculate platform (admin) earnings in a specific period for a creator's transactions
   */
  private async calculatePlatformEarningsInPeriod(
    creatorId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<number> {
    const transactions = await this.transactionRepo.find({
      where: {
        toId: creatorId,
        status: TransactionStatus.SUCCESS,
        transactionType: In([
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ]),
        createdAt: Between(startDate, endDate),
      } as any,
    });

    return transactions.reduce((sum, tx) => {
      if (tx.paymentSplits && tx.paymentSplits.length > 0) {
        const platformSplit = tx.paymentSplits.find(
          (split) => split.recipientType === 'platform',
        );
        if (platformSplit) {
          return sum + Number(platformSplit.amountUsd ?? platformSplit.amountCrypto ?? 0);
        }
      }
      return sum;
    }, 0);
  }

  private async generateTrendData(
    userId: string,
    period: 'weekly' | 'monthly' | 'yearly',
  ): Promise<EarningsTrendDataPoint[]> {
    const data: EarningsTrendDataPoint[] = [];
    const now = new Date();

    if (period === 'monthly') {
      // Generate data for last 12 months going BACKWARD from current month
      // We want: [11 months ago, 10 months ago, ..., 1 month ago, current month]
      // Use UTC to avoid timezone issues
      const currentYear = now.getUTCFullYear();
      const currentMonth = now.getUTCMonth(); // 0-11 (0=Jan, 11=Dec)
      
      for (let i = 11; i >= 0; i--) {
        // Calculate month: current month - i
        // i=11: currentMonth - 11 (11 months ago)
        // i=0: currentMonth - 0 (current month)
        let month = currentMonth - i;
        let year = currentYear;
        
        // Handle year wrap-around (if month goes negative, go to previous year)
        if (month < 0) {
          month = month + 12; // Add 12 to get positive month
          year = year - 1;    // Subtract 1 year
        }
        
        // First day of the month at UTC midnight (to ensure consistent dates)
        const monthStart = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
        
        // Last day of the month at UTC end of day
        const monthEnd = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));
        
        // Query actual data from database for this month
        const [amount, subscribers] = await Promise.all([
          this.calculateEarningsInPeriod(userId, monthStart, monthEnd),
          this.getSubscribersCountAtDate(userId, monthEnd),
        ]);

        data.push({
          date: monthStart,
          amount,
          currency: 'USD',
          subscribers,
        });
      }
    } else if (period === 'yearly') {
      // Generate data for last 5 years
      for (let i = 4; i >= 0; i--) {
        const yearStart = new Date(now.getFullYear() - i, 0, 1);
        yearStart.setHours(0, 0, 0, 0);
        const yearEnd = new Date(now.getFullYear() - i, 11, 31, 23, 59, 59, 999);
        
        const [amount, subscribers] = await Promise.all([
          this.calculateEarningsInPeriod(userId, yearStart, yearEnd),
          this.getSubscribersCountAtDate(userId, yearEnd),
        ]);

        data.push({
          date: yearStart,
          amount,
          currency: 'USD',
          subscribers,
        });
      }
    } else if(period === 'weekly'){
      // Weekly: Generate data for last 12 weeks
      for (let i = 11; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - (i * 7));
        // Set to start of week (Monday)
        const dayOfWeek = date.getDay();
        const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        date.setDate(diff);
        date.setHours(0, 0, 0, 0);
        
        const weekEnd = new Date(date);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        
        const [amount, subscribers] = await Promise.all([
          this.calculateEarningsInPeriod(userId, date, weekEnd),
          this.getSubscribersCountAtDate(userId, weekEnd),
        ]);

        data.push({
          date,
          amount,
          currency: 'USD',
          subscribers,
        });
      }
    }

    return data;
  }

  private estimateMonthlyAmount(
    data: EarningsTrendDataPoint[],
    period: 'weekly' | 'monthly' | 'yearly',
  ): number {
    if (period === 'monthly') {
      return data.reduce((sum, point) => sum + point.amount, 0);
    }

    const totalAmount = data.reduce((sum, point) => sum + point.amount, 0);
    const spanDays = period === 'weekly' ? 7 : 365;
    const averagePerDay = totalAmount / spanDays;
    return Math.round(averagePerDay * 30);
  }

}
