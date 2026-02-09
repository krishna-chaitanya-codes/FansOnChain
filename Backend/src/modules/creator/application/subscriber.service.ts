import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, Between } from 'typeorm';
import { SubscriberListDto } from '../dto/subscriber.dto';
import { SubscriberTrendDto } from '../dto/subscriber-trend.dto';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { User } from '../../user/domain/user.entity';
import { Transaction, TransactionStatus, TransactionType } from '../../transactions/domain/transaction.entity';

@Injectable()
export class SubscriberService {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async getSubscribers(
    userId: string,
    page: number = 1,
    pageSize: number = 20,
  ): Promise<any> {
    const skip = (page - 1) * pageSize;

    // Get all subscriptions for this creator
    const [subscriptions, total] = await this.subscriptionRepo.findAndCount({
      where: {
        creatorUserId: Number(userId),
      },
      // order: { startDate: 'DESC' },
      // skip,
      // take: pageSize,
    });

    if (!subscriptions.length) {
      return {
        items: [],
        total: 0,
        count: 0,
        page,
        pageSize,
        totalPages: 0,
      };
    }

    // Get user details for subscribers
    const subscriberIds = subscriptions.map((sub) => sub.subscriberUserId.toString());
    const users = await this.userRepo.find({
      where: { id: In(subscriberIds) },
    });

    const userMap = new Map(users.map((user) => [user.id, user]));

    // Calculate total spent per subscriber from transactions
    const creatorUserId = Number(userId);
    const uniqueSubscriberIds = [...new Set(subscriptions.map((sub) => sub.subscriberUserId.toString()))];
    const totalSpentMap = new Map<string, number>();

    // Query total spent for all subscribers in a single query using GROUP BY
    // Use totalAmountUsd if available, otherwise use totalAmountCrypto (for stablecoins like USDT/USDC, 1 crypto = 1 USD)
    if (uniqueSubscriberIds.length > 0) {
      const results = await this.transactionRepo
        .createQueryBuilder('transaction')
        .select('transaction.fromId', 'subscriberId')
        .addSelect(
          `COALESCE(
            SUM(
              COALESCE(
                CAST(transaction.totalAmountUsd AS DECIMAL),
                CAST(transaction.totalAmountCrypto AS DECIMAL)
              )
            ),
            0
          )`,
          'total',
        )
        .where('transaction.fromId IN (:...subscriberIds)', { subscriberIds: uniqueSubscriberIds })
        .andWhere('transaction.toId = :creatorId', { creatorId: creatorUserId.toString() })
        .andWhere('transaction.status = :status', { status: TransactionStatus.SUCCESS })
        .andWhere('transaction.transactionType IN (:...types)', {
          types: [TransactionType.SUBSCRIPTION, TransactionType.PPV, TransactionType.TIP],
        })
        .groupBy('transaction.fromId')
        .getRawMany();

      // Build map of subscriber ID to total spent
      results.forEach((result) => {
        const subscriberId = result.subscriberId;
        const totalSpent = result.total ? parseFloat(result.total) : 0;
        totalSpentMap.set(subscriberId, totalSpent);
      });
    }

    // Build response items
    const items = subscriptions.map((sub) => {
      const user = userMap.get(sub.subscriberUserId.toString());
      const subscriberId = sub.subscriberUserId.toString();
      const totalSpent = totalSpentMap.get(subscriberId) || 0;

      return {
        id: user?.id || subscriberId,
        username: user?.username || null,
        email: user?.email || null,
        profileImage: user?.profileImage || null,
        subscribedAt: sub.startDate,
        subscriptionTier: 'premium',
        isActive: sub.status === 'active',
        totalSpent: totalSpent,
        lastActivityAt: sub.createdAt || sub.startDate,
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

  async getSubscriberTrend(
    userId: string,
    period: 'weekly' | 'monthly' | 'yearly' = 'monthly',
  ): Promise<any> {
    const now = new Date();
    let startDate: Date;
    let days: number;

    if (period === 'weekly') {
      days = 7;
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - days);
    } else if (period === 'monthly') {
      days = 30;
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - days);
    } else {
      days = 365;
      startDate = new Date(now);
      startDate.setFullYear(startDate.getFullYear() - 1);
    }

    // Get all subscriptions in the period
    const allSubscriptions = await this.subscriptionRepo.find({
      where: {
        creatorUserId: Number(userId),
        startDate: Between(startDate, now),
      },
    });

    // Get cancelled/expired subscriptions in the period
    const churnedSubscriptions = await this.subscriptionRepo.find({
      where: {
        creatorUserId: Number(userId),
        status: In(['cancelled', 'expired']),
      },
    });

    // Filter by end date in the period
    const churnedInPeriod = churnedSubscriptions.filter((sub) => {
      if (!sub.endDate) return false;
      return sub.endDate >= startDate && sub.endDate <= now;
    });

    // Get current active subscribers count
    const activeSubscriptions = await this.subscriptionRepo.count({
      where: {
        creatorUserId: Number(userId),
        status: 'active',
      },
    });

    // Group new subscribers by date
    const newSubscribersByDate = new Map<string, number>();
    allSubscriptions.forEach((sub) => {
      const dateKey = sub.startDate.toISOString().split('T')[0];
      newSubscribersByDate.set(dateKey, (newSubscribersByDate.get(dateKey) || 0) + 1);
    });

    // Group churned subscribers by date
    const churnedSubscribersByDate = new Map<string, number>();
    churnedInPeriod.forEach((sub) => {
      if (sub.endDate) {
        const dateKey = sub.endDate.toISOString().split('T')[0];
        churnedSubscribersByDate.set(dateKey, (churnedSubscribersByDate.get(dateKey) || 0) + 1);
      }
    });

    // Generate data points for each day
    const data: Array<{ date: Date; newSubscribers: number; churnedSubscribers: number; totalSubscribers: number }> = [];
    let runningTotal = activeSubscriptions - allSubscriptions.length + churnedInPeriod.length;

    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      date.setHours(0, 0, 0, 0);

      const dateKey = date.toISOString().split('T')[0];
      const newSubscribers = newSubscribersByDate.get(dateKey) || 0;
      const churnedSubscribers = churnedSubscribersByDate.get(dateKey) || 0;

      runningTotal = runningTotal + newSubscribers - churnedSubscribers;

      data.push({
        date,
        newSubscribers,
        churnedSubscribers,
        totalSubscribers: Math.max(0, runningTotal),
      });
    }

    const newTotal = allSubscriptions.length;
    const churnedTotal = churnedInPeriod.length;

    return {
      period,
      data,
      currentTotal: activeSubscriptions,
      newSubscribersTotal: newTotal,
      churnedTotal,
      growthRate: activeSubscriptions > 0 ? ((newTotal - churnedTotal) / activeSubscriptions) * 100 : 0,
    };
  }
}
