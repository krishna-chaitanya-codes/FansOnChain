import { Type } from 'class-transformer';
import { IsNumber, Min, Max } from 'class-validator';

export class SetCreatorTermsDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  commissionPercent!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  lockPeriodMonths!: number;
}


