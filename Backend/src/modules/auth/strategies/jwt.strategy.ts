import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import {
  type JwtFromRequestFunction,
  type StrategyOptions,
  Strategy,
} from 'passport-jwt';
import type { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { UserService } from '../../user/application/user.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly userService: UserService,
  ) {
    const jwtFromRequest: JwtFromRequestFunction = (request: Request) => {
      const authorization = request?.headers?.authorization;
      if (!authorization) {
        return null;
      }

      const [scheme, token] = authorization.split(' ');
      if (scheme?.toLowerCase() !== 'bearer' || !token) {
        return null;
      }

      return token;
    };

    const secret = configService.get<string>('JWT_SECRET') ?? 'change-me';

    const strategyOptions: StrategyOptions = {
      jwtFromRequest,
      ignoreExpiration: false,
      secretOrKey: secret,
    };

    super(strategyOptions);
  }

  async validate(payload: JwtPayload): Promise<JwtPayload> {
    // Ensure sessionId exists in payload (required for session validation)
    if (!payload.sessionId) {
      throw new UnauthorizedException(
        'Invalid token. Please login again.',
      );
    }

    // Verify session ID matches user's current session in DB
    const verification = await this.userService.verifySession(
      payload.sub,
      payload.sessionId,
    );

    if (!verification.isValid) {
      // Provide specific error message based on reason
      if (verification.reason === 'mismatch') {
        const deviceInfo = verification.deviceName 
          ? ` (${verification.deviceName})` 
          : '';
        const errorMessage = `Your account is logged in on another device${deviceInfo}. Please login again. If not you, please reset your password.`;
        
        // Create custom exception with device name
        const exception = new UnauthorizedException(errorMessage);
        (exception as any).deviceName = verification.deviceName || null;
        throw exception;
      } else if (verification.reason === 'expired') {
        throw new UnauthorizedException(
          'Session expired. Please login again. If not you, please reset your password.',
        );
      } else {
        throw new UnauthorizedException(
          'Invalid session. Please login again. If not you, please reset your password.',
        );
      }
    }

    return payload;
  }
}
