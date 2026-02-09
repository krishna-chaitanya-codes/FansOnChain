import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
  IsNotEmpty,
  Matches,
  IsBoolean,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { UserRole } from '../../user/domain/user.entity';

export class RegisterDto {
  @IsEnum(UserRole, { message: 'Role must be one of: fan, creator, agent' })
  role!: UserRole;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(50)
  password!: string;

  // Unified name fields - required for all roles (KYC mandatory for all)
  @IsOptional()
  @ValidateIf((o) => o.role === UserRole.CREATOR || o.role === UserRole.FAN || o.role === UserRole.AGENT)
  @IsNotEmpty({ message: 'First name is required' })
  @IsString()
  @MaxLength(100)
  firstName?: string;

  @IsOptional()
  @ValidateIf((o) => o.role === UserRole.CREATOR || o.role === UserRole.FAN || o.role === UserRole.AGENT)
  @IsNotEmpty({ message: 'Last name is required' })
  @IsString()
  @MaxLength(100)
  lastName?: string;

  // Creator-specific fields (required only for creator)
  @ValidateIf((o) => o.role === UserRole.CREATOR)
  @IsNotEmpty({ message: 'Username is required for creators' })
  @IsString()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9_.-]+$/, {
    message:
      'username can only include letters, numbers, underscores, dots, or hyphens',
  })
  username?: string;

  @ValidateIf((o) => o.role === UserRole.CREATOR)
  @IsNotEmpty({ message: 'Wallet address is required for creators' })
  @IsString()
  @MaxLength(100)
  walletAddress?: string;

  @ValidateIf((o) => o.role === UserRole.CREATOR)
  @IsNotEmpty({ message: 'Network type is required for creators' })
  @IsString()
  @MaxLength(50)
  networkType?: string;

  // Country is required for Creators and Agents (KYC mandatory), optional for Fans
  @ValidateIf((o) => o.role === UserRole.CREATOR || o.role === UserRole.AGENT)
  @IsNotEmpty({ message: 'Country is required for KYC verification' })
  @IsOptional()
  @IsString()
  @MaxLength(2)
  @Matches(/^[A-Z]{2}$/, {
    message: 'Country must be a valid ISO 3166-1 alpha-2 code (e.g., IN, US, GB)',
  })
  country?: string;

  @ValidateIf((o) => o.role === UserRole.CREATOR)
  @IsBoolean({ message: 'Terms acceptance must be a boolean' })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value === 'true' || value === '1';
    }
    return Boolean(value);
  })
  termsAccepted?: boolean;

  // Common optional fields
  @IsOptional()
  @IsString()
  @MaxLength(50)
  referredBy?: string;
}
