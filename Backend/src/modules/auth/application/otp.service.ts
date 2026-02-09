import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { Otp, OtpType } from '../domain/otp.entity';
import { randomInt } from 'crypto';

const OTP_LENGTH = 6;
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_SECONDS = 60; // 1 minute cooldown between OTP sends

@Injectable()
export class OtpService {
  constructor(
    @InjectRepository(Otp)
    private readonly otpRepository: Repository<Otp>,
  ) {}

  /**
   * Generate a 6-digit OTP code
   */
  private generateOtpCode(): string {
    return randomInt(100000, 999999).toString();
  }

  /**
   * Send OTP for signup or forgot password
   */
  async sendOtp(email: string, otpType: OtpType): Promise<{ code: string; expiresAt: Date }> {
    const normalizedEmail = email.toLowerCase().trim();

    // Check for recent OTP to prevent spam
    const cooldownThreshold = new Date(Date.now() - OTP_RESEND_COOLDOWN_SECONDS * 1000);
    const recentOtp = await this.otpRepository.findOne({
      where: {
        email: normalizedEmail,
        otpType,
        isUsed: false,
        createdAt: MoreThan(cooldownThreshold),
      },
      order: { createdAt: 'DESC' },
    });

    if (recentOtp && recentOtp.expiresAt > new Date()) {
      const secondsRemaining = Math.ceil(
        (OTP_RESEND_COOLDOWN_SECONDS * 1000 - (Date.now() - recentOtp.createdAt.getTime())) / 1000,
      );
      throw new BadRequestException(
        `Please wait ${secondsRemaining} seconds before requesting a new OTP`,
      );
    }

    // Invalidate all previous unused OTPs for this email and type
    await this.otpRepository.update(
      {
        email: normalizedEmail,
        otpType,
        isUsed: false,
      },
      {
        isUsed: true,
      },
    );

    // Generate new OTP
    const code = this.generateOtpCode();
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    const otp = this.otpRepository.create({
      email: normalizedEmail,
      code,
      otpType,
      expiresAt,
      isUsed: false,
      attempts: 0,
    });

    await this.otpRepository.save(otp);

    return { code, expiresAt };
  }

  /**
   * Verify OTP code
   */
  async verifyOtp(email: string, code: string, otpType: OtpType): Promise<boolean> {
    const normalizedEmail = email.toLowerCase().trim();

    const otp = await this.otpRepository.findOne({
      where: {
        email: normalizedEmail,
        otpType,
        isUsed: false,
      },
      order: { createdAt: 'DESC' },
    });

    if (!otp) {
      throw new NotFoundException('OTP not found. Please request a new OTP.');
    }

    // Check if OTP is expired
    if (otp.expiresAt < new Date()) {
      await this.otpRepository.update({ id: otp.id }, { isUsed: true });
      throw new BadRequestException('OTP has expired. Please request a new OTP.');
    }

    // Check if max attempts exceeded
    if (otp.attempts >= MAX_OTP_ATTEMPTS) {
      await this.otpRepository.update({ id: otp.id }, { isUsed: true });
      throw new BadRequestException(
        'Maximum verification attempts exceeded. Please request a new OTP.',
      );
    }

    // Increment attempts
    await this.otpRepository.increment({ id: otp.id }, 'attempts', 1);

    // Verify code
    if (otp.code !== code) {
      throw new BadRequestException('Invalid OTP code. Please try again.');
    }

    // Mark OTP as used
    await this.otpRepository.update({ id: otp.id }, { isUsed: true });

    return true;
  }

  /**
   * Clean up expired OTPs (can be called by a cron job)
   */
  async cleanupExpiredOtps(): Promise<number> {
    const result = await this.otpRepository.delete({
      expiresAt: LessThan(new Date()),
    });
    return result.affected || 0;
  }

  /**
   * Get remaining time for OTP resend
   */
  async getResendCooldown(email: string, otpType: OtpType): Promise<number> {
    const normalizedEmail = email.toLowerCase().trim();

    const recentOtp = await this.otpRepository.findOne({
      where: {
        email: normalizedEmail,
        otpType,
        isUsed: false,
      },
      order: { createdAt: 'DESC' },
    });

    if (!recentOtp) {
      return 0;
    }

    const elapsed = Date.now() - recentOtp.createdAt.getTime();
    const cooldown = OTP_RESEND_COOLDOWN_SECONDS * 1000;
    const remaining = Math.max(0, cooldown - elapsed);

    return Math.ceil(remaining / 1000);
  }
}

