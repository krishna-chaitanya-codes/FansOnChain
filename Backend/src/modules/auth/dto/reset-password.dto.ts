import { IsEmail, IsString, MinLength, MaxLength, Matches, Length, IsOptional, IsEnum } from 'class-validator';
import { UserRole } from '../../user/domain/user.entity';

export class ResetPasswordDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email!: string;

  @IsString()
  @Length(6, 6, { message: 'OTP code must be exactly 6 digits' })
  otpCode!: string;

  @IsString()
  @MinLength(8, { message: 'New password must be at least 8 characters' })
  @MaxLength(128, { message: 'New password must not exceed 128 characters' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message:
      'New password must contain at least one lowercase letter, one uppercase letter, and one number',
  })
  newPassword!: string;

  @IsString()
  @MinLength(8, { message: 'Confirm password must be at least 8 characters' })
  confirmPassword!: string;

  @IsOptional()
  @IsEnum(UserRole, { message: 'Type must be either creator, fan, or agent' })
  type?: UserRole;
}

