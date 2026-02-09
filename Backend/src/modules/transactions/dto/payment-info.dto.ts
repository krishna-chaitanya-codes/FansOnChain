import { IsString, IsNotEmpty, ValidateIf, IsOptional, IsEnum } from 'class-validator';


export class GetPaymentInfoDto {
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

  @IsString()
  @IsOptional()
  // @IsEnum(CoinType)
  coin?: string;
}

