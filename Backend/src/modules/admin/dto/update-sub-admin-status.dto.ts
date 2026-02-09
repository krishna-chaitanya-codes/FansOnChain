import { IsEnum } from 'class-validator';
import { UserStatus } from '../../user/domain/user.entity';

export class UpdateSubAdminStatusDto {
  @IsEnum(UserStatus)
  status!: UserStatus;
}

