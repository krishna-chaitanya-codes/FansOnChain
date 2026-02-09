import { Controller, UsePipes, ValidationPipe, Post, Req, Body, UseGuards, Get } from '@nestjs/common';
import { UserLikesService } from '../application/user-likes.service';
import { LikeContentDto } from '../dto/like-content.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import type { Request } from 'express';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@Controller('user-likes')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class UserLikesController {
  constructor(private readonly userLikesService: UserLikesService) {}

  @Post('like')
  @UseGuards(JwtAuthGuard)
  async likeContent(@Req() req: Request, @Body() dto: LikeContentDto) {
    const jwt = req.user as JwtPayload;
    return this.userLikesService.likeContent(Number(jwt.sub), dto);
  }
  @Get('liked-content-ids')
  @UseGuards(JwtAuthGuard)
  async getLikedContentIds(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.userLikesService.getLikedContentIds(Number(jwt.sub));
  }
}
