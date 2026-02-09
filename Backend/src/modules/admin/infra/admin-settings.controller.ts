import {
  Body,
  Controller,
  Get,
  Patch,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AdminSettingsService } from '../application/admin-settings.service';
import { UpdatePlatformFeeDto } from '../dto/update-settings.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';

/**
 * Admin Settings Controller
 * Handles platform settings management
 * Most endpoints are ADMIN only
 */
@Controller('admin/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminSettingsController {
  constructor(
    private readonly adminSettingsService: AdminSettingsService,
  ) {}

  /**
   * Get current admin settings
   * Accessible by: ADMIN only
   */
  @Get()
  @Roles(UserRole.ADMIN)
  async getSettings() {
    return this.adminSettingsService.getSettingsSummary();
  }

  /**
   * Get all settings (detailed view)
   * Accessible by: ADMIN only
   */
  @Get('all')
  @Roles(UserRole.ADMIN)
  async getAllSettings() {
    return this.adminSettingsService.getAllSettings();
  }

  /**
   * Update platform fee percentage
   * Accessible by: ADMIN only
   */
  @Patch('platform-fee')
  @Roles(UserRole.ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async updatePlatformFee(@Body() dto: UpdatePlatformFeeDto) {
    const setting = await this.adminSettingsService.updatePlatformFeePercent(dto);
    return {
      message: 'Platform fee updated successfully',
      platformFeePercent: Number(setting.value),
    };
  }

  /**
   * Get current platform fee percentage
   * Accessible by: ADMIN, SUB_ADMIN (read-only for sub-admin)
   */
  @Get('platform-fee')
  @Roles(UserRole.ADMIN, UserRole.SUB_ADMIN)
  async getPlatformFee() {
    const platformFeePercent = await this.adminSettingsService.getPlatformFeePercent();
    return { platformFeePercent };
  }
}

