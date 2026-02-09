import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AdminTokenService } from '../application/admin-token.service';
import { CreateTokenDto } from '../dto/create-token.dto';
import { UpdateTokenDto } from '../dto/update-token.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../user/domain/user.entity';

/**
 * Admin Token Management Controller
 * Handles CRUD operations for payment tokens
 * Accessible by: ADMIN only (except /active endpoint which is public)
 */
@Controller('admin/tokens')
export class AdminTokenController {
  constructor(private readonly adminTokenService: AdminTokenService) {}

  /**
   * Get active tokens only (for public use - no authentication required)
   * This endpoint can be used by frontend to display available payment tokens
   */
  @Get('active')
  async getActiveTokens() {
    const tokens = await this.adminTokenService.getActiveTokens();
    return {
      tokens,
      count: tokens.length,
    };
  }

  /**
   * Create a new token
   * Accessible by: ADMIN only
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async createToken(@Body() dto: CreateTokenDto) {
    const token = await this.adminTokenService.createToken(dto);
    return {
      message: 'Token created successfully',
      token,
    };
  }

  /**
   * Get all tokens
   * Accessible by: ADMIN only
   * Query param: includeInactive - include inactive tokens (default: false)
   */
  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getAllTokens(@Query('includeInactive') includeInactive?: string) {
    const include = includeInactive === 'true';
    const tokens = await this.adminTokenService.getAllTokens(include);
    return {
      tokens,
      count: tokens.length,
    };
  }

  /**
   * Get token by ID
   * Accessible by: ADMIN only
   */
  @Get(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getTokenById(@Param('id') id: string) {
    const token = await this.adminTokenService.getTokenById(id);
    return { token };
  }

  /**
   * Update token
   * Accessible by: ADMIN only
   */
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async updateToken(@Param('id') id: string, @Body() dto: UpdateTokenDto) {
    const token = await this.adminTokenService.updateToken(id, dto);
    return {
      message: 'Token updated successfully',
      token,
    };
  }

  /**
   * Delete token
   * Accessible by: ADMIN only
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async deleteToken(@Param('id') id: string) {
    return this.adminTokenService.deleteToken(id);
  }

  /**
   * Toggle token active status
   * Accessible by: ADMIN only
   */
  @Patch(':id/toggle-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async toggleTokenStatus(@Param('id') id: string) {
    const token = await this.adminTokenService.toggleTokenStatus(id);
    return {
      message: `Token ${token.isActive ? 'activated' : 'deactivated'} successfully`,
      token,
    };
  }
}

