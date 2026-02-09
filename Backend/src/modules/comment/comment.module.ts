import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Comment } from './domain/comment.entity';
import { Content } from '../content/domain/content.entity';
import { User } from '../user/domain/user.entity';
import { CommentService } from './application/comment.service';
import { CommentController } from './infra/comment.controller';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Comment, Content, User]),
    forwardRef(() => RealtimeModule),
  ],
  providers: [CommentService],
  controllers: [CommentController],
  exports: [CommentService],
})
export class CommentModule {}
