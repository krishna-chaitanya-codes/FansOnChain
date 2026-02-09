import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Transaction } from './domain/transaction.entity';
import { TransactionsService } from './application/transactions.service';
import { TransactionsPaymentInfoService } from './application/transactions-paymentInfo.service';
import { TokenPriceService } from './application/token-price.service';
import { SolanaTransactionService } from './application/solana-transaction.service';
import { FanTransactionHistoryService } from './application/fan-transaction-history.service';
import { TransactionsController } from './infra/transactions.controller';
import { FanTransactionHistoryController } from './infra/fan-transaction-history.controller';
import { User } from '../user/domain/user.entity';
import { Subscription } from '../subscription/domain/subscription.entity';
import { SubscriptionTier } from '../subscription/domain/subscription-tier.entity';
import { Content } from '../content/domain/content.entity';
import { AdminModule } from '../admin/admin.module';
import { AgentModule } from '../agent/agent.module';
import { EmailModule } from '../email/email.module';
import { FollowModule } from '../follow/follow.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Transaction, User, Subscription, SubscriptionTier, Content]),
    forwardRef(() => AdminModule),
    forwardRef(() => AgentModule),
    EmailModule,
    FollowModule,
  ],
  providers: [
    TransactionsService,
    TransactionsPaymentInfoService,
    TokenPriceService,
    SolanaTransactionService,
    FanTransactionHistoryService,
  ],
  controllers: [TransactionsController, FanTransactionHistoryController],
  exports: [TransactionsService, TokenPriceService, FanTransactionHistoryService],
})
export class TransactionsModule {}


