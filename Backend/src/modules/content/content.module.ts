import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Content } from './domain/content.entity';
import { Transaction } from '../transactions/domain/transaction.entity';
import { ContentService } from './application/content.service';
import { NotificationModule } from '../notification/notification.module';
import { ContentController } from './infra/content.controller';
import { UserModule } from '../user/user.module';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminModule } from '../admin/admin.module';
import { AgentModule } from '../agent/agent.module';
import { StorageModule } from '../../storage/storage.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Content, Transaction]),
    UserModule,
    NotificationModule,
    AdminModule,
    forwardRef(() => AgentModule),
    StorageModule,
  ],
  controllers: [ContentController],
  providers: [ContentService, RolesGuard],
  exports: [ContentService],
})
export class ContentModule {}
