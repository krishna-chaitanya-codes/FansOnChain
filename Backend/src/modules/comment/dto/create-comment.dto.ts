import { IsNumber, IsString, IsOptional } from 'class-validator';

export class CreateCommentDto {
  @IsNumber()
  contentId: number;

  @IsString()
  commentFor: string;

  @IsString()
  commentText: string;

  @IsOptional()
  @IsNumber()
  parentCommentId?: number;
}
