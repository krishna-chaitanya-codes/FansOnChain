import {
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class RegisterCreatorDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(50)
  password!: string;

  @IsString()
  @MaxLength(100)
  firstName!: string;

  @IsString()
  @MaxLength(100)
  lastName!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9_.-]+$/, {
    message:
      'username can only include letters, numbers, underscores, dots, or hyphens',
  })
  username!: string;

  @IsString()
  @MaxLength(100)
  walletAddress!: string;

  @IsString()
  @MaxLength(50)
  networkType!: string;

  @IsString()
  @MaxLength(50)
  documentType!: string;

  @IsBoolean()
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value === 'true' || value === '1';
    }
    return Boolean(value);
  })
  termsAccepted!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  referredBy?: string;
}
