import { IsEmail, IsEnum } from 'class-validator';
import { OtpType } from '../domain/otp.entity';

export class SendOtpDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email!: string;

  @IsEnum(OtpType, { message: 'OTP type must be either signup or forgot_password' })
  otpType!: OtpType;
}

