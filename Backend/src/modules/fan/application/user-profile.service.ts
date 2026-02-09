import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from '../../user/domain/user.entity';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { Follow } from '../../follow/domain/follow.entity';
import {
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../../transactions/domain/transaction.entity';
import { Content } from '../../content/domain/content.entity';

@Injectable()
export class UserProfileService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(Follow)
    private readonly followRepo: Repository<Follow>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
  ) {}

  /**
   * Get user profile with fan rank calculation
   */
  async getUserProfile(userId: number) {
    const user = await this.userRepo.findOne({
      where: { id: userId.toString() },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get subscription count (active subscriptions)
    const subscriptionCount = await this.subscriptionRepo.count({
      where: {
        subscriberUserId: userId,
        status: 'active',
      },
    });

    // Get following count
    const followingCount = await this.followRepo.count({
      where: { followerId: userId },
    });

    // Calculate total transactions in USD
    // 1. Subscription payments
    const subscriptions = await this.subscriptionRepo.find({
      where: { subscriberUserId: userId },
    });
    let totalSubscriptionAmount = 0;
    subscriptions.forEach((sub) => {
      if (sub.amountInUsd) {
        totalSubscriptionAmount += Number(sub.amountInUsd);
      }
    });

    // 2. PPV purchases from Transaction table
    const ppvTransactions = await this.transactionRepo.find({
      where: {
        fromId: userId.toString(),
        transactionType: TransactionType.PPV,
        status: TransactionStatus.SUCCESS,
      },
    });
    let totalPpvAmount = 0;
    ppvTransactions.forEach((transaction) => {
      if (transaction.totalAmountUsd) {
        totalPpvAmount += Number(transaction.totalAmountUsd);
      }
    });

    // 3. Tips from Transaction table
    const tipTransactions = await this.transactionRepo.find({
      where: {
        fromId: userId.toString(),
        transactionType: TransactionType.TIP,
        status: TransactionStatus.SUCCESS,
      },
    });
    let totalTips = 0;
    tipTransactions.forEach((transaction) => {
      if (transaction.totalAmountUsd) {
        totalTips += Number(transaction.totalAmountUsd);
      }
    });

    const totalTransactions = totalSubscriptionAmount + totalPpvAmount + totalTips;

    // Calculate fan rank based on:
    // - Total transactions (weighted heavily)
    // - Following count
    // - Subscription count
    const fanRank = this.calculateFanRank(
      totalTransactions,
      followingCount,
      subscriptionCount,
    );

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      profileImage: user.profileImage,
      bio: user.bio,
      subscriptions: subscriptionCount,
      following: followingCount,
      fanRank: fanRank,
      totalTransactions: Math.round(totalTransactions * 100) / 100, // Round to 2 decimal places
    };
  }

  /**
   * Calculate fan rank based on transactions, following, and subscriptions
   * Formula: (transactions * 10) + (following * 2) + (subscriptions * 5)
   */
  private calculateFanRank(
    totalTransactions: number,
    followingCount: number,
    subscriptionCount: number,
  ): number {
    const rank =
      totalTransactions * 10 + followingCount * 2 + subscriptionCount * 5;
    return Math.floor(rank);
  }

  /**
   * Get upcoming renewals for user's subscriptions
   */
  async getUpcomingRenewals(userId: number) {
    // Get all active subscriptions with end dates, ordered by renewal date
    const subscriptions = await this.subscriptionRepo.find({
      where: {
        subscriberUserId: userId,
        status: 'active',
      },
      order: {
        endDate: 'ASC',
      },
    });

    // Filter subscriptions that have end dates
    const subscriptionsWithEndDate = subscriptions.filter((sub) => sub.endDate !== null);

    if (subscriptionsWithEndDate.length === 0) {
      return [];
    }

    // Get creator IDs
    const creatorIds = subscriptionsWithEndDate.map((sub) => sub.creatorUserId.toString());

    // Get all creators in one query using In operator
    const creators = await this.userRepo.find({
      where: { id: In(creatorIds) },
    });

    const creatorMap = new Map(creators.map((c) => [c.id, c]));

    // Map subscriptions to renewal data
    const renewals = subscriptionsWithEndDate
      .map((sub) => {
        const creator = creatorMap.get(sub.creatorUserId.toString());

        if (!creator) {
          return null;
        }

        // Calculate renewal date (end date + 1 day)
        const renewalDate = new Date(sub.endDate!);
        renewalDate.setDate(renewalDate.getDate() + 1);

        // Format full name
        const fullName = `${creator.firstName || ''} ${creator.lastName || ''}`.trim();

        return {
          creatorId: creator.id,
          fullName: fullName || creator.username || 'Unknown',
          profileImage: creator.profileImage,
          username: creator.username,
          renewalDate: renewalDate.toISOString(),
          renewalDateFormatted: this.formatDate(renewalDate),
        };
      })
      .filter((renewal) => renewal !== null);

    return renewals;
  }

  /**
   * Format date as "MMM DD, YYYY" (e.g., "Feb 15, 2024")
   */
  private formatDate(date: Date): string {
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();

    return `${month} ${day}, ${year}`;
  }
}
