import {
  IsString,
  IsOptional,
  IsEnum,
  MaxLength,
  IsNotEmpty,
} from 'class-validator';
import { TransactionStatus } from '../../transactions/domain/transaction.entity';

export class AddTransactionNoteDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  note!: string;
}

export class ResolveTransactionDto {
  @IsEnum(TransactionStatus)
  newStatus!: TransactionStatus;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  resolutionType!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNotes?: string;
}

export class RetryTransactionDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNotes?: string;
}

export class RefundTransactionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  refundReason!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNotes?: string;
}

export class UpdateTransactionStatusDto {
  @IsEnum(TransactionStatus)
  status!: TransactionStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reason?: string;
}

