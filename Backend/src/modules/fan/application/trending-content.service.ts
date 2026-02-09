import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import {
  Content,
  ContentModerationStatus,
  ContentVisibility,
  ContentFileType,
} from '../../content/domain/content.entity';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { SubscriptionTier, SubscriptionBillingCycle } from '../../subscription/domain/subscription-tier.entity';
import { Follow } from '../../follow/domain/follow.entity';
import {
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../../transactions/domain/transaction.entity';

@Injectable()
export class TrendingContentService {
  constructor(
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(SubscriptionTier)
    private readonly subscriptionTierRepo: Repository<SubscriptionTier>,
    @InjectRepository(Follow)
    private readonly followRepo: Repository<Follow>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  /**
   * Get trending content with actual subscriber counts
   * @param userId - Authenticated user ID for checking follow/subscription status
   * @param limit - Maximum number of results to return
   */
  async getTrendingContent(userId: number, limit: number = 10): Promise<any[]> {
    if (limit < 1 || limit > 100) {
      throw new BadRequestException('Limit must be between 1 and 100');
    }

    // Fetch approved, non-draft, public content with user relation
    const contents = await this.contentRepo.find({
      where: {
        isDraft: false,
        // visibilityFor: ContentVisibility.PUBLIC,
      },
      relations: ['user'],
      order: {
        createdAt: 'DESC',
      },
      take: limit * 3, // Get more to filter and score
    });

    if (contents.length === 0) {
      return [];
    }

    // Get unique creator IDs
    const creatorIds = [...new Set(contents.map((c) => Number(c.userId)))];

    // Get actual subscriber counts from subscriptions
    const subscriberRows = await this.subscriptionRepo
      .createQueryBuilder('subscription')
      .select('subscription.creatorUserId', 'creatorUserId')
      .addSelect('COUNT(*)', 'subscriberCount')
      .where('subscription.status = :status', { status: 'active' })
      .andWhere('subscription.creatorUserId IN (:...creatorIds)', {
        creatorIds,
      })
      .groupBy('subscription.creatorUserId')
      .getRawMany<{
        creatorUserId: string;
        subscriberCount: string;
      }>();

    const subscriberMap = new Map<number, number>();
    subscriberRows.forEach((row) => {
      subscriberMap.set(Number(row.creatorUserId), Number(row.subscriberCount));
    });

    // Get actual earnings from transactions for each creator
    // Updated to use toId instead of creatorId
    const earningsRows = await this.transactionRepo
      .createQueryBuilder('transaction')
      .select('transaction.toId', 'toId')
      .addSelect(
        `COALESCE(SUM(
          CASE 
            WHEN transaction.total_amount_usd > 0 THEN CAST(transaction.total_amount_usd AS DECIMAL)
            WHEN transaction.total_amount_crypto > 0 THEN CAST(transaction.total_amount_crypto AS DECIMAL)
            ELSE 0
          END
        ), 0)`,
        'totalEarnings',
      )
      .where('transaction.to_id IN (:...creatorIds)', { creatorIds: creatorIds.map(String) })
      .andWhere('transaction.status = :status', {
        status: TransactionStatus.SUCCESS,
      })
      .andWhere('transaction.transaction_type IN (:...types)', {
        types: [
          TransactionType.SUBSCRIPTION,
          TransactionType.PPV,
          TransactionType.TIP,
        ],
      })
      .groupBy('transaction.toId')
      .getRawMany<{
        toId: string;
        totalEarnings: string;
      }>();

    const earningsMap = new Map<number, number>();
    earningsRows.forEach((row) => {
      earningsMap.set(Number(row.toId), Number(row.totalEarnings));
    });

    // Calculate trending score for each content
    // Formula: views * 0.25 + likes * 1 + comments * 2 + recent boost
    const now = new Date();
    const scored = contents.map((content) => {
      const daysSinceCreation =
        (now.getTime() - content.createdAt.getTime()) / (1000 * 60 * 60 * 24);
      const recencyBoost = Math.max(0, 1 - daysSinceCreation / 30); // Boost for content less than 30 days old

      // Images should not contribute view metrics
      const effectiveViews =
        content.fileType === ContentFileType.IMAGE
          ? 0
          : content.viewsCount || 0;

      const trendingScore =
        0.25 * effectiveViews +
        1 * (content.likesCount || 0) +
        2 * (content.commentCount || 0) +
        10 * recencyBoost;

      return {
        ...content,
        trendingScore,
      };
    });

    // Group by creator and keep only the highest scoring content per creator
    const creatorContentMap = new Map<number, (typeof scored)[0]>();

    scored.forEach((content) => {
      const creatorId = Number(content.userId);
      const existing = creatorContentMap.get(creatorId);

      // If no content for this creator yet, or this content has higher score
      if (!existing || content.trendingScore > existing.trendingScore) {
        creatorContentMap.set(creatorId, content);
      }
    });

    // Convert map to array and sort by trending score descending
    const topTrending = Array.from(creatorContentMap.values())
      .sort((a, b) => b.trendingScore - a.trendingScore)
      .slice(0, limit); // Limit results
    //============================is followed and subscribed=================================================================================================
    // Get all unique creator IDs from top trending
    const trendingCreatorIds = [
      ...new Set(topTrending.map((c) => Number(c.userId))),
    ];

    if (trendingCreatorIds.length === 0) {
      return [];
    }

    // Get user's follows for these creators
    const follows = await this.followRepo.find({
      where: {
        followerId: userId,
        creatorId: In(trendingCreatorIds),
      },
    });
    // Create Set of followed creator IDs (as numbers)
    const followedCreatorIds = new Set<number>(
      follows.map((f) => Number(f.creatorId)),
    );

    // Get user's active subscriptions for these creators
    const subscriptions = await this.subscriptionRepo.find({
      where: {
        subscriberUserId: userId,
        creatorUserId: In(trendingCreatorIds),
        status: 'active',
      },
    });
    // Create Set of subscribed creator IDs (as numbers)
    const subscribedCreatorIds = new Set<number>(
      subscriptions.map((s) => Number(s.creatorUserId)),
    );

    // Get subscription tier prices for all creators (monthly tier only)
    const subscriptionTiers = await this.subscriptionTierRepo.find({
      where: {
        creatorUserId: In(trendingCreatorIds.map(id => id.toString())),
        billingCycle: SubscriptionBillingCycle.MONTHLY,
        isActive: true,
      },
    });

    // Create map of creator ID to subscription tier price
    const subscriptionPriceMap = new Map<number, number>();
    subscriptionTiers.forEach((tier) => {
      if (tier.creatorUserId) {
        subscriptionPriceMap.set(Number(tier.creatorUserId), tier.priceUsd);
      }
    });

    // Get user's PPV purchases from Transaction table
    const ppvTransactions = await this.transactionRepo.find({
      where: {
        fromId: userId.toString(),
        transactionType: TransactionType.PPV,
        status: TransactionStatus.SUCCESS,
      },
    });
    const purchasedContentIds = new Set<string>(
      ppvTransactions
        .filter((t) => t.referencedContentId)
        .map((t) => String(t.referencedContentId)),
    );
    //======================================================================================================================
    // Map to response body with actual subscriber counts and earnings
    return Promise.all(
      topTrending.map(async (content) => {
        const creatorId = Number(content.userId);
        const subscriberCount = subscriberMap.get(creatorId) || 0;
        const totalEarnings = earningsMap.get(creatorId) || 0;

        // Format subscribers: if >= 1000, show as "10K", "125K", etc.
        const subscribers =
          subscriberCount >= 1000
            ? `${Math.round(subscriberCount / 1000)}K`
            : subscriberCount.toString();

        const isFollowed = followedCreatorIds.has(creatorId);
        const isSubscribed = subscribedCreatorIds.has(creatorId);

        // Determine content preview image based on hierarchy
        // First check if trending content matches visibility, if not, get latest one
        let contentPreviewImage: string | null = null;
        let contentId: string | null = null;
        let contentPreviewType: 'media' | 'thumbnail' | null = null;

        if (!isSubscribed) {
          // For non-subscribers: first check if trending content is PUBLIC
          if (content.visibilityFor === ContentVisibility.PUBLIC) {
            // Use trending content if it's PUBLIC
            if (content.fileType === ContentFileType.VIDEO) {
              contentPreviewImage = null; // Thumbnail comes from Cloudflare Stream via media API
              contentPreviewType = 'thumbnail';
            } else {
              contentPreviewImage = content.mediaUrl || null;
              contentPreviewType = 'media';
            }
            contentId = content.id;
          } else {
            // If trending content is not PUBLIC, get latest PUBLIC content
            const publicContent = await this.contentRepo.findOne({
              where: {
                userId: creatorId.toString(),
                isDraft: false,
                visibilityFor: ContentVisibility.PUBLIC,
                moderationStatus: ContentModerationStatus.APPROVED,
              },
              order: { createdAt: 'DESC' },
            });

            if (publicContent) {
              if (publicContent.fileType === ContentFileType.VIDEO) {
                contentPreviewImage = null; // Thumbnail comes from Cloudflare Stream via media API
                contentPreviewType = 'thumbnail';
              } else {
                contentPreviewImage = publicContent.mediaUrl || null;
                contentPreviewType = 'media';
              }
              contentId = publicContent.id;
            }
          }
        } else {
          // For subscribers: check if trending content matches visibility criteria
          const hasPurchasedTrendingPPV =
            content.visibilityFor === ContentVisibility.PPV
              ? purchasedContentIds.has(content.id)
              : false;

          if (
            content.visibilityFor === ContentVisibility.PPV &&
            hasPurchasedTrendingPPV
          ) {
            // Trending content is PPV and purchased - use it
            if (content.fileType === ContentFileType.VIDEO) {
              contentPreviewImage = null; // Thumbnail comes from Cloudflare Stream via media API
              contentPreviewType = 'thumbnail';
            } else {
              contentPreviewImage = content.mediaUrl || null;
              contentPreviewType = 'media';
            }
            contentId = content.id;
          } else if (
            content.visibilityFor === ContentVisibility.SUBSCRIBERS ||
            content.visibilityFor === ContentVisibility.PUBLIC
          ) {
            // Trending content is SUBSCRIBERS or PUBLIC - use it
            if (content.fileType === ContentFileType.VIDEO) {
              contentPreviewImage = null; // Thumbnail comes from Cloudflare Stream via media API
              contentPreviewType = 'thumbnail';
            } else {
              contentPreviewImage = content.mediaUrl || null;
              contentPreviewType = 'media';
            }
            contentId = content.id;
          } else {
            // Trending content doesn't match visibility (PPV not purchased, or other type)
            // First check all purchased PPV content and get the latest one
            // Get all PPV content for this creator
            const allPpvContent = await this.contentRepo.find({
              where: {
                userId: creatorId.toString(),
                isDraft: false,
                visibilityFor: ContentVisibility.PPV,
                moderationStatus: ContentModerationStatus.APPROVED,
              },
              order: { createdAt: 'DESC' },
            });

            // Find the latest purchased PPV content
            const latestPurchasedPpv = allPpvContent.find((ppv) =>
              purchasedContentIds.has(ppv.id),
            );

            if (latestPurchasedPpv) {
              // Latest purchased PPV found - use it (even if trending is different/older)
              if (latestPurchasedPpv.fileType === ContentFileType.VIDEO) {
                contentPreviewImage = null; // Thumbnail comes from Cloudflare Stream via media API
                contentPreviewType = 'thumbnail';
              } else {
                contentPreviewImage = latestPurchasedPpv.mediaUrl || null;
                contentPreviewType = 'media';
              }
              contentId = latestPurchasedPpv.id;
            } else {
              // No purchased PPV, get latest SUBSCRIBERS or PUBLIC content
              const subscriberOrPublicContent = await this.contentRepo.findOne({
                where: {
                  userId: creatorId.toString(),
                  isDraft: false,
                  visibilityFor: In([
                    ContentVisibility.SUBSCRIBERS,
                    ContentVisibility.PUBLIC,
                  ]),
                  moderationStatus: ContentModerationStatus.APPROVED,
                },
                order: { createdAt: 'DESC' },
              });

              if (subscriberOrPublicContent) {
                if (subscriberOrPublicContent.fileType === ContentFileType.VIDEO) {
                  contentPreviewImage = null; // Thumbnail comes from Cloudflare Stream via media API
                  contentPreviewType = 'thumbnail';
                } else {
                  contentPreviewImage = subscriberOrPublicContent.mediaUrl || null;
                  contentPreviewType = 'media';
                }
                contentId = subscriberOrPublicContent.id;
              }
            }
          }
        }
        return {
          creatorId: content.userId || null,
          creatorName: content.user
            ? `${content.user.firstName || ''} ${content.user.lastName || ''}`.trim()
            : null,
          creatorUsername: content.user?.username || null,
          creatorProfileImage: content.user?.profileImage || null,
          subscribers: subscribers,
          monthlyPrice: subscriptionPriceMap.get(creatorId) || null,
          totalEarnings: totalEarnings,
          contentPreviewImage: contentPreviewImage || null,
          contentId: contentId || null,
          contentPreviewType: contentPreviewType || null,
          isFollowed: isFollowed,
          isSubscribed: isSubscribed,
        };
      }),
    );
  }
}
