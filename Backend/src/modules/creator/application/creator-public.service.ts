import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContentService } from '../../content/application/content.service';
import { UserService } from '../../user/application/user.service';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { Content, ContentFileType } from '../../content/domain/content.entity';
import { Transaction, TransactionStatus, TransactionType } from '../../transactions/domain/transaction.entity';
import { User } from '../../user/domain/user.entity';
type TrendingSort = 'subscribers' | 'views';
@Injectable()
export class CreatorPublicService {
  constructor(
    private readonly contentService: ContentService,
    private readonly userService: UserService,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}
  async searchCreators(query?: string) {
    const creators = await this.userService.searchCreators(query);
    return creators.map((creator) => ({
      id: creator.id,
      username: creator.username,
      firstName: creator.firstName,
      lastName: creator.lastName,
      profileImage: creator.profileImage,
      bio: creator.bio,
      subscriptionPrice:
        creator.subscriptionPrice !== null &&
        creator.subscriptionPrice !== undefined
          ? Number(creator.subscriptionPrice)
          : null,
    }));
  }
  async getCreatorContent(creatorId: string) {
    const contents = await this.contentService.findApprovedByCreatorForFans(
      creatorId,
    );
    return this.contentService.toResponseList(contents);
  }
  async getTrendingCreators(
    sortBy: TrendingSort = 'subscribers',
    limit = 10,
  ) {
    const [subscriberRows, viewRows, earningsRows] = await Promise.all([
      this.subscriptionRepo
        .createQueryBuilder('subscription')
        .select('subscription.creatorUserId', 'creatorUserId')
        .addSelect('COUNT(*)', 'subscriberCount')
        .where('subscription.status = :status', { status: 'active' })
        .groupBy('subscription.creatorUserId')
        .getRawMany<{
          creatorUserId: string;
          subscriberCount: string;
        }>(),
      this.contentRepo
        .createQueryBuilder('content')
        .select('content.userId', 'creatorUserId')
        .addSelect('SUM(content.viewsCount)', 'viewCount')
        .where('content.fileType != :imageType', {
          imageType: ContentFileType.IMAGE,
        })
        .groupBy('content.userId')
        .getRawMany<{
          creatorUserId: string;
          viewCount: string;
        }>(), 
      this.transactionRepo
        .createQueryBuilder('transaction')
        .select('transaction.creatorId', 'creatorId')
        .addSelect(
          `COALESCE(SUM(
            CASE 
              WHEN transaction.amount_fiat > 0 THEN CAST(transaction.amount_fiat AS DECIMAL)
              WHEN transaction.creator_earnings_crypto > 0 THEN CAST(transaction.creator_earnings_crypto AS DECIMAL)
              WHEN transaction.amount_crypto > 0 THEN CAST(transaction.amount_crypto AS DECIMAL)
              ELSE 0
            END
          ), 0)`,
          'totalEarnings',
        )
        .where('transaction.status = :status', { status: TransactionStatus.SUCCESS })
        .andWhere('transaction.transaction_type IN (:...types)', {
          types: [TransactionType.SUBSCRIPTION, TransactionType.PPV, TransactionType.TIP],
        })
        .groupBy('transaction.creatorId')
        .getRawMany<{
          creatorId: string;
          totalEarnings: string;
        }>(),
    ]);
    const subscriberMap = new Map<string, number>();
    subscriberRows.forEach((row) =>
      subscriberMap.set(row.creatorUserId, Number(row.subscriberCount)),
    );
    const viewMap = new Map<string, number>();
    viewRows.forEach((row) =>
      viewMap.set(row.creatorUserId, Number(row.viewCount) || 0),
    );
    const earningsMap = new Map<string, number>();
    earningsRows.forEach((row) =>
      earningsMap.set(row.creatorId, Number(row.totalEarnings)),
    );
    const creatorIds = Array.from(
      new Set([...subscriberMap.keys(), ...viewMap.keys(), ...earningsMap.keys()]),
    );
    const creators = await this.userService.findCreatorsByIds(creatorIds);
    const enriched = creators.map((creator) => {
      const subscriberCount = subscriberMap.get(creator.id) ?? 0;
      const viewCount = viewMap.get(creator.id) ?? 0;
      const totalEarnings = earningsMap.get(creator.id) ?? 0;
      return {
        id: creator.id,
        username: creator.username,
        firstName: creator.firstName,
        lastName: creator.lastName,
        profileImage: creator.profileImage,
        bio: creator.bio,
        category: creator.bio ?? null,
        subscriberCount,
        viewCount,
        totalEarnings,
        monthlyPrice:
          creator.subscriptionPrice !== null &&
          creator.subscriptionPrice !== undefined
            ? Number(creator.subscriptionPrice)
            : null,
      };
    });
    const sorted = enriched.sort((a, b) => {
      if (sortBy === 'views') {
        return b.viewCount - a.viewCount;
      }
      return b.subscriberCount - a.subscriberCount;
    });
    return sorted.slice(0, limit);
  }
}

