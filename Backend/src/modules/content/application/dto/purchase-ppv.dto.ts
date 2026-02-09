import {
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class PurchasePpvDto {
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

