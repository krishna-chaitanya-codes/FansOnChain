import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { SubscriptionService } from '../application/subscription.service';
import { SubscribeCreatorDto } from '../dto/subscribe-creator.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@Controller('subscription')
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class SubscriptionController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Post('subscribe')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN)
  async subscribe(@Req() req: Request, @Body() dto: SubscribeCreatorDto) {
    const jwt = req.user as JwtPayload;
    return this.subscriptionService.subscribeToCreator(Number(jwt.sub), dto);
  }

  @Post('unsubscribe')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN)
  async unsubscribe(@Req() req: Request, @Body() dto: SubscribeCreatorDto) {
    const jwt = req.user as JwtPayload;
    return this.subscriptionService.unsubscribeFromCreator(Number(jwt.sub), dto);
  }

  @Delete('subscription/:creatorId/:tierId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN)
  async deleteSubscription(
    @Req() req: Request, 
    @Param('creatorId') creatorId: string,
    @Param('tierId') tierId: string
  ) {
    const jwt = req.user as JwtPayload;
    return this.subscriptionService.deleteSubscription(
      Number(jwt.sub), 
      Number(creatorId),
      Number(tierId)
    );
  }

  @Get('subscribed-creators')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN)
  async getSubscribedCreators(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.subscriptionService.getSubscribedCreators(Number(jwt.sub));
  }

  // Public endpoint for fans to get tiers by creator ID
  @Get('tiers/creator/:creatorId')
  async getTiersByCreatorId(@Param('creatorId') creatorId: string) {
    return this.subscriptionService.getTiersByCreatorId(Number(creatorId));
  }

  @Get('check/:creatorId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.FAN)
  async checkSubscriptionStatus(
    @Req() req: Request,
    @Param('creatorId') creatorId: string,
    @Query('tierId') tierId?: string,
  ) {
    const jwt = req.user as JwtPayload;
    return this.subscriptionService.checkSubscriptionStatus(
      Number(jwt.sub),
      Number(creatorId),
      tierId ? Number(tierId) : undefined,
    );
  }
}
