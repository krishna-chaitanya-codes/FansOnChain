import { IsEmail, IsEnum, IsOptional } from 'class-validator';
import { UserRole } from '../../user/domain/user.entity';

export class SendForgotPasswordOtpDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  email!: string;

  @IsOptional()
  @IsEnum(UserRole, { message: 'Type must be either creator, fan, or agent' })
  type?: UserRole;
}

