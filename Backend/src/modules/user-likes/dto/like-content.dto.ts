import { IsNumber, IsEnum, IsBoolean, IsOptional } from 'class-validator';

export class LikeContentDto {
  @IsNumber()
  contentId: number;

  @IsEnum(['content'])
  targetType: 'content';

  @IsOptional()
  @IsBoolean()
  likeStatus?: boolean;
}
