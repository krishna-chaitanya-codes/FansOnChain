import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserLike } from './domain/user-like.entity';
import { UserLikesService } from './application/user-likes.service';
import { UserLikesController } from './infra/user-likes.controller';
import { Content } from '../content/domain/content.entity';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserLike, Content]),
    forwardRef(() => RealtimeModule),
  ],
  providers: [UserLikesService],
  controllers: [UserLikesController],
  exports: [UserLikesService],
})
export class UserLikesModule {}
