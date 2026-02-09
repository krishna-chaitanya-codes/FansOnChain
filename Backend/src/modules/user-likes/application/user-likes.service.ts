import { Injectable, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserLike } from '../domain/user-like.entity';
import { Content } from '../../content/domain/content.entity';
import { LikeContentDto } from '../dto/like-content.dto';
import { RealtimeGateway } from '../../realtime/infra/realtime.gateway';

@Injectable()
export class UserLikesService {
  constructor(
    @InjectRepository(UserLike)
    private readonly userLikeRepo: Repository<UserLike>,
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
    @Inject(forwardRef(() => RealtimeGateway))
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async getLikedContentIds(userId: number) {
    const likes = await this.userLikeRepo.find({ where: { userId, likeStatus: true, targetType: 'content' } });
    return likes.map(like => like.contentId);
  }

  async likeContent(userId: number, dto: LikeContentDto) {
    // Only handle content (post) likes
    if (dto.targetType !== 'content') {
      throw new NotFoundException('Only content likes are supported');
    }

    // Find existing like
    const existing = await this.userLikeRepo.findOneBy({
      userId,
      contentId: dto.contentId,
      targetType: dto.targetType,
    });

    const content = await this.contentRepo.findOneBy({ id: String(dto.contentId) });
    if (!content) {
      throw new NotFoundException('Content not found');
    }

    if (existing) {
      // Toggle like status
      existing.likeStatus = !existing.likeStatus;
      await this.userLikeRepo.save(existing);
      // Update likesCount for total likes from all users
      if (existing.likeStatus) {
        content.likesCount += 1;
      } else {
        content.likesCount = Math.max(0, content.likesCount - 1);
      }
      await this.contentRepo.save(content);
      
      // Broadcast content liked/unliked
      this.realtimeGateway.broadcastContentLiked(dto.contentId, {
        contentId: dto.contentId,
        likesCount: content.likesCount,
        likeStatus: existing.likeStatus,
        userId: userId,
      });
      
      return { toggled: true, likeStatus: existing.likeStatus, likesCount: content.likesCount };
    }

    // New like for content
    const like = this.userLikeRepo.create({
      likeStatus: true,
      userId,
      contentId: dto.contentId,
      targetType: dto.targetType,
    });
    await this.userLikeRepo.save(like);
    content.likesCount += 1;
    await this.contentRepo.save(content);
    
    // Broadcast content liked
    this.realtimeGateway.broadcastContentLiked(dto.contentId, {
      contentId: dto.contentId,
      likesCount: content.likesCount,
      likeStatus: true,
      userId: userId,
    });
    
    return { liked: true, likesCount: content.likesCount };
  }
}
