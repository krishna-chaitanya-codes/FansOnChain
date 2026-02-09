import { IsNumber, IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateCommentDto {
  @IsOptional()
  @IsString()
  commentText?: string;

  @IsOptional()
  @IsBoolean()
  isDeleted?: boolean;
}
