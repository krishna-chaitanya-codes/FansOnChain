import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Follow } from '../domain/follow.entity';
import { User } from '../../user/domain/user.entity';
import { FollowCreatorDto } from '../dto/follow-creator.dto';

@Injectable()
export class FollowService {
  constructor(
    @InjectRepository(Follow)
    private readonly followRepo: Repository<Follow>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /**
   * Follow a creator
   */
  async followCreator(followerId: number, dto: FollowCreatorDto) {
    const creatorId = dto.creatorId;

    // Prevent users from following themselves
    if (followerId === creatorId) {
      throw new BadRequestException('You cannot follow yourself');
    }

    // Check if creator exists
    const creator = await this.userRepo.findOne({ where: { id: creatorId.toString() } });
    if (!creator) {
      throw new NotFoundException('Creator not found');
    }

    // Check if already following
    const existingFollow = await this.followRepo.findOne({
      where: {
        followerId,
        creatorId,
      },
    });

    if (existingFollow) {
      throw new ConflictException('You are already following this creator');
    }

    // Create follow relationship
    const follow = this.followRepo.create({
      followerId,
      creatorId,
    });
    await this.followRepo.save(follow);

    // Update creator's followers count
    await this.incrementFollowersCount(creatorId);

    return {
      success: true,
      message: 'Successfully followed creator',
      followId: follow.id,
    };
  }

  /**
   * Unfollow a creator
   */
  async unfollowCreator(followerId: number, dto: FollowCreatorDto) {
    const creatorId = dto.creatorId;

    // Find the follow relationship
    const follow = await this.followRepo.findOne({
      where: {
        followerId,
        creatorId,
      },
    });

    if (!follow) {
      throw new NotFoundException('You are not following this creator');
    }

    // Delete the follow relationship
    await this.followRepo.remove(follow);

    // Update creator's followers count
    await this.decrementFollowersCount(creatorId);

    return {
      success: true,
      message: 'Successfully unfollowed creator',
    };
  }

  /**
   * Get followers list for a creator
   */
  async getFollowers(creatorId: number) {
    // Check if creator exists
    const creator = await this.userRepo.findOne({ where: { id: creatorId.toString() } });
    if (!creator) {
      throw new NotFoundException('Creator not found');
    }

    // Get all followers with user details
    const follows = await this.followRepo.find({
      where: { creatorId },
      relations: [],
      order: { createdAt: 'DESC' },
    });

    // Get follower user IDs
    const followerIds = follows.map((f) => f.followerId.toString());

    if (followerIds.length === 0) {
      return [];
    }

    // Get follower user details
    const followers = await this.userRepo.find({
      where: { id: In(followerIds) },
    });

    // Map to response format
    return followers.map((user) => ({
      id: user.id,
      username: user.username,
      fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || null,
      profileImage: user.profileImage,
    }));
  }

  /**
   * Get following list for a user (creators the user follows)
   */
  async getFollowing(followerId: number) {
    // Get all creators the user follows
    const follows = await this.followRepo.find({
      where: { followerId },
      order: { createdAt: 'DESC' },
    });

    // Get creator user IDs
    const creatorIds = follows.map((f) => f.creatorId.toString());

    if (creatorIds.length === 0) {
      return [];
    }

    // Get creator user details
    const creators = await this.userRepo.find({
      where: { id: In(creatorIds) },
    });

    // Map to response format
    return creators.map((user) => ({
      id: user.id,
      username: user.username,
      fullName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || null,
      profileImage: user.profileImage,
    }));
  }

  /**
   * Check if user is following a creator
   */
  async isFollowing(followerId: number, creatorId: number): Promise<boolean> {
    const follow = await this.followRepo.findOne({
      where: {
        followerId,
        creatorId,
      },
    });
    return !!follow;
  }

  /**
   * Increment followers count for a creator
   */
  private async incrementFollowersCount(creatorId: number) {
    await this.userRepo.increment({ id: creatorId.toString() }, 'followersCount', 1);
  }

  /**
   * Decrement followers count for a creator
   */
  private async decrementFollowersCount(creatorId: number) {
    const user = await this.userRepo.findOne({ where: { id: creatorId.toString() } });
    if (user && user.followersCount > 0) {
      await this.userRepo.decrement({ id: creatorId.toString() }, 'followersCount', 1);
    }
  }
}

