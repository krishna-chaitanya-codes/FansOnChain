import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsInt,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTokenDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  symbol!: string; // SOL, USDT, USDC, etc.

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string; // "SOL Native", "USDT SPL Token", "USDC SPL Token"

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  address!: string; // Token contract address

  @IsString()
  @IsOptional()
  @MaxLength(20)
  chain?: string; // Defaults to 'solana'

  @IsBoolean()
  @IsOptional()
  isActive?: boolean; // Defaults to true

  @IsInt()
  @Type(()=> Number)
  @Min(0)
  @Max(18)
  @IsOptional()
  decimals?: number; // Defaults to 8

  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string | null;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  iconUrl?: string | null;
}




