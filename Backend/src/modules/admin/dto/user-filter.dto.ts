import { IsOptional, IsEnum, IsString, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { UserRole, UserStatus } from '../../user/domain/user.entity';

/**
 * Filter roles available in the dropdown
 * Maps: all, fans, creators, agents
 */
export enum UserFilterRole {
  ALL = 'all',
  FAN = 'fan',
  CREATOR = 'creator',
  AGENT = 'agent',
}

/**
 * Filter status available in the dropdown
 * Maps: all, active, inactive, suspended
 */
export enum UserFilterStatus {
  ALL = 'all',
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
}

export class UserFilterDto {
  /**
   * Filter by role: all, fan, creator, agent
   */
  @IsOptional()
  @IsEnum(UserFilterRole)
  role?: UserFilterRole;

  /**
   * Filter by status: all, active, inactive, suspended
   */
  @IsOptional()
  @IsEnum(UserFilterStatus)
  status?: UserFilterStatus;

  /**
   * Search by referral code, username, or full name
   */
  @IsOptional()
  @IsString()
  search?: string;

  /**
   * Page number (default: 1)
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  /**
   * Items per page (default: 20, max: 100)
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;
}

