
import { IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateWalletAddressDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  walletAddress!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}
