import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RealtimeGateway } from './infra/realtime.gateway';
import { WsJwtAuthGuard } from '../../common/guards/ws-jwt-auth.guard';
import { CommentModule } from '../comment/comment.module';
import { UserLikesModule } from '../user-likes/user-likes.module';
import { NotificationModule } from '../notification/notification.module';

@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET', 'change-me'),
      }),
    }),
    forwardRef(() => CommentModule),
    forwardRef(() => UserLikesModule),
    forwardRef(() => NotificationModule),
  ],
  providers: [RealtimeGateway, WsJwtAuthGuard],
  exports: [RealtimeGateway],
})
export class RealtimeModule {}

