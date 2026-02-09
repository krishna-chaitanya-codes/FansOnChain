import { IsOptional, IsString } from 'class-validator';

export class SearchCreatorsDto {
  @IsString()
  @IsOptional()
  query?: string;
}

