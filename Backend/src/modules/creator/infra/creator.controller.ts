import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { CreatorService } from '../application/creator.service';
import { EarningsService } from '../application/earnings.service';
import { SubscriberService } from '../application/subscriber.service';
import { ContentAnalyticsService } from '../application/content-analytics.service';
import { LiveService } from '../application/live.service';
import { MessagingService } from '../application/messaging.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { ContentService } from '../../content/application/content.service';
import { LiveSessionStartRequest } from '../dto/live-session.dto';
import { SendMessageRequest } from '../dto/message.dto';
import { UserService } from '../../user/application/user.service';

@Controller('creator')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CREATOR, UserRole.AGENT)
export class CreatorController {
  constructor(
    private readonly creatorService: CreatorService,
    private readonly contentService: ContentService,
    private readonly earningsService: EarningsService,
    private readonly subscriberService: SubscriberService,
    private readonly contentAnalyticsService: ContentAnalyticsService,
    private readonly liveService: LiveService,
    private readonly messagingService: MessagingService,
    private readonly userService: UserService,
  ) {}

  // ===== DASHBOARD =====
  @Get('dashboard')
  getDashboard(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.creatorService.getDashboardSummary(jwt.sub);
  }

  // ===== EARNINGS =====
  @Get('earnings/summary')
  getEarningsSummary(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.earningsService.getEarningsSummary(jwt.sub);
  }

  @Get('earnings/trend')
  getEarningsTrend(
    @Req() req: Request,
    @Query('period') period: 'weekly' | 'monthly' | 'yearly' = 'monthly',
  ) {
    const jwt = req.user as JwtPayload;
    return this.earningsService.getEarningsTrend(jwt.sub, period);
  }

  @Get('earnings/history')
  getEarningsHistory(
    @Req() req: Request,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    const jwt = req.user as JwtPayload;
    return this.earningsService.getEarningsHistory(jwt.sub, page, pageSize);
  }

  // ===== SUBSCRIBERS =====
  @Get('subscribers')
  getSubscribers(
    @Req() req: Request,
    @Query('page') page: number = 1,
    @Query('pageSize') pageSize: number = 20,
  ) {
    const jwt = req.user as JwtPayload;
    return this.subscriberService.getSubscribers(jwt.sub, page, pageSize);
  }

  @Get('subscribers/trend')
  getSubscriberTrend(
    @Req() req: Request,
    @Query('period') period: 'weekly' | 'monthly' | 'yearly' = 'monthly',
  ) {
    const jwt = req.user as JwtPayload;
    return this.subscriberService.getSubscriberTrend(jwt.sub, period);
  }

  // ===== CONTENT =====
  // Note: Content CRUD operations are handled in /content routes
  // This endpoint is kept for backward compatibility but redirects to /content/mine
  @Get('content')
  async getContent(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    const contents = await this.contentService.findByCreator(jwt.sub);
    return this.contentService.toResponseList(contents, jwt.sub);
  }

  @Get('content/analytics/overview')
  getContentAnalyticsOverview(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.contentAnalyticsService.getAnalyticsOverview(jwt.sub);
  }

  @Get('content/top')
  getTopContent(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.contentAnalyticsService.getTopContent(jwt.sub);
  }

  @Get('fans')
  async getFans(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.creatorService.getSubscribedFans(jwt.sub);
  }

  // ===== LIVE & MESSAGING =====
  // @Post('live/start')
  // @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  // startLiveSession(
  //   @Req() req: Request,
  //   @Body() payload: LiveSessionStartRequest,
  // ) {
  //   const jwt = req.user as JwtPayload;
  //   return this.liveService.startLiveSession(
  //     jwt.sub,
  //     payload.title,
  //     payload.description,
  //     payload.category,
  //     payload.isPublic,
  //   );
  // }

  // @Post('live/stop')
  // @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  // stopLiveSession(
  //   @Req() req: Request,
  //   @Body() payload: { sessionId: string },
  // ) {
  //   return this.liveService.stopLiveSession(payload.sessionId);
  // }

  // @Post('message')
  // @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  // sendMessage(@Req() req: Request, @Body() payload: SendMessageRequest) {
  //   const jwt = req.user as JwtPayload;
  //   return this.messagingService.sendMessage(
  //     jwt.sub,
  //     payload.recipientId,
  //     payload.content,
  //     payload.type,
  //     payload.attachmentUrl,
  //   );
  // }

}
