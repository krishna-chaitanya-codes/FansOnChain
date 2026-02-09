import { UserRole } from '../../user/domain/user.entity';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  sessionId: string;
}
