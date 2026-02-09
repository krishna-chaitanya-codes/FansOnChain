import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Socket } from 'socket.io';
import { JwtPayload } from '../../modules/auth/interfaces/jwt-payload.interface';

@Injectable()
export class WsJwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client: Socket = context.switchToWs().getClient();
    
    try {
      // Try to get token from auth object (socket.io auth)
      let token: string | null = null;
      
      if (client.handshake.auth?.token) {
        token = client.handshake.auth.token;
      } else if (client.handshake.query?.token) {
        token = client.handshake.query.token as string;
      } else if (client.handshake.headers?.authorization) {
        const authHeader = client.handshake.headers.authorization;
        const [scheme, authToken] = authHeader.split(' ');
        if (scheme?.toLowerCase() === 'bearer' && authToken) {
          token = authToken;
        }
      }

      if (!token) {
        client.disconnect();
        return false;
      }

      const secret = this.configService.get<string>('JWT_SECRET') ?? 'change-me';
      const payload = this.jwtService.verify<JwtPayload>(token, { secret });
      
      // Attach user to socket data
      client.data.user = payload;
      return true;
    } catch (error) {
      client.disconnect();
      return false;
    }
  }
}

