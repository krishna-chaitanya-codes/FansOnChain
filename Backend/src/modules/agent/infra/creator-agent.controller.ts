import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { AgentRelationshipService } from '../application/agent-relationship.service';
import { RequestAgentDto } from '../dto/request-agent.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import { JwtPayload } from '../../auth/interfaces/jwt-payload.interface';

@Controller('creator')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CREATOR)
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class CreatorAgentController {
  constructor(
    private readonly agentRelationshipService: AgentRelationshipService,
  ) {}

  /**
   * Get all agents
   */
  @Get('agents')
  async getAllAgents() {
    return this.agentRelationshipService.getAllAgents();
  }

  /**
   * Search for agents by name, username, or referral code
   */
  @Get('search-agents')
  async searchAgents(@Query('search') search: string) {
    if (!search) {
      return [];
    }
    return this.agentRelationshipService.searchAgents(search);
  }

  /**
   * Request to join an agent with proposed terms
   */
  @Post('request-agent')
  async requestAgent(@Req() req: Request, @Body() dto: RequestAgentDto) {
    const jwt = req.user as JwtPayload;
    return this.agentRelationshipService.creatorRequestAgent(jwt.sub, dto);
  }

  /**
   * Get creator's current agent
   */
  @Get('my-agent')
  async getMyAgent(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.agentRelationshipService.getCreatorAgent(jwt.sub);
  }

  /**
   * Leave current agent (only after lock period)
   */
  @Post('leave-agent')
  async leaveAgent(@Req() req: Request) {
    const jwt = req.user as JwtPayload;
    return this.agentRelationshipService.creatorLeaveAgent(jwt.sub);
  }

}


