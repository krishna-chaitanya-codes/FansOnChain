import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './application/auth.service';
import { AuthController } from './infra/auth.controller';
import { UserModule } from '../user/user.module';
import { JwtStrategy } from './strategies/jwt.strategy';
import { AgentModule } from '../agent/agent.module';
import { EmailModule } from '../email/email.module';
import { Otp } from './domain/otp.entity';
import { OtpService } from './application/otp.service';
import { ShuftiModule } from '../../infra/shufti/shufti.module';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([Otp]),
    UserModule,
    EmailModule,
    forwardRef(() => AgentModule),
    ShuftiModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        // JWT_EXPIRES_IN supports string formats like '7d', '24h', '1h', '30m', or number in seconds
        // Examples: '7d' = 7 days, '24h' = 24 hours, '3600' = 3600 seconds
        const expiresInEnv = configService.get<string>('JWT_EXPIRES_IN', '7d');
        
        // Try to parse as number first (for backward compatibility)
        const expiresInAsNumber = Number(expiresInEnv);
        // Use string format if not a valid number, otherwise use number
        // JWT library accepts both string formats ('7d', '24h') and numbers (seconds)
        const expiresIn = Number.isNaN(expiresInAsNumber)
          ? expiresInEnv // Use string format (e.g., '7d', '24h')
          : expiresInAsNumber; // Use number (seconds)

        return {
          secret: configService.get<string>('JWT_SECRET', 'change-me'),
          signOptions: {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expiresIn: expiresIn as any, // JWT library accepts string formats like '7d', '24h'
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, OtpService, JwtStrategy],
  exports: [AuthService, OtpService],
})
export class AuthModule {}
