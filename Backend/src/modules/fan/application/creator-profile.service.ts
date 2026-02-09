import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from '../../user/domain/user.entity';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { Follow } from '../../follow/domain/follow.entity';
import { Transaction, TransactionStatus, TransactionType } from '../../transactions/domain/transaction.entity';
import { Content, ContentFileType, ContentVisibility } from '../../content/domain/content.entity';

@Injectable()
export class CreatorProfileService {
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
   * Get creator profile information
   * @param userId - Authenticated user ID for checking follow/subscription status
   * @param creatorId - Creator ID to get profile for
   */
  async getCreatorProfile(userId: number, creatorId: number): Promise<any> {
    // Get creator user information
    const creator = await this.userRepo.findOne({
      where: { id: creatorId.toString() },
    });

    if (!creator) {
      throw new NotFoundException('Creator not found');
    }

    // Get actual subscriber count from subscriptions
    const subscriberCount = await this.subscriptionRepo.count({
      where: {
        creatorUserId: creatorId,
        status: 'active',
      },
    });

    // Format subscribers: if >= 1000, show as "10K", "125K", etc.
    const subscribers = subscriberCount >= 1000
      ? `${Math.round(subscriberCount / 1000)}K`
      : subscriberCount.toString();

    // Get actual earnings from transactions for the creator
    // Updated to use toId instead of creatorId and new amount fields
    const earningsRow = await this.transactionRepo
      .createQueryBuilder('transaction')
      .select(
        `COALESCE(SUM(
          CASE 
            WHEN transaction.total_amount_usd > 0 THEN CAST(transaction.total_amount_usd AS DECIMAL)
            WHEN transaction.total_amount_crypto > 0 THEN CAST(transaction.total_amount_crypto AS DECIMAL)
            ELSE 0
          END
        ), 0)`,
        'totalEarnings',
      )
      .where('transaction.to_id = :creatorId', { creatorId: creatorId.toString() })
      .andWhere('transaction.status = :status', { status: TransactionStatus.SUCCESS })
      .andWhere('transaction.transaction_type IN (:...types)', {
        types: [TransactionType.SUBSCRIPTION, TransactionType.PPV, TransactionType.TIP],
      })
      .getRawOne<{
        totalEarnings: string;
      }>();

    const totalEarnings = earningsRow ? Number(earningsRow.totalEarnings) : 0;

    // Get latest content for preview image
    const latestContent = await this.contentRepo.findOne({
      where: {
        userId: creatorId.toString(),
        isDraft: false,
        visibilityFor: ContentVisibility.PUBLIC,
      },
      order: {
        createdAt: 'DESC',
      },
    });

  
    let contentPreviewImage: string | null = null;
    let contentId: string | null = null;
    let contentPreviewType: 'media' | 'thumbnail' | null = null;

    if (latestContent) {
      if (latestContent.fileType === ContentFileType.VIDEO) {
        contentPreviewImage = null; 
        contentPreviewType = 'thumbnail';
      } else {
        contentPreviewImage = latestContent.mediaUrl || null;
        contentPreviewType = 'media';
      }
      contentId = latestContent.id;
    }

    // Check if user is following the creator
    const follow = await this.followRepo.findOne({
      where: {
        followerId: userId,
        creatorId: creatorId,
      },
    });
    const isFollowed = !!follow;

    // Check if user is subscribed to the creator
    const subscription = await this.subscriptionRepo.findOne({
      where: {
        subscriberUserId: userId,
        creatorUserId: creatorId,
        status: 'active',
      },
    });
    const isSubscribed = !!subscription;

    return {
      creatorId: creator.id || null,
      creatorName: creator.firstName || creator.lastName
        ? `${creator.firstName || ''} ${creator.lastName || ''}`.trim()
        : null,
      creatorUsername: creator.username || null,
      creatorProfileImage: creator.profileImage || null,
      subscribers: subscribers,
      monthlyPrice: creator.subscriptionPrice ? Number(creator.subscriptionPrice) : null,
      totalEarnings: totalEarnings,
      contentPreviewImage: contentPreviewImage || null,
      contentId: contentId || null,
      contentPreviewType: contentPreviewType || null,
      isFollowed: isFollowed,
      isSubscribed: isSubscribed,
    };
  }
}
