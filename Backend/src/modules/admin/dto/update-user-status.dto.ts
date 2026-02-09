import { IsEnum, IsNotEmpty } from 'class-validator';
import { UserStatus } from '../../user/domain/user.entity';

export class UpdateUserStatusDto {
  @IsEnum(UserStatus)
  @IsNotEmpty()
  status: UserStatus;
}

