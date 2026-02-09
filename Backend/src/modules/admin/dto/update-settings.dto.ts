import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class UpdatePlatformFeeDto {
  @IsNumber()
  @Min(0)
  @Max(100)
  platformFeePercent!: number;
}

export class UpdateSettingDto {
  @IsString()
  @IsNotEmpty()
  key!: string;

  @IsString()
  @IsNotEmpty()
  value!: string;

  @IsString()
  @IsOptional()
  description?: string;
}

export class GetSettingsResponseDto {
  platformFeePercent!: number;
}


