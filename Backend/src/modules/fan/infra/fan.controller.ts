import { Controller, UsePipes, ValidationPipe, BadRequestException, Body, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { TrendingContentService } from '../application/trending-content.service';
import { FeedService } from '../application/feed.service';
import { UserProfileService } from '../application/user-profile.service';
import { CreatorSearchService } from '../application/creator-search.service';
import { CreatorProfileService } from '../application/creator-profile.service';
import { ViewService } from '../application/view.service';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';


@Controller('fan')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class FanController {
  constructor(
    private readonly trendingContentService: TrendingContentService,
    private readonly feedService: FeedService,
    private readonly userProfileService: UserProfileService,
    private readonly creatorSearchService: CreatorSearchService,
    private readonly creatorProfileService: CreatorProfileService,
    private readonly viewService: ViewService,
  ) {}

  @Get('trending-content')
  @UseGuards(JwtAuthGuard)
  async getTrendingContent(
    @Req() req: Request,
    @Query('limit') limit?: string,
  ) {
    const jwt = req.user as JwtPayload;
    const userId = Number(jwt.sub);
    const limitNum = limit ? parseInt(limit, 10) : undefined;

    if (limitNum !== undefined && (isNaN(limitNum) || limitNum < 1)) {
      throw new BadRequestException('Limit must be a positive number');
    }

    return this.trendingContentService.getTrendingContent(userId, limitNum);
  }

  @Get('feed')
  @UseGuards(JwtAuthGuard)
  async getFeed(
    @Req() req: Request,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const jwt = req.user as JwtPayload;
    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 20;

    if (pageNum < 1) {
      throw new BadRequestException('Page must be a positive number');
    }
    if (pageSizeNum < 1 || pageSizeNum > 100) {
      throw new BadRequestException('Page size must be between 1 and 100');
    }

    return this.feedService.getFeed(Number(jwt.sub), pageNum, pageSizeNum);
  }

  @Get('feed/creator/:creatorId')
  @UseGuards(JwtAuthGuard)
  async getCreatorFeed(
    @Req() req: Request,
    @Param('creatorId') creatorId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const jwt = req.user as JwtPayload;
    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 20;

    if (pageNum < 1) {
      throw new BadRequestException('Page must be a positive number');
    }
    if (pageSizeNum < 1 || pageSizeNum > 100) {
      throw new BadRequestException('Page size must be between 1 and 100');
    }

    return this.feedService.getCreatorFeed(
      Number(jwt.sub),
      Number(creatorId),
      pageNum,
      pageSizeNum,
    );
  }

  @Get('search-creators')
  async searchCreators(@Query('query') query?: string, @Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit, 10) : 50;
    if (limitNum < 1 || limitNum > 100) {
      throw new BadRequestException('Limit must be between 1 and 100');
    }
    return this.creatorSearchService.searchCreators(query, limitNum);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  async getUserProfile(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.userProfileService.getUserProfile(Number(jwt.sub));
  }

  @Get('upcoming-renewals')
  @UseGuards(JwtAuthGuard)
  async getUpcomingRenewals(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.userProfileService.getUpcomingRenewals(Number(jwt.sub));
  }

  @Get('creator-profile/:creatorId')
  @UseGuards(JwtAuthGuard)
  async getCreatorProfile(
    @Req() req: Request,
    @Param('creatorId') creatorId: string,
  ) {
    const jwt = req.user as JwtPayload;
    return this.creatorProfileService.getCreatorProfile(
      Number(jwt.sub),
      Number(creatorId),
    );
  }

  @Post('posts/:postId/add-view')
  @UseGuards(JwtAuthGuard)
  async addView(
    @Req() req: Request,
    @Param('postId') postId: string,
  ) {
    const jwt = req.user as JwtPayload;
    const userId = Number(jwt.sub);

    if (!postId) {
      throw new BadRequestException('Post ID is required');
    }

    return this.viewService.addView(postId, userId);
  }
}
