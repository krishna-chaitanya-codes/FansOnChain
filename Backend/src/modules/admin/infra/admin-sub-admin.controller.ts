import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AdminUserService } from '../application/admin-user.service';
import { CreateSubAdminDto } from '../dto/create-sub-admin.dto';
import { UpdateSubAdminStatusDto } from '../dto/update-sub-admin-status.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';

/**
 * Admin Sub-Admin Management Controller
 * Handles sub-admin CRUD operations
 * Accessible by: ADMIN only
 */
@Controller('admin/sub-admins')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminSubAdminController {
  constructor(
    private readonly adminUserService: AdminUserService,
  ) {}

  /**
   * Create a new sub-admin
   */
  @Post()
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async createSubAdmin(@Body() dto: CreateSubAdminDto) {
    return this.adminUserService.createSubAdmin(dto);
  }

  /**
   * Get all sub-admins
   */
  @Get()
  async getAllSubAdmins() {
    return this.adminUserService.getAllSubAdmins();
  }

  /**
   * Get sub-admin by ID
   */
  @Get(':id')
  async getSubAdminById(@Param('id') id: string) {
    return this.adminUserService.getSubAdminById(id);
  }

  /**
   * Update sub-admin status (activate/suspend)
   */
  @Patch(':id/status')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async updateSubAdminStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSubAdminStatusDto,
  ) {
    return this.adminUserService.updateSubAdminStatus(id, dto);
  }

  /**
   * Delete sub-admin (soft delete)
   */
  @Delete(':id')
  async deleteSubAdmin(@Param('id') id: string) {
    return this.adminUserService.deleteSubAdmin(id);
  }
}

