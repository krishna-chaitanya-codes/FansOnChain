import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ChainNetwork,
  TransactionStatus,
  TransactionType,
} from '../domain/transaction.entity';

// DTO for individual payment splits
export class PaymentSplitDto {
  @IsString()
  @IsOptional()
  recipientId?: string | null;

  @IsString()
  @IsNotEmpty()
  recipientType!: 'creator' | 'agent' | 'platform';

  @IsString()
  @IsNotEmpty()
  amountCrypto!: string;

  @IsString()
  @IsOptional()
  amountUsd?: string | null;

  @IsString()
  @IsNotEmpty()
  walletAddress!: string;

  @IsString()
  @IsOptional()
  txHash?: string | null;

  @IsNumber()
  percentage!: number;

  @IsString()
  @IsOptional()
  agentRelationshipId?: string;
}

export class CreateTransactionDto {
  // fromId is optional - it will be set from JWT token in the controller
  @IsString()
  @IsOptional()
  fromId?: string;

  @IsString()
  @IsNotEmpty()
  toId!: string;

  @IsEnum(TransactionType)
  transactionType!: TransactionType;

  @IsNumber()
  @IsPositive()
  totalAmountCrypto!: number;

  @IsNumber()
  @IsOptional()
  totalAmountUsd?: number;

  @IsString()
  @IsNotEmpty()
  cryptoSymbol!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaymentSplitDto)
  @IsOptional()
  paymentSplits?: PaymentSplitDto[];

  @IsEnum(ChainNetwork)
  chainNetwork!: ChainNetwork;

  @IsString()
  @IsNotEmpty()
  txHash!: string;

  @IsString()
  @IsNotEmpty()
  fromWallet!: string;

  @IsInt()
  @IsOptional()
  confirmations?: number;

  @IsEnum(TransactionStatus)
  @IsOptional()
  status?: TransactionStatus;

  @IsNumber()
  @IsOptional()
  gasFee?: number;

  @IsString()
  @IsOptional()
  referencedContentId?: string | null;

  @IsString()
  @IsOptional()
  subscriptionId?: string | null;

  @IsString()
  @IsOptional()
  tierId?: string | null;
}
