import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import {
  Content,
  ContentFileType,
  ContentVisibility,
  ContentModerationStatus,
} from '../../content/domain/content.entity';
import { Follow } from '../../follow/domain/follow.entity';
import { Subscription } from '../../subscription/domain/subscription.entity';
import {
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../../transactions/domain/transaction.entity';
import { UserLike } from '../../user-likes/domain/user-like.entity';
import { formatTimeAgo } from '../../../common/utils/time-ago.util';

@Injectable()
export class FeedService {
  constructor(
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
    @InjectRepository(Follow)
    private readonly followRepo: Repository<Follow>,
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(UserLike)
    private readonly userLikeRepo: Repository<UserLike>,
  ) {}


  /**
   * Get feed for a user based on followers and subscriptions
   */
  async getFeed(userId: number, page: number = 1, pageSize: number = 10) {
    // Get all creators the user follows
    const follows = await this.followRepo.find({
      where: { followerId: userId },
    });
    const followedCreatorIds = follows.map((f) => f.creatorId.toString());

    // Get all active subscriptions
    const activeSubscriptions = await this.subscriptionRepo.find({
      where: {
        subscriberUserId: userId,
        status: 'active',
      },
    });
    const subscribedCreatorIds = activeSubscriptions.map((s) => s.creatorUserId.toString());
    const subscriptionTierMap = new Map<string, number>();
    activeSubscriptions.forEach((sub) => {
      subscriptionTierMap.set(sub.creatorUserId.toString(), sub.tierId || 0);
    });

    // Get expired subscriptions (for blurred content)
    const expiredSubscriptions = await this.subscriptionRepo.find({
      where: {
        subscriberUserId: userId,
        status: 'expired',
      },
    });
    const expiredCreatorIds = expiredSubscriptions.map((s) => s.creatorUserId.toString());

    // Get all PPV purchases from Transaction table
    const purchasedContentIds = await this.getPurchasedContentIds(userId);

    // Get user's liked content IDs
    const userLikes = await this.userLikeRepo.find({
      where: {
        userId,
        targetType: 'content',
        likeStatus: true,
      },
    });
    // Convert to Set of strings to match Content.id type (string)
    const likedContentIds = new Set(userLikes.map((like) => String(like.contentId)));

    // Get all relevant creator IDs (followed OR subscribed)
    const relevantCreatorIds = [
      ...new Set([...followedCreatorIds, ...subscribedCreatorIds]),
    ];

    if (relevantCreatorIds.length === 0) {
      return {
        items: [],
        total: 0,
        page,
        pageSize,
        totalPages: 0,
      };
    }

    // Build query for content
    const qb = this.contentRepo
      .createQueryBuilder('content')
      .leftJoinAndSelect('content.user', 'user')
      .where('content.userId IN (:...creatorIds)', { creatorIds: relevantCreatorIds })
      .andWhere('content.moderationStatus = :status', {
        status: ContentModerationStatus.APPROVED,
      })
      .andWhere('content.isDraft = :isDraft', { isDraft: false })
      .orderBy('content.createdAt', 'DESC');

    const [contents, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    // Process each content item with visibility rules
    const feedItems = await Promise.all(
      contents.map((content) => this.processFeedItem(
        content,
        userId,
        followedCreatorIds,
        subscribedCreatorIds,
        subscriptionTierMap,
        expiredCreatorIds,
        purchasedContentIds,
        likedContentIds,
      )),
    );

    // Filter out content that shouldn't appear (Case 3: subscribed but not following)
    const filteredItems = feedItems.filter((item) => {
      const creatorId = item.creator?.id;
      if (!creatorId) return false;
      
      const isSubscribed = subscribedCreatorIds.includes(creatorId);
      const isFollowing = followedCreatorIds.includes(creatorId);

      // Case 3: If subscribed but not following, don't show in feed
      if (isSubscribed && !isFollowing) {
        return false;
      }

      return true;
    });

    // Recalculate total after filtering
    const totalAfterFilter = filteredItems.length;

    return {
      items: filteredItems,
      total: totalAfterFilter,
      page,
      pageSize,
      totalPages: Math.ceil(totalAfterFilter / pageSize),
    };
  }


  /**
   * Get feed for a specific creator (combines subscription and follow logic)
   * Works for both subscribed and/or followed creators
   */
  async getCreatorFeed(
    userId: number,
    creatorId: number,
    page: number = 1,
    pageSize: number = 20,
  ) {
    // Check if user is following this creator
    const follow = await this.followRepo.findOne({
      where: {
        followerId: userId,
        creatorId: creatorId,
      },
    });
    const isFollowing = !!follow;

    // Check if user is subscribed to this creator
    const subscription = await this.subscriptionRepo.findOne({
      where: {
        subscriberUserId: userId,
        creatorUserId: creatorId,
        status: 'active',
      },
    });
    const isSubscribed = !!subscription;

    // User must be either following or subscribed
    if (!isFollowing && !isSubscribed) {
      throw new NotFoundException('You are not following or subscribed to this creator');
    }

    const userTierId = subscription?.tierId || 0;

    // Get expired subscription status
    const expiredSubscription = await this.subscriptionRepo.findOne({
      where: {
        subscriberUserId: userId,
        creatorUserId: creatorId,
        status: 'expired',
      },
    });
    const isExpiredSubscription = !!expiredSubscription;

    // Get all PPV purchases for this user from Transaction table
    const purchasedContentIds = await this.getPurchasedContentIds(userId);

    // Get content from this creator only
    const qb = this.contentRepo
      .createQueryBuilder('content')
      .leftJoinAndSelect('content.user', 'user')
      .where('content.userId = :creatorId', { creatorId: creatorId.toString() })
      .andWhere('content.moderationStatus = :status', {
        status: ContentModerationStatus.APPROVED,
      })
      .andWhere('content.isDraft = :isDraft', { isDraft: false })
      .orderBy('content.createdAt', 'DESC');

    const [contents, total] = await qb
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    // Get user's liked content IDs
    const userLikes = await this.userLikeRepo.find({
      where: {
        userId,
        targetType: 'content',
        likeStatus: true,
      },
    });
    // Convert to Set of strings to match Content.id type (string)
    const likedContentIds = new Set(userLikes.map((like) => String(like.contentId)));

    // Process each content item with unified visibility rules
    const feedItems = await Promise.all(
      contents.map((content) =>
        this.processFeedItemForCreator(
          content,
          userId,
          isFollowing,
          isSubscribed,
          userTierId,
          isExpiredSubscription,
          purchasedContentIds,
          likedContentIds,
        ),
      ),
    );

    return {
      items: feedItems,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * Get PPV purchased content IDs for a user from Transaction table
   */
  private async getPurchasedContentIds(userId: number): Promise<string[]> {
    const ppvTransactions = await this.transactionRepo.find({
      where: {
        fromId: userId.toString(),
        transactionType: TransactionType.PPV,
        status: TransactionStatus.SUCCESS,
      },
    });
    return ppvTransactions
      .filter((t) => t.referencedContentId)
      .map((t) => String(t.referencedContentId));
  }


  /**
   * Process a single feed item with all visibility rules
   */
  private async processFeedItem(
    content: Content,
    userId: number,
    followedCreatorIds: string[],
    subscribedCreatorIds: string[],
    subscriptionTierMap: Map<string, number>,
    expiredCreatorIds: string[],
    purchasedContentIds: string[],
    likedContentIds: Set<string>,
  ) {
    const creatorId = content.userId;
    const isFollowing = followedCreatorIds.includes(creatorId);
    const isSubscribed = subscribedCreatorIds.includes(creatorId);
    const userTierId = subscriptionTierMap.get(creatorId) || 0;
    const isExpiredSubscription = expiredCreatorIds.includes(creatorId);
    // Ensure both are strings for comparison
    const hasPurchasedPPV = purchasedContentIds.includes(String(content.id));

    let isBlurred = false;
    let canAccess = false;
    let blurReason: string | null = null;

    // Case 4: PPV content - accessible if purchased
    if (content.visibilityFor === ContentVisibility.PPV) {
      if (hasPurchasedPPV) {
        canAccess = true;
        isBlurred = false;
      } else {
        canAccess = false;
        isBlurred = true;
        blurReason = 'ppv_not_purchased';
      }
    }
    // Public content - always accessible
    else if (content.visibilityFor === ContentVisibility.PUBLIC) {
      canAccess = true;
      isBlurred = false;
    }
    // Subscription content
    else if (content.visibilityFor === ContentVisibility.SUBSCRIBERS) {
      // Case 1: Following but not subscribed - blurred
      if (isFollowing && !isSubscribed) {
        canAccess = false;
        isBlurred = true;
        blurReason = 'subscription_required';
      }
      // Case 2: Subscribed and following - check tier access
      else if (isSubscribed && isFollowing) {
        // If content has no tierId, it's accessible to all subscribers
        if (content.tierId === null) {
          canAccess = true;
          isBlurred = false;
        } else {
          // User must be subscribed to the same tier as the content
          // Note: For tier hierarchy (Tier 1 < Tier 2 < Tier 3), you may need to implement
          // a tier level/priority system. For now, exact match is required.
          if (userTierId === content.tierId) {
            canAccess = true;
            isBlurred = false;
          } else {
            canAccess = false;
            isBlurred = true;
            blurReason = 'tier_mismatch';
          }
        }
      }
      // Case 6: Expired subscription - blurred
      else if (isExpiredSubscription && isFollowing) {
        canAccess = false;
        isBlurred = true;
        blurReason = 'subscription_expired';
      }
      // Not following or subscribed - don't show (handled by filter)
      else {
        canAccess = false;
        isBlurred = true;
        blurReason = 'subscription_required';
      }
    }

    const isLiked = likedContentIds.has(content.id);
    return this.buildFeedItemResponse(content, canAccess, isBlurred, blurReason, isLiked);
  }

  /**
   * Unified method to process feed item for a creator
   * Handles both followed and/or subscribed scenarios
   */
  private async processFeedItemForCreator(
    content: Content,
    userId: number,
    isFollowing: boolean,
    isSubscribed: boolean,
    userTierId: number,
    isExpiredSubscription: boolean,
    purchasedContentIds: string[],
    likedContentIds: Set<string>,
  ) {
    // Ensure both are strings for comparison
    const hasPurchasedPPV = purchasedContentIds.includes(String(content.id));

    let isBlurred = false;
    let canAccess = false;
    let blurReason: string | null = null;

    // Case 1: PPV content - accessible only if purchased
    if (content.visibilityFor === ContentVisibility.PPV) {
      if (hasPurchasedPPV) {
        canAccess = true;
        isBlurred = false;
      } else {
        canAccess = false;
        isBlurred = true;
        blurReason = 'ppv_not_purchased';
      }
    }
    // Case 2: Public content - always accessible
    else if (content.visibilityFor === ContentVisibility.PUBLIC) {
      canAccess = true;
      isBlurred = false;
    }
    // Case 3: Subscription-only content
    else if (content.visibilityFor === ContentVisibility.SUBSCRIBERS) {
      // Not subscribed - blurred
      if (!isSubscribed) {
        canAccess = false;
        isBlurred = true;
        blurReason = 'subscription_required';
      }
      // Subscribed but expired - blurred
      else if (isExpiredSubscription) {
        canAccess = false;
        isBlurred = true;
        blurReason = 'subscription_expired';
      }
      // Active subscription - check tier access
      else {
        // Content with no tier restriction - accessible to all subscribers
        if (content.tierId === null) {
          canAccess = true;
          isBlurred = false;
        }
        // Content with tier restriction - must match user's tier
        else {
          if (userTierId === content.tierId) {
            canAccess = true;
            isBlurred = false;
          } else {
            canAccess = false;
            isBlurred = true;
            blurReason = 'tier_mismatch';
          }
        }
      }
    }

    const isLiked = likedContentIds.has(content.id);
    return this.buildFeedItemResponse(content, canAccess, isBlurred, blurReason, isLiked);
  }


  /**
   * Build feed item response
   */
  private buildFeedItemResponse(
    content: Content,
    canAccess: boolean,
    isBlurred: boolean,
    blurReason: string | null,
    isLiked: boolean,
  ) {
    const response: any = {
      id: content.id,
      title: content.title,
      description: content.description,
      fileType: content.fileType,
      visibilityFor: content.visibilityFor,
      priceCrypto: content.priceCrypto,
      priceInUsd: content.priceInUsd,
      currency: content.currency,
      // Images should not expose view metrics
      viewsCount:
        content.fileType === ContentFileType.IMAGE ? 0 : content.viewsCount,
      likesCount: content.likesCount,
      commentCount: content.commentCount,
      sharesCount: content.sharesCount,

      createdAtAgo: formatTimeAgo(content.createdAt),
      isBlurred,
      canAccess,
      blurReason,
      isLiked,
      creator: {
        id: content.user?.id,
        username: content.user?.username,
        firstName: content.user?.firstName,
        lastName: content.user?.lastName,
        profileImage: content.user?.profileImage,
      },
    };

    // Add media based on access
    if (canAccess && !isBlurred) {
      // User has access - show full media
      response.mediaUrl = content.mediaUrl || null;
      // Thumbnail for videos is available from Cloudflare Stream via media API (X-Thumbnail-Url header)
      response.thumbnailUrl = null;
    } else {
      // For blurred content (not purchased/not accessible)
      if (content.fileType === ContentFileType.IMAGE) {
        // For images, show the mediaUrl as preview (frontend will blur it)
        response.mediaUrl = content.mediaUrl || null;
        response.thumbnailUrl = null;
      } else {
        // For videos, mediaUrl is available but thumbnail comes from Cloudflare Stream
        // Frontend should call media API to get thumbnail from X-Thumbnail-Url header
        response.mediaUrl = content.visibilityFor === ContentVisibility.PPV ? null : content.mediaUrl || null;
        response.thumbnailUrl = null;
      }
    }

    return response;
  }
}
