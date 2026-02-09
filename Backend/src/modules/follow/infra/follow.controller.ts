import {
  Controller,
  Post,
  Delete,
  Get,
  Param,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { FollowService } from '../application/follow.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@Controller('follow')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class FollowController {
  constructor(private readonly followService: FollowService) {}

  @Post(':creatorId')
  @UseGuards(JwtAuthGuard)
  async followCreator(@Req() req: Request, @Param('creatorId') creatorId: string) {
    const jwt = req.user as JwtPayload;
    return this.followService.followCreator(Number(jwt.sub), { creatorId: Number(creatorId) });
  }

  @Delete(':creatorId')
  @UseGuards(JwtAuthGuard)
  async unfollowCreator(@Req() req: Request, @Param('creatorId') creatorId: string) {
    const jwt = req.user as JwtPayload;
    return this.followService.unfollowCreator(Number(jwt.sub), { creatorId: Number(creatorId) });
  }

  @Get('following')
  @UseGuards(JwtAuthGuard)
  async getFollowing(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.followService.getFollowing(Number(jwt.sub));
  }
}

