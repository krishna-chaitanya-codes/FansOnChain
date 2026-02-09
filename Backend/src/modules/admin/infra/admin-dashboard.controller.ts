import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminDashboardService } from '../application/admin-dashboard.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';

/**
 * Admin Dashboard Controller
 * Handles all dashboard and analytics endpoints
 * Accessible by: ADMIN, SUB_ADMIN
 */
@Controller('admin/dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
export class AdminDashboardController {
  constructor(
    private readonly adminDashboardService: AdminDashboardService,
  ) {}

  /**
   * Get complete dashboard summary with all analytics
   */
  @Get()
  async getDashboard() {
    return this.adminDashboardService.getDashboardSummary();
  }

  /**
   * Get user statistics only
   */
  @Get('users')
  async getUserStats() {
    return this.adminDashboardService.getUserStats();
  }

  /**
   * Get agent statistics only
   */
  @Get('agents')
  async getAgentStats() {
    return this.adminDashboardService.getAgentStats();
  }

  /**
   * Get financial statistics only
   */
  @Get('financial')
  async getFinancialStats() {
    return this.adminDashboardService.getFinancialStats();
  }

  /**
   * Get content statistics only
   */
  @Get('content')
  async getContentStats() {
    return this.adminDashboardService.getContentStats();
  }

  /**
   * Get subscription statistics only
   */
  @Get('subscriptions')
  async getSubscriptionStats() {
    return this.adminDashboardService.getSubscriptionStats();
  }

  /**
   * Get revenue trends for charts
   * @param period - 'daily' | 'weekly' | 'monthly'
   */
  @Get('revenue-trends')
  async getRevenueTrends(
    @Query('period') period: 'daily' | 'weekly' | 'monthly' = 'monthly',
  ) {
    return this.adminDashboardService.getRevenueTrends(period);
  }

  /**
   * Get top creators by earnings
   * @param limit - Number of top creators to return (default: 10)
   */
  @Get('top-creators')
  async getTopCreators(@Query('limit') limit: number = 10) {
    return this.adminDashboardService.getTopCreators(limit);
  }
}

