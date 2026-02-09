import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subscription } from './domain/subscription.entity';
import { SubscriptionService } from './application/subscription.service';
import { SubscriptionExpirationService } from './application/subscription-expiration.service';
import { SubscriptionController } from './infra/subscription.controller';
import { SubscriptionTier } from './domain/subscription-tier.entity';
import { SubscriptionTierController } from './infra/subscription-tier.controller';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TransactionsModule } from '../transactions/transactions.module';
import { Transaction } from '../transactions/domain/transaction.entity';
import { AdminModule } from '../admin/admin.module';
import { AgentModule } from '../agent/agent.module';
import { EmailModule } from '../email/email.module';
import { User } from '../user/domain/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Subscription, SubscriptionTier, Transaction, User]),
    TransactionsModule,
    AdminModule,
    forwardRef(() => AgentModule),
    EmailModule,
  ],
  providers: [SubscriptionService, SubscriptionExpirationService, RolesGuard],
  controllers: [SubscriptionController, SubscriptionTierController],
  exports: [SubscriptionService],
})
export class SubscriptionModule {}
