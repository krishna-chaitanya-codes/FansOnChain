import { UserStatus } from '../../user/domain/user.entity';

export class RegisterResponseDto {
  id!: string;
  email!: string;
  status!: UserStatus;
  verificationUrl!: string | null;
}
