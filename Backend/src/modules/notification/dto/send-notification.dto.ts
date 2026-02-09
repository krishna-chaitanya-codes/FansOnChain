import { IsNumber, IsString, IsOptional } from 'class-validator';

export class SendNotificationDto {
  @IsNumber()
  reciverdFrmUs: number;

  @IsOptional()
  @IsString()
  linkTo?: string;

  @IsString()
  notificationType: string;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsNumber()
  creatorUserId?: number;
}
