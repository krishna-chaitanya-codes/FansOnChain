import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './domain/notification.entity';
import { NotificationService } from './application/notification.service';
import { NotificationAgentService } from './application/notification-agent.service';
import { NotificationController } from './infra/notification.controller';
import { NotificationAgentController } from './infra/notification-agent.controller';
import { User } from '../user/domain/user.entity';
import { Content } from '../content/domain/content.entity';
import { Subscription } from '../subscription/domain/subscription.entity';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification, User, Content, Subscription]),
    forwardRef(() => RealtimeModule),
  ],
  providers: [NotificationService, NotificationAgentService],
  controllers: [NotificationController, NotificationAgentController],
  exports: [NotificationService, NotificationAgentService],
})
export class NotificationModule {}
