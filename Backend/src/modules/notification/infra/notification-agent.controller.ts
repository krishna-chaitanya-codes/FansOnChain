import {
  Controller,
  Get,
  UseGuards,
  Req,
} from '@nestjs/common';
import { NotificationAgentService } from '../application/notification-agent.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import type { Request } from 'express';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@Controller('notification/agent')
@UseGuards(JwtAuthGuard)
export class NotificationAgentController {
  constructor(
    private readonly notificationAgentService: NotificationAgentService,
  ) {}

  /**
   * Get agent-related notifications for AGENT users
   * - Creator signup via referral
   * - Creator request to join
   * - Creator left network
   */
  @Get('for-agent')
  @UseGuards(RolesGuard)
  @Roles(UserRole.AGENT)
  async getNotificationsForAgent(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.notificationAgentService.getNotificationsForAgent(Number(jwt.sub));
  }

  /**
   * Get agent-related notifications for CREATOR users
   * - Agent set terms
   * - Agent approved request
   * - Agent rejected request
   * - Lock period expired
   * - Left agent confirmation
   */
  @Get('for-creator')
  @UseGuards(RolesGuard)
  @Roles(UserRole.CREATOR)
  async getNotificationsForCreator(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.notificationAgentService.getNotificationsForCreator(Number(jwt.sub));
  }
}

