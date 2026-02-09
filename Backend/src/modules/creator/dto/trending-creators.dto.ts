import { IsIn, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class TrendingCreatorsQueryDto {
  @IsOptional()
  @IsIn(['subscribers', 'views'])
  sortBy?: 'subscribers' | 'views' = 'subscribers';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(50)
  limit?: number = 10;
}

