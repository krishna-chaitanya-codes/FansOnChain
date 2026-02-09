import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { DatabaseModule } from './infra/database/database.module';
import { ContentModule } from './modules/content/content.module';
import { CreatorModule } from './modules/creator/creator.module';
import { NotificationModule } from './modules/notification/notification.module';
import { SubscriptionModule } from './modules/subscription/subscription.module';
import { TransactionsModule } from './modules/transactions/transactions.module';
import { FanModule } from './modules/fan/fan.module';
import { FollowModule } from './modules/follow/follow.module';
import { CommentModule } from './modules/comment/comment.module';
import { UserLikesModule } from './modules/user-likes/user-likes.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { AgentModule } from './modules/agent/agent.module';
import { AdminModule } from './modules/admin/admin.module';
import { EmailModule } from './modules/email/email.module';
import { ShuftiModule } from './infra/shufti/shufti.module';
import { OriginGuard } from './common/guards/origin-guard';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', 'database.env'],
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    UserModule,
    AuthModule,
    AdminModule,
    ContentModule,
    CreatorModule,
    NotificationModule,
    SubscriptionModule,
    FanModule,
    FollowModule,
    CommentModule,
    UserLikesModule,
    RealtimeModule,
    TransactionsModule,
    AgentModule,
    EmailModule,
     ShuftiModule,

  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: OriginGuard,
    },
  ],
})
export class AppModule {}
