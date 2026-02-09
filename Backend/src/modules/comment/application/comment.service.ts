import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Comment } from '../domain/comment.entity';
import { CreateCommentDto } from '../dto/create-comment.dto';
import { Content } from '../../content/domain/content.entity';
import { User } from '../../user/domain/user.entity';
import { formatTimeAgo } from '../../../common/utils/time-ago.util';
import { RealtimeGateway } from '../../realtime/infra/realtime.gateway';

@Injectable()
export class CommentService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentRepo: Repository<Comment>,
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @Inject(forwardRef(() => RealtimeGateway))
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async createComment(dto: CreateCommentDto, userId: number) {
    const comment = this.commentRepo.create({ ...dto, userId });
    const saved = await this.commentRepo.save(comment);
    // Increment comment_count in content
    const content = await this.contentRepo.findOneBy({ id: String(dto.contentId) });
    if (content) {
      content.commentCount += 1;
      await this.contentRepo.save(content);
    }
    
    // Get user info for real-time broadcast
    const user = await this.userRepo.findOneBy({ id: userId.toString() });
    const commentWithUser = {
      id: saved.id,
      contentId: saved.contentId,
      userId: saved.userId,
      commentText: saved.commentText,
      likesCount: saved.likesCount,
      createdAt: saved.createdAt,
      timeAgo: formatTimeAgo(saved.createdAt),
      user: {
        username: user?.username || '',
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        profileImage: user?.profileImage || null,
      },
      user_name: user?.username || '', // Keep for backward compatibility
    };
    
    // Broadcast new comment and updated comment count to all clients in content room
    this.realtimeGateway.broadcastNewComment(
      dto.contentId,
      commentWithUser,
      content?.commentCount,
    );
    
    return saved;
  }

  async getCommentsByContent(contentId: number) {
    const comments = await this.commentRepo.find({ where: { contentId, isDeleted: false } });
    if (!comments.length) return [];
    // Get userIds
    const userIds = comments.map((c) => c.userId.toString());
    // Get users using In operator (replaces deprecated findByIds)
    const users = await this.userRepo.find({
      where: { id: In(userIds) },
    });
    // Map comments to desired output - include id and userId for frontend
    return comments.map((c) => {
      const user = users.find((u) => String(u.id) === String(c.userId));
      return {
        id: c.id,
        userId: c.userId,
        contentId: c.contentId,
        commentText: c.commentText,
        likesCount: c.likesCount,
        createdAt: c.createdAt,
        timeAgo: formatTimeAgo(c.createdAt),
        user: {
          username: user?.username || '',
          firstName: user?.firstName || '',
          lastName: user?.lastName || '',
          profileImage: user?.profileImage || null,
        },
        user_name: user?.username || '', // Keep for backward compatibility
      };
    });
  }


  async deleteComment(id: number, userId: number) {
    const comment = await this.commentRepo.findOneBy({ id });
    if (!comment || comment.isDeleted) return { deleted: false };
    if (Number(comment.userId) !== Number(userId)) return { deleted: false, error: 'Not allowed' };
    await this.commentRepo.update(id, { isDeleted: true });
    // Decrement comment_count in content
    const content = await this.contentRepo.findOneBy({ id: String(comment.contentId) });
    if (content && content.commentCount > 0) {
      content.commentCount -= 1;
      await this.contentRepo.save(content);
    }
    
    // Broadcast comment deletion and updated comment count
    this.realtimeGateway.broadcastCommentDeleted(
      comment.contentId,
      id,
      content?.commentCount,
    );
    
    return { deleted: true };
  }
}
