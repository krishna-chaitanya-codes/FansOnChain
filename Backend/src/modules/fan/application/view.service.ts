import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Content } from '../../content/domain/content.entity';

/**
 * In-memory cache to track last view time per user+post combination
 * Format: "userId:postId" -> timestamp
 */
const viewCooldownCache = new Map<string, number>();

// 30 minutes in milliseconds
const COOLDOWN_PERIOD_MS = 30 * 60 * 1000;

@Injectable()
export class ViewService {
  constructor(
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Add a view to a post
   * @param postId - The content/post ID
   * @param userId - The user ID (required)
   * @returns Object with message indicating if view was counted or already counted
   */
  async addView(
    postId: string,
    userId: number,
  ): Promise<{ message: string; viewsCount?: number }> {
    // Validate post exists
    const content = await this.contentRepo.findOne({
      where: { id: postId },
    });

    if (!content) {
      throw new NotFoundException(`Post with ID ${postId} not found`);
    }

    // Create a unique key for cooldown check using userId
    const cooldownKey = `user:${userId}:post:${postId}`;

    // Check if view was already counted within cooldown period
    const lastViewTime = viewCooldownCache.get(cooldownKey);
    const now = Date.now();

    if (lastViewTime && now - lastViewTime < COOLDOWN_PERIOD_MS) {
      // View already counted within last 30 minutes
      return { message: 'already counted' };
    }

    // Update cooldown cache
    viewCooldownCache.set(cooldownKey, now);

    // Clean up old entries periodically (optional optimization)
    // For now, we'll let the Map grow, but in production you might want to clean it periodically

    // Increment view count using transaction for safety
    await this.dataSource.transaction(async (manager) => {
      await manager.increment(Content, { id: postId }, 'viewsCount', 1);
    });

    // Fetch updated content to return new views count
    const updatedContent = await this.contentRepo.findOne({
      where: { id: postId },
      select: ['viewsCount'],
    });

    return {
      message: 'view counted',
      viewsCount: updatedContent?.viewsCount ?? content.viewsCount + 1,
    };
  }
}

