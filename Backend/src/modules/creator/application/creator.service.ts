import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ContentService } from '../../content/application/content.service';
import { UserService } from '../../user/application/user.service';
import { CreatorDashboardSummary } from '../dto/dashboard-summary.dto';
import { Content, ContentFileType } from '../../content/domain/content.entity';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { User } from '../../user/domain/user.entity';
import { Transaction, TransactionStatus, TransactionType } from '../../transactions/domain/transaction.entity';

@Injectable()
export class CreatorService {
  constructor(
    private readonly contentService: ContentService,
    private readonly userService: UserService,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async getDashboardSummary(
    userId: string,
  ): Promise<CreatorDashboardSummary> {
    const [user, contents] = await Promise.all([
      this.userService.findById(userId),
      this.contentService.findByCreator(userId),
    ]);

    if (!user) {
      throw new NotFoundException('Creator not found');
    }

    const totalContentViews = contents.reduce((sum, item) => {
      // Images should not contribute to view metrics
      if (item.fileType === ContentFileType.IMAGE) {
        return sum;
      }
      return sum + (item.viewsCount || 0);
    }, 0);

    // Calculate total earnings from transactions table and total subscribers from subscriptions table in parallel
    // - Total earnings: Only counts successful transactions where creator is the receiver (fan → creator)
    // - Total subscribers: Only counts active subscriptions for this creator
    const [totalEarnings, totalSubscribers] = await Promise.all([
      this.calculateTotalEarningsFromTransactions(userId),
      this.subscriptionRepo.count({
        where: {
          creatorUserId: Number(userId),
          status: 'active',
        },
      }),
    ]);

    const ratings = contents
      .map((c) => (c.rating ? Number(c.rating) : null))
      .filter((value): value is number => value !== null && !Number.isNaN(value));

    const averageRating =
      ratings.length > 0
        ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length
        : null;

    return {
      totalEarnings,
      totalSubscribers,
      totalContentViews,
      averageRating,
    };
  }

  /**
   * Calculate total earnings from transactions where this user is the creator (receiver)
   * Only counts successful transactions from fans to creators (subscription, PPV, tips)
   */
  private async calculateTotalEarningsFromTransactions(creatorId: string): Promise<number> {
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

  async getSubscribedFans(
    creatorId: string,
  ): Promise<
    Array<{
      id: string;
      username: string | null;
      firstName: string | null;
      lastName: string | null;
      profileImage: string | null;
      subscribedAt: Date;
    }>
  > {
    const subscriptions = await this.subscriptionRepo.find({
      where: {
        creatorUserId: Number(creatorId),
        status: 'active',
      },
      order: { startDate: 'DESC' },
    });

    if (!subscriptions.length) {
      return [];
    }

    const fanIds = subscriptions.map((sub) => sub.subscriberUserId.toString());
    const fans = await this.userRepo.find({
      where: { id: In(fanIds) },
    });

    const fanMap = new Map(fans.map((fan) => [fan.id, fan]));

    return subscriptions
      .map((sub) => {
        const fan = fanMap.get(sub.subscriberUserId.toString());
        if (!fan) {
          return null;
        }
        return {
          id: fan.id,
          username: fan.username,
          firstName: fan.firstName,
          lastName: fan.lastName,
          profileImage: fan.profileImage,
          subscribedAt: sub.startDate,
        };
      })
      .filter((fan): fan is NonNullable<typeof fan> => Boolean(fan));
  }
}
