import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class SearchAgentsDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  searchTerm?: string; // Username, name, or referral code
}


