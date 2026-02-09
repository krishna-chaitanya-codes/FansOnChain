import {
  Body,
  Controller,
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
import { AgentRelationshipService } from '../application/agent-relationship.service';
import { SetCreatorTermsDto } from '../dto/set-creator-terms.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { CreatorService } from 'src/modules/creator/application/creator.service';
import { EarningsService } from 'src/modules/creator/application/earnings.service';
import { SubscriberService } from 'src/modules/creator/application/subscriber.service';
import { ContentService } from 'src/modules/content/application/content.service';
import { ContentAnalyticsService } from 'src/modules/creator/application/content-analytics.service';
@Controller('agent')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.AGENT)
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class AgentController {
  constructor(
    private readonly agentRelationshipService: AgentRelationshipService,
    private readonly creatorService: CreatorService,
    private readonly earningsService: EarningsService,
    private readonly subscriberService: SubscriberService,
    private readonly contentService: ContentService,
    private readonly contentAnalyticsService: ContentAnalyticsService,
    ) {}
  @Get('my-referral-link')
  async getMyReferralLink(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    const agent = await this.agentRelationshipService['userRepo'].findOne({
      where: { id: jwt.sub },
      select: ['referralCode'],
    });
    return {
      referralCode: agent?.referralCode,
      referralLink: `https://fansonchain.live/sign-up?role=creator&ref=${agent?.referralCode}`,
    };
  }
  @Get('overview')
  async getAgentOverview(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.agentRelationshipService.getAgentOverview(jwt.sub);
  }

  @Get('dashboard')
  getDashboard(@Query('creatorId') creatorId: string) {
    return this.creatorService.getDashboardSummary(creatorId);
  }
  @Get('earnings/summary')
  getEarningsSummary(@Query('creatorId') creatorId: string) {
    return this.earningsService.getEarningsSummary(creatorId);
  }

  @Get('subscribers')
  getSubscribers(

    @Query('page') page: number = 1,@Query('creatorId') creatorId: string,
    @Query('pageSize') pageSize: number = 20,
  ) {
    return this.subscriberService.getSubscribers(creatorId, pageSize);
  }
  @Get('content')
  async getContent(@Query('creatorId') creatorId: string) {
    const contents = await this.contentService.findByCreator(creatorId);
    return this.contentService.toResponseList(contents, creatorId);
  }
  @Get('content/analytics/overview')
  getContentAnalyticsOverview(@Query('creatorId') creatorId: string) {
    return this.contentAnalyticsService.getAnalyticsOverview(creatorId);
  }

  @Get('content/top')
  getTopContent(@Query('creatorId') creatorId: string) {
    return this.contentAnalyticsService.getTopContent(creatorId);
  }
  @Get('pending-creators')
  async getPendingCreators(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.agentRelationshipService.getPendingCreators(jwt.sub);
  }
  @Get('my-creators')
  async getMyCreators(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.agentRelationshipService.getAgentCreators(jwt.sub);
  }
  @Post('set-creator-terms/:creatorId')
  async setCreatorTerms(
    @Req() req: Request,
    @Param('creatorId') creatorId: string,
    @Body() dto: SetCreatorTermsDto,
  ) {
    const jwt = req.user as JwtPayload;
    return this.agentRelationshipService.setCreatorTerms(jwt.sub, creatorId, dto);
  }
  @Patch('approve-creator-request/:relationshipId')
  async approveCreatorRequest(
    @Req() req: Request,
    @Param('relationshipId') relationshipId: string,
    @Body() body: { acceptProposal?: boolean; customTerms?: SetCreatorTermsDto },
  ) {
    const jwt = req.user as JwtPayload;
    return this.agentRelationshipService.approveCreatorRequest(
      jwt.sub,
      relationshipId,
      body.acceptProposal || false,
      body.customTerms,
    );
  }
  @Patch('reject-creator-request/:relationshipId')
  async rejectCreatorRequest(
    @Req() req: Request,
    @Param('relationshipId') relationshipId: string,
  ) {
    const jwt = req.user as JwtPayload;
    await this.agentRelationshipService.rejectCreatorRequest(
      jwt.sub,
      relationshipId,
    );
    return { message: 'Creator request rejected' };
  }
  
}

