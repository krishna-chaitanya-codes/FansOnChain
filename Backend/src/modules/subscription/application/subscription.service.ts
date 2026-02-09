import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Subscription } from '../domain/subscription.entity';
import { SubscribeCreatorDto } from '../dto/subscribe-creator.dto';
import {
  SubscriptionTier,
} from '../domain/subscription-tier.entity';
import { CreateSubscriptionTierDto } from '../dto/create-subscription-tier.dto';
import { UpdateSubscriptionTierDto } from '../dto/update-subscription-tier.dto';
import { User, UserRole } from '../../user/domain/user.entity';
import { EmailService } from '../../email/application/email.service';
import { User as UserEntity } from '../../user/domain/user.entity';

@Injectable()
export class SubscriptionService {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionRepo: Repository<Subscription>,
    @InjectRepository(SubscriptionTier)
    private readonly tierRepo: Repository<SubscriptionTier>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly dataSource: DataSource,
    private readonly emailService: EmailService,
  ) {}
  async subscribeToCreator(userId: number, dto: SubscribeCreatorDto) {
    if (!dto.tierId) {
      throw new NotFoundException('Subscription tier ID is required');
    }
    const existing = await this.subscriptionRepo.findOne({
      where: { 
        subscriberUserId: userId, 
        creatorUserId: dto.creatorId,
        tierId: dto.tierId,
      },
    });
    if (existing && existing.status === 'active') {
      throw new NotFoundException('Already subscribed to this creator with this tier');
    }
    const tier = await this.tierRepo.findOne({
      where: { 
        id: dto.tierId.toString(),
        creatorUserId: dto.creatorId.toString()
      },
    });
    if (!tier) {
      throw new NotFoundException('Subscription tier not found for this creator');
    }
    if (!tier.isActive) {
      throw new NotFoundException('This subscription tier is not active');
    }
        throw new BadRequestException(
      'Payment must be processed through POST /transactions/confirm-payment endpoint. ' +
      'Please use the payment-info endpoint first to get payment splits, then confirm the payment.'
    );
  }
  async unsubscribeFromCreator(userId: number, dto: SubscribeCreatorDto) {
    if (!dto.tierId) {
      throw new NotFoundException('Subscription tier ID is required');
    }
    const existing = await this.subscriptionRepo.findOne({
      where: {
        subscriberUserId: userId,
        creatorUserId: dto.creatorId,
        tierId: dto.tierId,
        status: 'active',
      },
    });
    if (!existing) {
      throw new NotFoundException('No active subscription found for this creator and tier');
    }
    existing.status = 'inactive';
    existing.endDate = new Date();
    await this.subscriptionRepo.save(existing);
    try {
      const [fan, creator, tier] = await Promise.all([
        this.userRepository.findOne({ where: { id: userId.toString() } }),
        this.userRepository.findOne({ where: { id: dto.creatorId.toString() } }),
        this.tierRepo.findOne({ where: { id: dto.tierId.toString() } }),
      ]);
      if (fan && creator && tier) {
        this.emailService.sendSubscriptionCancelledNotification({
          fanEmail: fan.email,
          fanUsername: fan.username || fan.email.split('@')[0],
          creatorUsername: creator.username || creator.email.split('@')[0],
          tierName: tier.name,
          cancellationDate: new Date(),
          endDate: existing.endDate,
        }).catch((error) => {
          console.warn('Failed to send fan cancellation email:', error);
        });
      }
    } catch (emailError) {
      console.error('Error sending cancellation emails:', emailError);
    }
    return { message: 'unsubscribed' };
  }
  async deleteSubscription(userId: number, creatorId: number, tierId: number) {
    const existing = await this.subscriptionRepo.findOne({
      where: { 
        subscriberUserId: userId, 
        creatorUserId: creatorId,
        tierId: tierId
      },
    });
    if (!existing) {
      throw new NotFoundException('Subscription not found');
    }
    await this.subscriptionRepo.delete({ id: existing.id });
    return { success: true };
  }
  async getSubscribedCreators(userId: number) {
    const subs = await this.subscriptionRepo.find({
      where: { subscriberUserId: userId, status: 'active' },
    });
    const creatorIds = subs.map((s) => s.creatorUserId);
    if (!creatorIds.length) return [];

    const userRepo = this.subscriptionRepo.manager.getRepository(User);
    const creators = await userRepo.find({
      where: { id: In(creatorIds.map((id) => id.toString())) },
    });

    return creators.map((u) => ({
      creatorId: u.id,
      username: u.username,
      fullName: [u.firstName, u.lastName].filter(Boolean).join(' '),
      profileImage: u.profileImage,
    }));
  }
  // ===== Subscription tiers (creator and admin managed) =====
  async createTier(
    targetUserId: number,
    dto: CreateSubscriptionTierDto,
    userRole: UserRole,
    requestingUserId: number,
  ) {
    if (userRole !== UserRole.ADMIN && targetUserId !== requestingUserId) {
      throw new NotFoundException('You can only create tiers for yourself');
    }
    const existingTier = await this.tierRepo.findOne({
      where: {
        creatorUserId: targetUserId.toString(),
        name: dto.name,
      },
    });
    if (existingTier) {
      throw new BadRequestException(
        `You already have a "${dto.name}" tier. Each tier type (basic, premium, vip) can only be created once.`,
      );
    }
    const tier = this.tierRepo.create({
      creatorUserId: targetUserId.toString(),
      name: dto.name,
      priceUsd: dto.priceUsd ?? null,
      isActive: dto.isActive ?? true,
    });
    return this.tierRepo.save(tier);
  }
  async getTiers(userId: number, userRole: UserRole) {
    const creatorTiers = await this.tierRepo.find({
      where: { creatorUserId: userId.toString() },
      order: { createdAt: 'DESC' },
    });
    return creatorTiers;
  }
  async getTiersByCreatorId(creatorId: number) {
    const creatorTiers = await this.tierRepo.find({
      where: { 
        creatorUserId: creatorId.toString(), 
        isActive: true 
      },
      order: { createdAt: 'DESC' },
    });
    return creatorTiers;
  }
  async updateTier(
    requestingUserId: number,
    tierId: string,
    dto: UpdateSubscriptionTierDto,
    userRole: UserRole,
  ) {
    const tier = await this.tierRepo.findOne({
      where: { id: tierId },
    });

    if (!tier) {
      throw new NotFoundException('Subscription tier not found');
    } 
    if (userRole !== UserRole.ADMIN && tier.creatorUserId !== requestingUserId.toString()) {
      throw new NotFoundException('You can only update your own tiers');
    }
    if (dto.name !== undefined) tier.name = dto.name;
    if (dto.priceUsd !== undefined) {
      tier.priceUsd = dto.priceUsd;
    }
    if (dto.billingCycle !== undefined) tier.billingCycle = dto.billingCycle;
    if (dto.isActive !== undefined) tier.isActive = dto.isActive;
    return this.tierRepo.save(tier);
  }
  async deleteTier(
    requestingUserId: number,
    tierId: string,
    userRole: UserRole,
  ) {
    const tier = await this.tierRepo.findOne({
      where: { id: tierId },
    });
    if (!tier) {
      throw new NotFoundException('Subscription tier not found');
    }
    if (userRole !== UserRole.ADMIN && tier.creatorUserId !== requestingUserId.toString()) {
      throw new NotFoundException('You can only delete your own tiers');
    }
    await this.tierRepo.remove(tier);
    return { success: true };
  }
  async checkSubscriptionStatus(userId: number, creatorId: number, tierId?: number) {
    const whereCondition: any = {
      subscriberUserId: userId,
      creatorUserId: creatorId,
      status: 'active',
    };
    if (tierId !== undefined) {
      whereCondition.tierId = tierId;
    }
    const subscription = await this.subscriptionRepo.findOne({
      where: whereCondition,
      relations: [],
    });
    if (!subscription) {
      return {
        isSubscribed: false,
        subscription: null,
      };
    }
    let tier: SubscriptionTier | null = null;
    if (subscription.tierId) {
      tier = await this.tierRepo.findOne({
        where: { id: subscription.tierId.toString() },
      });
    }
    return {
      isSubscribed: true,
      subscription: {
        id: subscription.id,
        tierId: subscription.tierId,
        status: subscription.status,
        startDate: subscription.startDate,
        autoRenew: subscription.autoRenew,
        tier: tier ? {
          id: tier.id,
          name: tier.name,
          priceUsd: tier.priceUsd,
          billingCycle: tier.billingCycle,
        } : null,
      },
    };
  }

}
