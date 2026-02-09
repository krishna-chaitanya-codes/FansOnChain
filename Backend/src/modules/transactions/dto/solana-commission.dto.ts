import { IsString, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';

export class SolanaCommissionTxDto {
  @IsString()
  @IsNotEmpty()
  reference!: string;

  @IsString()
  @IsNotEmpty()
  creatorId!: string;

  @IsString()
  @IsOptional()
  subscriptionTierId?: string;

  @IsString()
  @IsOptional()
  contentId?: string;

  @IsString()
  @IsOptional()
  amount?: string;

  @IsString()
  @IsNotEmpty()
  account!: string;

  @IsOptional()
  coin?: string;
}

