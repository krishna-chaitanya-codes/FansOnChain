import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { SubscriptionService } from '../application/subscription.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';
import { CreateSubscriptionTierDto } from '../dto/create-subscription-tier.dto';
import { UpdateSubscriptionTierDto } from '../dto/update-subscription-tier.dto';

@Controller('subscription/tiers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CREATOR)
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class SubscriptionTierController {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  @Get()
  async getTiers(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.subscriptionService.getTiers(Number(jwt.sub), jwt.role);
  }

  @Post()
  async createTier(
    @Req() req: Request,
    @Body() dto: CreateSubscriptionTierDto,
  ) {
    const jwt = req.user as JwtPayload;
    // For admins, if userId is provided in DTO, use it; otherwise use their own ID
    // For creators, always use their own ID
    const targetUserId =
      jwt.role === UserRole.ADMIN && dto.creatorUserId
        ? dto.creatorUserId
        : Number(jwt.sub);
    return this.subscriptionService.createTier(
      targetUserId,
      dto,
      jwt.role,
      Number(jwt.sub),
    );
  }

  @Patch(':id')
  async updateTier(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() dto: UpdateSubscriptionTierDto,
  ) {
    const jwt = req.user as JwtPayload;
    return this.subscriptionService.updateTier(
      Number(jwt.sub),
      id,
      dto,
      jwt.role,
    );
  }

  @Delete(':id')
  async deleteTier(@Req() req: Request, @Param('id') id: string) {
    const jwt = req.user as JwtPayload;
    return this.subscriptionService.deleteTier(Number(jwt.sub), id, jwt.role);
  }
}
