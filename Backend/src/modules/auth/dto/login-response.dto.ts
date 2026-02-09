import { UserRole } from '../../user/domain/user.entity';

export class LoginResponseDto {
  accessToken!: string;
  message!: string;
  userRole!: UserRole;
  warning?: string;
  previousDeviceName?: string | null;
}
