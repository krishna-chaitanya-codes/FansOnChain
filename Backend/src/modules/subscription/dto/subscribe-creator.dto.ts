import {
  IsNumber,
  IsBoolean,
  IsOptional,
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class SubscribeCreatorDto {
  @IsNumber()
  @IsNotEmpty()
  creatorId: number;

  @IsNumber()
  @IsNotEmpty()
  tierId: number;

  @IsOptional()
  @IsBoolean()
  autoRenew?: boolean;

  // Optional blockchain/payment metadata for recording in transactions table
  @IsOptional()
  @IsString()
  txHash?: string;

  @IsOptional()
  @IsString()
  fromWallet?: string;

  @IsOptional()
  @IsString()
  toWallet?: string;

  @IsOptional()
  @IsNumber()
  gasFee?: number;

  @IsOptional()
  @IsNumber()
  platformFeeCrypto?: number;

  @IsOptional()
  @IsNumber()
  creatorEarningsCrypto?: number;
}
