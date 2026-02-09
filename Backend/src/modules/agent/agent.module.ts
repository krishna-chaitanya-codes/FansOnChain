import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentCreatorRelationship } from './domain/agent-creator-relationship.entity';
import { AgentRelationshipService } from './application/agent-relationship.service';
import { AgentController } from './infra/agent.controller';
import { CreatorAgentController } from './infra/creator-agent.controller';
import { RolesGuard } from '../../common/guards/roles.guard';
import { User } from '../user/domain/user.entity';
import { Subscription } from '../subscription/domain/subscription.entity';
import { Transaction } from '../transactions/domain/transaction.entity';
import { AuthModule } from '../auth/auth.module';
import { NotificationModule } from '../notification/notification.module';
import { UserModule } from '../user/user.module';
import { ContentModule } from '../content/content.module';
import { CreatorModule } from '../creator/creator.module';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([AgentCreatorRelationship, User, Subscription, Transaction]),
    forwardRef(() => AuthModule),
    forwardRef(() => NotificationModule),
    UserModule,
    EmailModule,
    forwardRef(() => ContentModule),
    CreatorModule,
  ],
  controllers: [AgentController, CreatorAgentController],
  providers: [AgentRelationshipService, RolesGuard],
  exports: [AgentRelationshipService],
})
export class AgentModule {}
