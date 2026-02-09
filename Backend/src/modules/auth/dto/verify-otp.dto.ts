import { IsEmail, IsString, Length, IsEnum, IsOptional } from 'class-validator';
import { OtpType } from '../domain/otp.entity';
import { UserRole } from '../../user/domain/user.entity';

export class VerifyOtpDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email!: string;

  @IsString()
  @Length(6, 6, { message: 'OTP code must be exactly 6 digits' })
  code!: string;

  @IsEnum(OtpType, { message: 'OTP type must be either signup or forgot_password' })
  otpType!: OtpType;

  @IsOptional()
  @IsEnum(UserRole, { message: 'Type must be either creator, fan, or agent' })
  type?: UserRole;
}

