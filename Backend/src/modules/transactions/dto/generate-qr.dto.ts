import { IsString, IsNotEmpty, IsOptional, IsEnum, ValidateIf } from 'class-validator';
// import { CoinType } from './payment-info.dto';

export class GenerateQrDto {
  @IsString()
  @IsNotEmpty()
  creatorId!: string;

  @IsString()
  @IsNotEmpty()
  @ValidateIf((o) => !o.contentId)
  subscriptionTierId?: string;

  @IsString()
  @IsNotEmpty()
  @ValidateIf((o) => !o.subscriptionTierId)
  contentId?: string;

  @IsNotEmpty()
  @IsString()
  @IsOptional()
  coin?: string;

  @IsOptional()
  @IsString()
  amount?: string; // Optional - will be calculated from payment-info if not provided
}

