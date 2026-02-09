import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CreatorService } from './application/creator.service';
import { EarningsService } from './application/earnings.service';
import { SubscriberService } from './application/subscriber.service';
import { ContentAnalyticsService } from './application/content-analytics.service';
import { LiveService } from './application/live.service';
import { MessagingService } from './application/messaging.service';
import { CreatorController } from './infra/creator.controller';
import { CreatorPublicController } from './infra/creator-public.controller';
import { ContentModule } from '../content/content.module';
import { UserModule } from '../user/user.module';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CreatorPublicService } from './application/creator-public.service';
import { WalletService } from './application/wallet.service';
import { Subscription } from '../subscription/domain/subscription.entity';
import { Content } from '../content/domain/content.entity';
import { User } from '../user/domain/user.entity';
import { Transaction } from '../transactions/domain/transaction.entity';

@Module({
  imports: [
    ContentModule,
    UserModule,
    TypeOrmModule.forFeature([Subscription, Content, User, Transaction]),
  ],
  controllers: [CreatorController, CreatorPublicController],
  providers: [
    CreatorService,
    CreatorPublicService,
    EarningsService,
    SubscriberService,
    ContentAnalyticsService,
    LiveService,
    MessagingService,
    // WalletService provides wallet balance lookups for dashboard when wallet is connected
    WalletService,
    RolesGuard,
  ],
  exports: [
    CreatorService,
    CreatorPublicService,
    EarningsService,
    SubscriberService,
    ContentAnalyticsService,
    LiveService,
    MessagingService,
  ],
})
export class CreatorModule {}
