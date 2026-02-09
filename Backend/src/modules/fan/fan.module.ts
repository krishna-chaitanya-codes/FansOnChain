import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TrendingContentService } from './application/trending-content.service';
import { FeedService } from './application/feed.service';
import { UserProfileService } from './application/user-profile.service';
import { CreatorSearchService } from './application/creator-search.service';
import { CreatorProfileService } from './application/creator-profile.service';
import { ViewService } from './application/view.service';
import { FanController } from './infra/fan.controller';
import { Content } from '../content/domain/content.entity';
import { Subscription } from '../subscription/domain/subscription.entity';
import { SubscriptionTier } from '../subscription/domain/subscription-tier.entity';
import { Follow } from '../follow/domain/follow.entity';
import { User } from '../user/domain/user.entity';
import { UserLike } from '../user-likes/domain/user-like.entity';
import { Transaction } from '../transactions/domain/transaction.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Content, Subscription, SubscriptionTier, Follow, User, UserLike, Transaction])],
  controllers: [FanController],
  providers: [TrendingContentService, FeedService, UserProfileService, CreatorSearchService, CreatorProfileService, ViewService],
})
export class FanModule {}
