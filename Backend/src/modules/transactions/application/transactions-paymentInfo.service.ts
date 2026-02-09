import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../../user/domain/user.entity';
import { SubscriptionTier } from '../../subscription/domain/subscription-tier.entity';
import { Content, ContentVisibility } from '../../content/domain/content.entity';
import { AdminSettingsService } from '../../admin/application/admin-settings.service';
import { AgentRelationshipService } from '../../agent/application/agent-relationship.service';
import { TokenPriceService } from './token-price.service';

@Injectable()
export class TransactionsPaymentInfoService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(SubscriptionTier)
    private readonly subscriptionTierRepo: Repository<SubscriptionTier>,
    @InjectRepository(Content)
    private readonly contentRepo: Repository<Content>,
    private readonly adminSettingsService: AdminSettingsService,
    private readonly agentRelationshipService: AgentRelationshipService,
    private readonly tokenPriceService: TokenPriceService,
  ) {}
  async getPaymentInfo(
    creatorId: string,
    subscriptionTierId?: string,
    contentId?: string,
    coin?: string,
  ): Promise<{
    totalPriceUsd: number;
    amount: number;
    coin: string;
    creator: {
      walletAddress: string | null;
      amount: number;
      coin: string;
      percentage: number;
    };
    admin: {
      walletAddress: string | null;
      amount: number;
      coin: string;
      percentage: number;
    };
    agent?: {
      walletAddress: string | null;
      amount: number;
      coin: string;
      percentage: number;
    };
  }> {
    if (!subscriptionTierId && !contentId) {
      throw new BadRequestException('Either subscriptionTierId or contentId must be provided');
    }
    if (subscriptionTierId && contentId) {
      throw new BadRequestException('Cannot provide both subscriptionTierId and contentId');
    }
    const creator = await this.userRepo.findOne({
      where: { id: creatorId, role: UserRole.CREATOR },
      select: ['id', 'walletAddress'],
    });

    if (!creator) {
      throw new NotFoundException('Creator not found');
    }
    let priceUsd: number;
    if (subscriptionTierId) {
      const subscriptionTier = await this.subscriptionTierRepo.findOne({
        where: { id: subscriptionTierId },
      });
      if (!subscriptionTier) {
        throw new NotFoundException('Subscription tier not found');
      }
      if (subscriptionTier.creatorUserId && subscriptionTier.creatorUserId !== creatorId) {
        throw new BadRequestException('Subscription tier does not belong to this creator');
      }
      const tierPriceUsd = subscriptionTier.priceUsd;
      if (!tierPriceUsd || tierPriceUsd <= 0) {
        throw new BadRequestException('Subscription tier price is not set or invalid');
      }
      priceUsd = tierPriceUsd;
    } else if (contentId) {
      const content = await this.contentRepo.findOne({
        where: { id: contentId },
      });
      if (!content) {
        throw new NotFoundException('Content not found');
      }
      if (content.userId !== creatorId) {
        throw new BadRequestException('Content does not belong to this creator');
      }
      if (content.visibilityFor !== ContentVisibility.PPV) {
        throw new BadRequestException('Content is not available for PPV purchase');
      }
      const contentPriceUsd = content.priceInUsd ? Number(content.priceInUsd) : null;
      if (!contentPriceUsd || contentPriceUsd <= 0) {
        throw new BadRequestException('Content price is not set or invalid');
      }
      priceUsd = contentPriceUsd;
    } else {
      throw new BadRequestException('Either subscriptionTierId or contentId must be provided');
    }
    const coinLower = (coin ?? 'sol').toLowerCase();
    const platformFeePercent = await this.adminSettingsService.getPlatformFeePercent();
    const agentRelationship = await this.agentRelationshipService.getCreatorAgent(creatorId);
    const agentFeePercent = agentRelationship?.commissionPercent
      ? Number(agentRelationship.commissionPercent)
      : 0;
    const creatorPercent = 100 - platformFeePercent - agentFeePercent;
    let totalAmount: number;
    let creatorAmount: number;
    let platformFeeAmount: number;
    let agentFeeAmount: number;
    let tokenPriceUsd: number;
    if (coinLower === 'usdt' || coinLower === 'usdc') {
      tokenPriceUsd = 1.0;
    } else {
      tokenPriceUsd = await this.tokenPriceService.getTokenPrice(coinLower);
    }
    totalAmount = priceUsd / tokenPriceUsd;
    platformFeeAmount = totalAmount * (platformFeePercent / 100);
    agentFeeAmount = totalAmount * (agentFeePercent / 100);
    creatorAmount = totalAmount * (creatorPercent / 100);
    const adminUser = await this.userRepo.findOne({
      where: { role: UserRole.ADMIN },
      select: ['walletAddress'],
      order: { createdAt: 'ASC' },
    });
    const response: {
      totalPriceUsd: number;
      amount: number;
      coin: string;
      creator: {
        walletAddress: string | null;
        amount: number;
        coin: string;
        percentage: number;
      };
      admin: {
        walletAddress: string | null;
        amount: number;
        coin: string;
        percentage: number;
      };
      agent?: {
        walletAddress: string | null;
        amount: number;
        coin: string;
        percentage: number;
      };
    } = {
      totalPriceUsd: priceUsd,
      amount: Number(totalAmount.toFixed(8)),
      coin: coinLower,
      creator: {
        walletAddress: creator.walletAddress,
        amount: Number(creatorAmount.toFixed(8)),
        coin: coinLower,
        percentage: creatorPercent,
      },
      admin: {
        walletAddress: adminUser?.walletAddress ?? null,
        amount: Number(platformFeeAmount.toFixed(8)),
        coin: coinLower,
        percentage: platformFeePercent,
      },
    };
    if (agentRelationship && agentRelationship.agent && agentFeePercent > 0) {
      response.agent = {
        walletAddress: agentRelationship.agent.walletAddress ?? null,
        amount: Number(agentFeeAmount.toFixed(8)),
        coin: coinLower,
        percentage: agentFeePercent,
      };
    }
    return response;
  }
}

