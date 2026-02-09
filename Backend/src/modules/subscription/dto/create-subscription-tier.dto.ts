import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  IsIn
} from 'class-validator';

export class CreateSubscriptionTierDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @IsIn(['basic', 'premium', 'vip'], { message: 'Tier name must be one of: basic, premium, vip' })
  name!: string;

  @Type(() => Number)
  @IsNumber()
  @IsNotEmpty()
  priceUsd!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  creatorUserId?: number; // Optional: Only for admins to create tiers for specific creators
}

