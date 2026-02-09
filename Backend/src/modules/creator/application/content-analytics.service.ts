import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ContentService } from '../../content/application/content.service';
import {
  ContentAnalyticsOverview,
  ContentTopDto,
  ContentTopItem,
  ContentTopRankedItem,
} from '../dto/content-analytics.dto';
import { Transaction, TransactionStatus, TransactionType } from '../../transactions/domain/transaction.entity';

@Injectable()
export class ContentAnalyticsService {
  constructor(
    private readonly contentService: ContentService,
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
  ) {}

  async getAnalyticsOverview(userId: string): Promise<any> {
    const contents = await this.contentService.findByCreator(userId);

    const totalViews = contents.reduce((sum, c) => sum + (c.viewsCount || 0), 0);
    const totalLikes = contents.reduce((sum, c) => sum + (c.likesCount || 0), 0);
    const totalComments = contents.reduce(
      (sum, c) => sum + (c.commentCount || 0),
      0,
    );
    const totalShares = contents.reduce((sum, c) => sum + (c.sharesCount || 0), 0);

    const totalEngagements = totalLikes + totalComments + totalShares;
    const averageEngagementRate =
      totalViews > 0 ? (totalEngagements / totalViews) * 100 : 0;

    const publishedContent = contents.filter((c) => !c.isDraft).length;
    const draftContent = contents.filter((c) => c.isDraft).length;
    const averageViewsPerContent =
      publishedContent > 0 ? totalViews / publishedContent : 0;

    const mostViewed = contents.reduce(
      (max, c) => (!max || (c.viewsCount || 0) > max.viewsCount ? c : max),
      null as any,
    );

    return {
      totalViews,
      totalLikes,
      totalComments,
      totalShares,
      averageEngagementRate,
      totalContent: contents.length,
      publishedContent,
      draftContent,
      averageViewsPerContent,
      mostViewedContent: mostViewed
        ? {
            id: mostViewed.id,
            title: mostViewed.title,
            views: mostViewed.viewsCount || 0,
          }
        : null,
    };
  }

  async getTopContent(userId: string): Promise<ContentTopDto> {
    const contents = await this.contentService.findByCreator(userId);
    const publishedContents = contents.filter((c) => !c.isDraft);

    // Get all content IDs
    const contentIds = publishedContents.map((c) => c.id);

    // Calculate earnings for each content from transactions
    const earningsMap = new Map<string, number>();

    if (contentIds.length > 0) {
      // Query transactions for all content items at once
      const transactions = await this.transactionRepo.find({
        where: {
          referencedContentId: In(contentIds),
          toId: userId,
          status: TransactionStatus.SUCCESS,
          transactionType: In([TransactionType.PPV, TransactionType.TIP]),
        } as any,
      });

      // Calculate earnings per content
      transactions.forEach((tx) => {
        if (!tx.referencedContentId) return;

        const contentId = tx.referencedContentId;
        let earnings = 0;

        // Get creator earnings from paymentSplits if available
        if (tx.paymentSplits && tx.paymentSplits.length > 0) {
          const creatorSplit = tx.paymentSplits.find(
            (split) => split.recipientType === 'creator',
          );
          if (creatorSplit) {
            earnings = Number(creatorSplit.amountUsd ?? creatorSplit.amountCrypto ?? 0);
          }
        } else {
          // Fallback to total amount (use USD if available, otherwise crypto)
          earnings = Number(tx.totalAmountUsd ?? tx.totalAmountCrypto ?? 0);
        }

        // Sum earnings for this content
        const currentEarnings = earningsMap.get(contentId) || 0;
        earningsMap.set(contentId, currentEarnings + earnings);
      });
    }

    const contentItems: ContentTopItem[] = publishedContents.map((c) => {
      const totalEngagements =
        (c.likesCount || 0) + (c.commentCount || 0) + (c.sharesCount || 0);
      const engagementRate =
        (c.viewsCount || 0) > 0 ? (totalEngagements / c.viewsCount) * 100 : 0;
      // Get earnings from transactions, fallback to 0 if no transactions found
      const earnings = earningsMap.get(c.id) || 0;

      return {
        id: c.id,
        title: c.title,
        views: c.viewsCount || 0,
        likes: c.likesCount || 0,
        comments: c.commentCount || 0,
        shares: c.sharesCount || 0,
        //venkat change
        mediaUrl: c.mediaUrl,
        
        engagementRate,
        earnings,
        createdAt: c.createdAt,
      };
    });

    const topByEarnings: ContentTopRankedItem[] = [...contentItems]
      .sort((a, b) => b.earnings - a.earnings)
      .slice(0, 5)
      .map((item, index) => ({
        ...item,
        rank: index + 1,
      }));

    return {
      topByViews: [...contentItems].sort((a, b) => b.views - a.views).slice(0, 5),
      topByEngagement: [...contentItems]
        .sort((a, b) => b.engagementRate - a.engagementRate)
        .slice(0, 5),
      topByShares: [...contentItems].sort((a, b) => b.shares - a.shares).slice(0, 5),
      topByEarnings,
    };
  }

  private parseNumber(value?: string | number | null): number | null {
    if (value === undefined || value === null) return null;
    if (typeof value === 'number') return value;
    const num = Number(value);
    return Number.isNaN(num) ? null : num;
  }
}
