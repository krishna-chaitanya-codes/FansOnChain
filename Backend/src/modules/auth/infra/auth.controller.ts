import {
  Body,
  Controller,
  Post,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from '../application/auth.service';
import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { VerifyOtpDto } from '../dto/verify-otp.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { SendForgotPasswordOtpDto } from '../dto/send-forgot-password-otp.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { LoginResponseDto } from '../dto/login-response.dto';
import { RegisterResponseDto } from '../dto/register-response.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}
  @Post('register')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }))
  async register(
    @Body() payload: RegisterDto,
  ): Promise<RegisterResponseDto> {
    return this.authService.register(payload);
  }

  @Post('login')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  login(
    @Body() payload: LoginDto,
    @Req() req: Request,
  ): Promise<LoginResponseDto> {
    const requestData = this.getRequestData(req);
    const ipAddress = requestData.ipAddress;
    const deviceName = this.parseDeviceName(requestData.userAgent);
    return this.authService.login(payload, ipAddress, deviceName);
  }
  private parseDeviceName(userAgent: string): string {
    if (!userAgent || userAgent === 'unknown') {
      return 'Unknown Device';
    }
    const ua = userAgent.toLowerCase();
    let browser = 'Unknown Browser';
    if (ua.includes('chrome') && !ua.includes('edg')) {
      browser = 'Chrome';
    } else if (ua.includes('firefox')) {
      browser = 'Firefox';
    } else if (ua.includes('safari') && !ua.includes('chrome')) {
      browser = 'Safari';
    } else if (ua.includes('edg')) {
      browser = 'Edge';
    } else if (ua.includes('opera') || ua.includes('opr')) {
      browser = 'Opera';
    }
    let device = 'Unknown Device';
    if (ua.includes('windows')) {
      device = 'Windows';
    } else if (ua.includes('macintosh') || ua.includes('mac os')) {
      device = 'Mac';
    } else if (ua.includes('linux')) {
      device = 'Linux';
    } else if (ua.includes('android')) {
      device = 'Android';
    } else if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) {
      device = ua.includes('ipad') ? 'iPad' : 'iPhone';
    }
    return `${device} - ${browser}`;
  }
  private getRequestData(req: Request): {
    ipAddress: string;
    userAgent: string;
    method: string;
    url: string;
    headers: Record<string, any>;
    body?: any;
    query?: any;
    params?: any;
    timestamp: string;
    user?: any;
  } {
    const ipAddress = this.getClientIp(req);
    
    return {
      ipAddress,
      userAgent: req.headers['user-agent'] || 'unknown',
      method: req.method,
      url: req.url,
      headers: {
        ...req.headers,
        // Explicitly include common headers
        host: req.headers.host,
        origin: req.headers.origin,
        referer: req.headers.referer,
        'x-forwarded-for': req.headers['x-forwarded-for'],
        'x-real-ip': req.headers['x-real-ip'],
        'cf-connecting-ip': req.headers['cf-connecting-ip'], // Cloudflare
        'x-forwarded-proto': req.headers['x-forwarded-proto'],
      },
      body: req.body,
      query: req.query,
      params: req.params,
      timestamp: new Date().toISOString(),
      user: (req as any).user || undefined,
    };
  }
  private getClientIp(req: Request): string {
    const cfIp = req.headers['cf-connecting-ip'];
    if (cfIp) {
      return Array.isArray(cfIp) ? cfIp[0] : cfIp;
    }
    const realIp = req.headers['x-real-ip'];
    if (realIp) {
      return Array.isArray(realIp) ? realIp[0] : realIp;
    }
    const forwarded = req.headers['x-forwarded-for'];
    if (forwarded) {
      const ips = (forwarded as string).split(',');
      return ips[0].trim();
    }
    if (req.ip) {
      return req.ip;
    }
    if (req.socket?.remoteAddress) {
      return req.socket.remoteAddress;
    }
    return 'unknown';
  }
  @Post('logout')
  @UseGuards(JwtAuthGuard)
  async logout(@Req() req: Request): Promise<{ success: true }> {
    const user = req.user as JwtPayload | undefined;
    if (!user) {
      throw new Error('User not found in request');
    }
    return this.authService.logout(user.sub);
  }
  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async changePassword(
    @Req() req: Request,
    @Body() payload: ChangePasswordDto,
  ): Promise<{ success: true; message: string }> {
    const user = req.user as JwtPayload | undefined;
    if (!user) {
      throw new Error('User not found in request');
    }
    return this.authService.changePassword(user.sub, payload);
  }
  @Post('send-signup-otp')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async sendSignupOtp(@Body() payload: { email: string }): Promise<{
    message: string;
    expiresAt: Date;
    resendCooldown: number;
  }> {
    return this.authService.sendSignupOtp(payload.email);
  }
  @Post('verify-signup-otp')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async verifySignupOtp(@Body() payload: VerifyOtpDto): Promise<{
    verified: boolean;
    message: string;
  }> {
    return this.authService.verifySignupOtp(payload.email, payload.code);
  }
  @Post('send-forgot-password-otp')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async sendForgotPasswordOtp(@Body() payload: SendForgotPasswordOtpDto): Promise<{
    message: string;
    expiresAt: Date;
    resendCooldown: number;
  }> {
    return this.authService.sendForgotPasswordOtp(payload.email, payload.type);
  } 
  @Post('verify-forgot-password-otp')
  @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
  async verifyForgotPasswordOtp(@Body() payload: VerifyOtpDto): Promise<{
    verified: boolean;
    message: string;
  }> {
    return this.authService.verifyForgotPasswordOtp(payload.email, payload.code, payload.type);
  }
    @Post('reset-password')
    @UsePipes(new ValidationPipe({ whitelist: true, transform: true }))
    async resetPassword(@Body() payload: ResetPasswordDto): Promise<{
      success: boolean;
      message: string;
    }> {
      return this.authService.resetPassword(
        payload.email,
        payload.otpCode,
        payload.newPassword,
        payload.confirmPassword,
        payload.type,
      );
    }
}
