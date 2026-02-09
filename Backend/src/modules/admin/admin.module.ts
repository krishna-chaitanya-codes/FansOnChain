import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// Entities
import { AdminSettings } from './domain/admin-settings.entity';
import { Token } from './domain/token.entity';
import { User } from '../user/domain/user.entity';
import { Transaction } from '../transactions/domain/transaction.entity';
import { Subscription } from '../subscription/domain/subscription.entity';
import { Content } from '../content/domain/content.entity';
import { AgentCreatorRelationship } from '../agent/domain/agent-creator-relationship.entity';

// Services
import { AdminSettingsService } from './application/admin-settings.service';
import { AdminDashboardService } from './application/admin-dashboard.service';
import { AdminUserService } from './application/admin-user.service';
import { AdminTransactionService } from './application/admin-transaction.service';
import { AdminTokenService } from './application/admin-token.service';
import { AdminTransactionLedgerService } from './application/admin-transaction-ledger.service';
// Controllers (separated by concern)
import { AdminDashboardController } from './infra/admin-dashboard.controller';
import { AdminSettingsController } from './infra/admin-settings.controller';
import { AdminSubAdminController } from './infra/admin-sub-admin.controller';
import { AdminTransactionController } from './infra/admin-transaction.controller';
import { AdminTransactionLedgerController } from './infra/admin-transaction-ledger.controller';
import { AdminUserController } from './infra/admin-user.controller';
import { AdminTokenController } from './infra/admin-token.controller';

// Guards
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AdminSettings,
      Token,
      User,
      Transaction,
      Subscription,
      Content,
      AgentCreatorRelationship,
    ]),
  ],
  controllers: [
    AdminDashboardController,
    AdminSettingsController,
    AdminSubAdminController,
    AdminTransactionLedgerController, // Register BEFORE AdminTransactionController to avoid route conflicts
    AdminTransactionController,
    AdminUserController,
    AdminTokenController,
  ],
  providers: [
    AdminSettingsService,
    AdminDashboardService,
    AdminUserService,
    AdminTransactionService,
    AdminTransactionLedgerService,
    AdminTokenService,
    RolesGuard,
  ],
  exports: [
    AdminSettingsService,
    AdminDashboardService,
    AdminUserService,
    AdminTransactionService,
    AdminTransactionLedgerService,
    AdminTokenService,
  ],
})
export class AdminModule {}
