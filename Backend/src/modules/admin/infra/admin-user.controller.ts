import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';
import { AdminUserService } from '../application/admin-user.service';
import { UserFilterDto } from '../dto/user-filter.dto';
import { UpdateUserStatusDto } from '../dto/update-user-status.dto';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
export class AdminUserController {
  constructor(private readonly adminUserService: AdminUserService) {}

  /**
   * GET /admin/users
   * 
   * List all users with filters
   * 
   * Query Parameters:
   * - role: 'all' | 'fan' | 'creator' | 'agent' (dropdown filter)
   * - status: 'all' | 'active' | 'inactive' | 'suspended' (dropdown filter)
   * - search: string (search by referral code, username, full name)
   * - page: number (pagination, default: 1)
   * - pageSize: number (items per page, default: 20, max: 100)
   * 
   * Response: { items: [...], total, page, pageSize, totalPages }
   * Each item: { userId, username, firstName, lastName, role, profileImage, status }
   */
  @Get()
  async getAllUsers(@Query() filters: UserFilterDto) {
    return this.adminUserService.getAllUsers(filters);
  }

  /**
   * GET /admin/users/:id
   * 
   * Get a single user's details
   */
  @Get(':id')
  async getUserById(@Param('id') userId: string) {
    return this.adminUserService.getUserById(userId);
  }

  /**
   * PATCH /admin/users/:id/status
   * 
   * Update user status (suspend/ban/activate)
   * 
   * Body: { status: 'active' | 'inactive' | 'suspended' }
   */
  @Patch(':id/status')
  async updateUserStatus(
    @Param('id') userId: string,
    @Body() dto: UpdateUserStatusDto,
  ) {
    return this.adminUserService.updateUserStatus(userId, dto);
  }
}

