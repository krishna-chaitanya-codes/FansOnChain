import { Type } from 'class-transformer';
import { IsNumber, IsString, IsNotEmpty, Min, Max } from 'class-validator';

export class RequestAgentDto {
  @IsString()
  @IsNotEmpty()
  agentIdentifier!: string; // Can be username, name, or referral code

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  proposedCommissionPercent!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  proposedLockPeriodMonths!: number;
}
