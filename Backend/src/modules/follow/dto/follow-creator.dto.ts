import { IsNumber, IsNotEmpty } from 'class-validator';

export class FollowCreatorDto {
  @IsNumber()
  @IsNotEmpty()
  creatorId!: number;
}

