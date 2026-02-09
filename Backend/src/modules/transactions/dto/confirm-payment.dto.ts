import {
  IsNumber,
  IsBoolean,
  IsOptional,
  IsNotEmpty,
  IsString,
  IsEnum,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum PaymentMethod {
  EVM = 'evm',
  SOLANA = 'solana',
}

export enum CoinType {
  SOL = 'SOL',
  USDT = 'USDT',
  USDC = 'USDC',
}

export class PaymentRecipientDto {
  @IsNumber()
  @IsOptional()
  id?: number | null;

  @IsString()
  @IsNotEmpty()
  walletAddress!: string;

  @IsNumber()
  @IsNotEmpty()
  amount!: number;

  @IsString()
  @IsNotEmpty()
  @IsEnum(CoinType)
  coin!: CoinType;
}

export class PaymentsDto {
  @ValidateNested()
  @Type(() => PaymentRecipientDto)
  @IsObject()
  @IsNotEmpty()
  creator!: PaymentRecipientDto;

  @ValidateNested()
  @Type(() => PaymentRecipientDto)
  @IsObject()
  @IsNotEmpty()
  admin!: PaymentRecipientDto;

  @ValidateNested()
  @Type(() => PaymentRecipientDto)
  @IsObject()
  @IsOptional()
  agent?: PaymentRecipientDto;
}

export class ConfirmPaymentDto {
  @IsNumber()
  @IsNotEmpty()
  creatorId!: number;

  @IsNumber()
  @IsOptional()
  tierId?: number;

  @IsString()
  @IsOptional()
  contentId?: string;

  @IsBoolean()
  @IsOptional()
  autoRenew?: boolean;

  @IsString()
  @IsNotEmpty()
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsString()
  @IsNotEmpty()
  transactionHash!: string;

  @ValidateNested()
  @Type(() => PaymentsDto)
  @IsObject()
  @IsNotEmpty()
  payments!: PaymentsDto;
}


