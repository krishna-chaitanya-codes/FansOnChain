import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { randomBytes, randomUUID } from 'crypto';
import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { UserService } from '../../user/application/user.service';
import { User, UserRole, UserStatus, UserKycStatus } from '../../user/domain/user.entity';
import { JwtPayload } from '../interfaces/jwt-payload.interface';
import { LoginResponseDto } from '../dto/login-response.dto';
import { RegisterResponseDto } from '../dto/register-response.dto';
import { AgentRelationshipService } from '../../agent/application/agent-relationship.service';
import { ShuftiService } from '../../../infra/shufti/shufti.service';
import { EmailService } from '../../email/application/email.service';
import { OtpService } from './otp.service';
import { OtpType } from '../domain/otp.entity';

const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 30; // Auto-unlock after 30 minutes
const BCRYPT_SALT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(forwardRef(() => AgentRelationshipService))
    private readonly agentRelationshipService: AgentRelationshipService,
    private readonly emailService: EmailService,
    private readonly otpService: OtpService,
    private readonly shuftiService: ShuftiService,
  ) { }

  async register(
    payload: RegisterDto,
  ): Promise<RegisterResponseDto> {
    // Normalize email once at the entrypoint so that:
    // - duplicate emails with different casing are treated as the same
    // - login and registration are both case-insensitive
    const normalizedEmail = this.normalizeEmail(payload.email);

    // Role-based validation and registration
    if (payload.role === UserRole.CREATOR) {
      this.validateCreatorFields(payload);
      return this.registerCreator(
        { ...payload, email: normalizedEmail },
      );
    }

    if (payload.role === UserRole.FAN) {
      this.validateFanFields(payload);
      return this.registerFan({ ...payload, email: normalizedEmail });
    }

    if (payload.role === UserRole.AGENT) {
      this.validateAgentFields(payload);
      return this.registerAgent({ ...payload, email: normalizedEmail });
    }

    throw new BadRequestException(
      `Invalid role specified. Allowed roles: ${UserRole.FAN}, ${UserRole.CREATOR}, ${UserRole.AGENT}`,
    );
  }

  private validateCreatorFields(
    dto: RegisterDto,
  ): void {
    if (!dto.username) {
      throw new BadRequestException('Username is required for creators');
    }
    if (!dto.firstName) {
      throw new BadRequestException('First name is required for creators');
    }
    if (!dto.lastName) {
      throw new BadRequestException('Last name is required for creators');
    }
    if (!dto.walletAddress) {
      throw new BadRequestException('Wallet address is required for creators');
    }
    if (!dto.networkType) {
      throw new BadRequestException('Network type is required for creators');
    }
    if (dto.termsAccepted !== true) {
      throw new BadRequestException('Terms acceptance is required for creators');
    }
  }

  private validateFanFields(dto: RegisterDto): void {
    // Validate required fields for fans
    if (!dto.firstName) {
      throw new BadRequestException('First name is required for fans');
    }
    if (!dto.lastName) {
      throw new BadRequestException('Last name is required for fans');
    }
  }

  private validateAgentFields(dto: RegisterDto): void {
    // Agent only needs email and password (minimal details)
    // No additional validation needed
  }

  private async registerFan(payload: RegisterDto): Promise<RegisterResponseDto> {
    const normalizedEmail = this.normalizeEmail(payload.email);

    // Check if user exists with rejected KYC
    const existingUser = await this.userService.findByEmail(normalizedEmail);

    let user: User;
    if (existingUser && existingUser.kycStatus === UserKycStatus.REJECTED) {
      // User exists with rejected KYC - update for re-registration
      const hashedPassword = await bcrypt.hash(
        payload.password,
        BCRYPT_SALT_ROUNDS,
      );

      user = await this.userService.updateUserForReregistration(existingUser.id, {
        password: hashedPassword,
        firstName: payload.firstName ?? null,
        lastName: payload.lastName ?? null,
        kycReferenceId: null, // Fans don't need KYC
      });
      // Set KYC status to VERIFIED for fans by default (no KYC verification needed)
      await this.userService.updateKycStatus(user.id, UserKycStatus.VERIFIED);
    } else {
      // New user or user doesn't exist
      await this.ensureEmailAvailable(payload.email);

      const hashedPassword = await bcrypt.hash(
        payload.password,
        BCRYPT_SALT_ROUNDS,
      );

      const username = await this.generateFanUsername(
        payload.firstName,
        payload.email,
      );
      const referralCode = await this.generateReferralCode();

      user = await this.userService.createUser({
        email: payload.email,
        password: hashedPassword,
        firstName: payload.firstName ?? null,
        lastName: payload.lastName ?? null,
        role: UserRole.FAN,
        username,
        status: UserStatus.ACTIVE,
        referralCode,
        referredBy: payload.referredBy ?? null,
        termsAccepted: false,
      });
      // Set KYC status to VERIFIED by default for fans (no KYC verification needed)
      await this.userService.updateKycStatus(user.id, UserKycStatus.VERIFIED);
    }

    // Send welcome email to fan (non-blocking)
    this.emailService.sendFanWelcomeEmail({
      fanEmail: user.email,
      fanUsername: user.username!,
    }).catch((error) => {
      console.warn('Failed to send fan welcome email:', error);
    });

    // Fans don't need KYC verification - they are verified by default
    // No KYC process is started for fans

    return {
      id: user.id,
      email: user.email,
      status: user.status,
      verificationUrl: null, // Fans don't need KYC verification
    };
  }

  private async registerCreator(
    payload: RegisterDto,
  ): Promise<RegisterResponseDto> {
    const normalizedEmail = this.normalizeEmail(payload.email);
    const normalizedUsername = this.normalizeUsername(payload.username!);

    // Check if user exists with rejected or pending KYC
    const existingUser = await this.userService.findByEmail(normalizedEmail);

    let user: User;
    if (existingUser && (existingUser.kycStatus === UserKycStatus.REJECTED || existingUser.kycStatus === UserKycStatus.PENDING)) {
      // User exists with rejected or pending KYC - update for re-registration
      // Validate username if it's different from existing
      if (normalizedUsername !== existingUser.username) {
        await this.ensureUsernameAvailable(normalizedUsername);
      }

      const hashedPassword = await bcrypt.hash(
        payload.password,
        BCRYPT_SALT_ROUNDS,
      );

      // Update user for re-registration (including creator-specific fields)
      user = await this.userService.updateUserForReregistration(existingUser.id, {
        password: hashedPassword,
        firstName: payload.firstName ?? null,
        lastName: payload.lastName ?? null,
        kycReferenceId: null, // Will be set when KYC starts
        username: normalizedUsername,
        walletAddress: payload.walletAddress ?? null,
        networkType: payload.networkType ?? null,
        termsAccepted: payload.termsAccepted ?? false,
      });
    } else {
      // New user or user doesn't exist
      await this.ensureEmailAvailable(payload.email);
      await this.ensureUsernameAvailable(normalizedUsername);

      const hashedPassword = await bcrypt.hash(
        payload.password,
        BCRYPT_SALT_ROUNDS,
      );
      const referralCode = await this.generateReferralCode();

      user = await this.userService.createUser({
        email: payload.email,
        password: hashedPassword,
        firstName: payload.firstName ?? null,
        lastName: payload.lastName ?? null,
        role: UserRole.CREATOR,
        username: normalizedUsername,
        status: UserStatus.ACTIVE,
        referralCode,
        referredBy: payload.referredBy ?? null,
        walletAddress: payload.walletAddress ?? null,
        networkType: payload.networkType ?? null,
        termsAccepted: payload.termsAccepted ?? false,
      });
    }

    // Country is required for KYC verification (mandatory for all roles)
    if (!payload.country) {
      throw new BadRequestException('Country is required for KYC verification');
    }

    // Start KYC verification (mandatory)
    let verificationUrl: string | null = null;
    try {
      const kyc = await this.shuftiService.startFaceAndDocumentKyc(
        user.email,
        payload.country,
        undefined, // No document file for onsite
        undefined, // No selfie file for onsite
      );
      verificationUrl = kyc.verification_url || null;

      // Update kycReferenceId
      if (kyc.reference) {
        await this.userService.updateKycReferenceId(user.id, kyc.reference);
      }
    } catch (error: any) {
      console.error('Failed to start KYC verification:', error);
      throw new BadRequestException(
        `Failed to start KYC verification: ${error.message || 'Unknown error'}`,
      );
    }

    // Send welcome email to creator (non-blocking)
    this.emailService.sendCreatorWelcomeEmail({
      creatorEmail: user.email,
      creatorUsername: user.username!,
    }).catch((error) => {
      console.warn('Failed to send creator welcome email:', error);
    });

    // If creator signed up with agent referral code, create relationship
    if (payload.referredBy) {
      try {
        await this.agentRelationshipService.createFromReferral(
          user.id,
          payload.referredBy,
        );
      } catch (error) {
        // Log error but don't fail registration if agent not found
        console.warn('Failed to create agent relationship:', error);
      }
    }

    return {
      id: user.id,
      email: user.email,
      status: user.status,
      verificationUrl,
    };
  }

  private async registerAgent(payload: RegisterDto): Promise<RegisterResponseDto> {
    const normalizedEmail = this.normalizeEmail(payload.email);

    // Check if user exists with rejected or pending KYC
    const existingUser = await this.userService.findByEmail(normalizedEmail);

    let user: User;
    if (existingUser && (existingUser.kycStatus === UserKycStatus.REJECTED || existingUser.kycStatus === UserKycStatus.PENDING)) {
      // User exists with rejected or pending KYC - update for re-registration
      const hashedPassword = await bcrypt.hash(
        payload.password,
        BCRYPT_SALT_ROUNDS,
      );

      user = await this.userService.updateUserForReregistration(existingUser.id, {
        password: hashedPassword,
        firstName: payload.firstName ?? null,
        lastName: payload.lastName ?? null,
        kycReferenceId: null, // Will be set when KYC starts
      });
    } else {
      // New user or user doesn't exist
      await this.ensureEmailAvailable(payload.email);

      const hashedPassword = await bcrypt.hash(
        payload.password,
        BCRYPT_SALT_ROUNDS,
      );

      const username = await this.generateFanUsername(
        payload.firstName,
        payload.email,
      );
      const referralCode = await this.generateReferralCode();

      user = await this.userService.createUser({
        email: payload.email,
        password: hashedPassword,
        firstName: payload.firstName ?? null,
        lastName: payload.lastName ?? null,
        role: UserRole.AGENT,
        username,
        status: UserStatus.ACTIVE,
        referralCode,
        referredBy: payload.referredBy ?? null,
        termsAccepted: false,
        walletAddress: payload.walletAddress ?? null,
      });
    }

    // Send welcome email to agent (non-blocking)
    this.emailService.sendAgentWelcomeEmail({
      agentEmail: user.email,
      agentUsername: user.username!,
      referralCode: user.referralCode!,
    }).catch((error) => {
      console.warn('Failed to send agent welcome email:', error);
    });

    // Country is required for KYC verification (mandatory for all roles)
    if (!payload.country) {
      throw new BadRequestException('Country is required for KYC verification');
    }

    // Start KYC verification (mandatory)
    let verificationUrl: string | null = null;
    try {
      const kyc = await this.shuftiService.startFaceAndDocumentKyc(
        user.email,
        payload.country,
        undefined, // No document file for onsite
        undefined, // No selfie file for onsite
      );
      verificationUrl = kyc.verification_url || null;

      // Update kycReferenceId
      if (kyc.reference) {
        await this.userService.updateKycReferenceId(user.id, kyc.reference);
      }
    } catch (error: any) {
      console.error('Failed to start KYC verification:', error);
      throw new BadRequestException(
        `Failed to start KYC verification: ${error.message || 'Unknown error'}`,
      );
    }

    return {
      id: user.id,
      email: user.email,
      status: user.status,
      verificationUrl,
    };
  }

  async login(
    payload: LoginDto,
    ipAddress?: string | null,
    deviceName?: string | null,
  ): Promise<LoginResponseDto> {
    const normalizedEmail = this.normalizeEmail(payload.email);

    let user: User | null;

    // If role is provided (fan/creator), use role-based lookup
    if (payload.role) {
      user = await this.userService.findByEmailAndRole(
        normalizedEmail,
        payload.role,
      );
      if (!user) {
        // Don't reveal if email exists - security best practice
        throw new UnauthorizedException('Invalid email or password');
      }
    } else {
      // Role not provided - this is for agent/admin/sub_admin
      // Find user by email only
      user = await this.userService.findByEmail(normalizedEmail);
      if (!user) {
        // Don't reveal if email exists - security best practice
        throw new UnauthorizedException('Invalid email or password');
      }

      // Verify user is agent, admin, or sub_admin
      const allowedRoles = [UserRole.AGENT, UserRole.ADMIN, UserRole.SUB_ADMIN];
      if (!allowedRoles.includes(user.role)) {
        throw new UnauthorizedException('Invalid email or password');
      }
    }

    if (user.isDeleted) {
      throw new UnauthorizedException('Account is no longer active');
    }

    if (user.status === UserStatus.SUSPENDED) {
      throw new UnauthorizedException('Account is suspended');
    }

    // Check if account is locked and if lockout period has expired
    const lockoutInfo = this.checkAccountLockout(user);
    if (lockoutInfo.isLocked) {
      if (lockoutInfo.remainingMinutes > 0) {
        throw new UnauthorizedException(
          `Account temporarily locked due to multiple failed login attempts. Please try again in ${lockoutInfo.remainingMinutes} minute(s) or reset your password.`,
        );
      } else {
        // Lockout period expired - auto-unlock
        await this.userService.unlockAccount(user.id);
      }
    }

    const passwordMatch = await bcrypt.compare(payload.password, user.password);
    if (!passwordMatch) {
      const newAttemptCount = user.loginAttempts + 1;
      await this.userService.incrementLoginAttempts(user.id);

      // Lock account if max attempts reached
      if (newAttemptCount >= MAX_LOGIN_ATTEMPTS) {
        const lockUntil = new Date();
        lockUntil.setMinutes(lockUntil.getMinutes() + LOCKOUT_DURATION_MINUTES);
        await this.userService.lockAccount(user.id, lockUntil);

        throw new UnauthorizedException(
          `Too many failed login attempts. Your account has been temporarily locked for ${LOCKOUT_DURATION_MINUTES} minutes. Please try again later or reset your password.`,
        );
      }

      const remainingAttempts = MAX_LOGIN_ATTEMPTS - newAttemptCount;
      throw new UnauthorizedException(
        `Invalid email or password. ${remainingAttempts} attempt(s) remaining before account lockout.`,
      );
    }

    // KYC check: Only required for Creators and Agents, not for Fans
    if (user.role !== UserRole.FAN && user.kycStatus !== UserKycStatus.VERIFIED) {
      throw new UnauthorizedException(
        'KYC not completed. Please reregister or signup again.',
      );
    }



    // Successful login - reset attempts immediately
    await this.userService.updateLastLogin(
      user.id,
      new Date(),
      ipAddress ?? null,
    );

    // Unlock account if it was locked
    if (user.lockedUntil) {
      await this.userService.unlockAccount(user.id);
    }

    // Check if there was a previous active session before creating new one
    const previousDeviceName = user.currentDeviceName;
    const hadPreviousSession = !!user.currentSessionId && 
      (!user.sessionExpiresAt || new Date() <= user.sessionExpiresAt);

    // Generate new session ID (UUID)
    const sessionId = randomUUID();

    // Calculate session expiry time based on JWT expiry
    const jwtExpiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '7d');
    const sessionExpiresAt = this.calculateSessionExpiry(jwtExpiresIn);

    // Store session in DB (this automatically invalidates any previous session)
    await this.userService.setSession(user.id, sessionId, sessionExpiresAt, deviceName);

    const accessToken = await this.generateAccessToken(user, sessionId);

    // Prepare response
    const response: LoginResponseDto = {
      accessToken,
      message: 'Login successful',
      userRole: user.role,
    };

    // Add warning if previous session existed
    if (hadPreviousSession && previousDeviceName) {
      response.warning = `Your previous session on '${previousDeviceName}' has been ended.`;
      response.previousDeviceName = previousDeviceName;
    }

    return response;
  }

  /**
   * Calculate session expiry date from JWT expiry string
   * Supports formats: '7d', '24h', '1h', '30m', or number in seconds
   */
  private calculateSessionExpiry(expiresIn: string): Date {
    const now = new Date();
    const expiresInStr = expiresIn.toString().toLowerCase();

    // Try to parse as number (seconds)
    const expiresInNumber = Number(expiresInStr);
    if (!Number.isNaN(expiresInNumber)) {
      return new Date(now.getTime() + expiresInNumber * 1000);
    }

    // Parse string formats
    const match = expiresInStr.match(/^(\d+)([dhms])$/);
    if (match) {
      const value = parseInt(match[1], 10);
      const unit = match[2];

      switch (unit) {
        case 'd':
          return new Date(now.getTime() + value * 24 * 60 * 60 * 1000);
        case 'h':
          return new Date(now.getTime() + value * 60 * 60 * 1000);
        case 'm':
          return new Date(now.getTime() + value * 60 * 1000);
        case 's':
          return new Date(now.getTime() + value * 1000);
        default:
          break;
      }
    }

    // Default to 7 days if parsing fails
    return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  }

  async generateAccessToken(user: User, sessionId: string): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      sessionId,
    };

    return this.jwtService.signAsync(payload);
  }

  private async ensureEmailAvailable(email: string): Promise<void> {
    const normalizedEmail = this.normalizeEmail(email);
    const existingUser = await this.userService.findByEmail(normalizedEmail);
    if (existingUser) {
      // Allow re-registration if KYC was rejected (user can retry)
      if (existingUser.kycStatus === UserKycStatus.REJECTED) {
        // User can re-register - we'll update their record instead of creating new one
        return;
      }
      throw new ConflictException('Email is already registered');
    }
  }

  private async ensureUsernameAvailable(username: string): Promise<void> {
    const existingUser = await this.userService.findByUsername(username);
    if (existingUser) {
      throw new ConflictException('Username is already taken');
    }
  }

  private normalizeUsername(username: string): string {
    return username.trim().toLowerCase();
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private async generateReferralCode(): Promise<string> {
    while (true) {
      const candidate = randomBytes(4).toString('hex');

      const existing = await this.userService.findByReferralCode(candidate);
      if (!existing) {
        return candidate;
      }
    }
  }

  private async generateFanUsername(
    firstName: string | undefined,
    email: string,
  ): Promise<string> {
    const baseRaw = firstName?.trim() || email.split('@')[0];
    const baseNormalized = baseRaw.toLowerCase().replace(/[^a-z0-9]/g, '');
    const base = baseNormalized.length > 0 ? baseNormalized : 'fan';

    let attempt = 0;
    let candidate = base;

    while (true) {
      const existing = await this.userService.findByUsername(candidate);
      if (!existing) {
        return candidate;
      }
      attempt += 1;
      candidate = `${base}${attempt}`;
    }
  }

  async logout(userId: string): Promise<{ success: true }> {
    // Clear session data (this invalidates the current session)
    await this.userService.clearSession(userId);
    // Reset login attempts on logout
    await this.userService.resetLoginAttempts(userId);
    return { success: true };
  }

  async changePassword(
    userId: string,
    payload: ChangePasswordDto,
  ): Promise<{ success: true; message: string }> {
    // Validate that new password and confirm password match
    if (payload.newPassword !== payload.confirmPassword) {
      throw new UnauthorizedException(
        'New password and confirm password do not match',
      );
    }

    // Fetch the user
    const user = await this.userService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Verify old password
    const passwordMatch = await bcrypt.compare(
      payload.oldPassword,
      user.password,
    );
    if (!passwordMatch) {
      throw new UnauthorizedException('Old password is incorrect');
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(
      payload.newPassword,
      BCRYPT_SALT_ROUNDS,
    );

    // Update password (and maintain history via UserService)
    await this.userService.updatePassword(userId, hashedNewPassword);

    // Reset login attempts and unlock account on password change
    // This allows users to recover from lockouts by changing password
    await this.userService.resetLoginAttempts(userId);
    if (user.lockedUntil) {
      await this.userService.unlockAccount(userId);
    }

    return {
      success: true,
      message: 'Password changed successfully. Your account has been unlocked.',
    };
  }

  /**
   * Check if account is locked and calculate remaining lockout time
   */
  private checkAccountLockout(user: User): {
    isLocked: boolean;
    remainingMinutes: number;
  } {
    if (!user.lockedUntil) {
      return { isLocked: false, remainingMinutes: 0 };
    }

    const now = new Date();
    const lockUntil = new Date(user.lockedUntil);

    if (now >= lockUntil) {
      // Lockout period has expired
      return { isLocked: false, remainingMinutes: 0 };
    }

    // Calculate remaining minutes
    const diffMs = lockUntil.getTime() - now.getTime();
    const remainingMinutes = Math.ceil(diffMs / (1000 * 60));

    return { isLocked: true, remainingMinutes };
  }

  // ==================== OTP Methods ====================

  /**
   * Send OTP for signup (email verification)
   */
  async sendSignupOtp(email: string): Promise<{ message: string; expiresAt: Date; resendCooldown: number }> {
    const normalizedEmail = this.normalizeEmail(email);

    // Check if email already exists
    const existingUser = await this.userService.findByEmail(normalizedEmail);
    if (existingUser) {
      // For Fans: They don't need KYC, so if they're already registered, they should just login
      if (existingUser.role === UserRole.FAN) {
        throw new ConflictException('Email is already registered. Please login instead.');
      }

      // For Creators and Agents: Allow re-registration if KYC is REJECTED or PENDING
      // (They can't login until KYC is VERIFIED, so they need to re-register)
      if (existingUser.role === UserRole.CREATOR || existingUser.role === UserRole.AGENT) {
        if (existingUser.kycStatus === UserKycStatus.VERIFIED) {
          // KYC is verified - user should login instead
          throw new ConflictException('Email is already registered. Please login instead.');
        }
        // If KYC is REJECTED or PENDING, allow OTP to be sent for re-registration
      } else {
        // For other roles, only allow if KYC is rejected
        if (existingUser.kycStatus !== UserKycStatus.REJECTED) {
          throw new ConflictException('Email is already registered. Please login instead.');
        }
      }
    }

    // Generate and send OTP
    const { code, expiresAt } = await this.otpService.sendOtp(normalizedEmail, OtpType.SIGNUP);
    const resendCooldown = await this.otpService.getResendCooldown(normalizedEmail, OtpType.SIGNUP);

    // Send OTP email
    try {
      await this.emailService.sendOtpEmail({
        userEmail: normalizedEmail,
        otpCode: code,
        otpType: 'signup',
        expiresInMinutes: 10,
      });
    } catch (error) {
      console.error('Failed to send OTP email:', error);
      // Don't throw - OTP is still generated and stored
    }

    return {
      message: 'OTP sent successfully. Please check your email.',
      expiresAt,
      resendCooldown,
    };
  }

  /**
   * Verify OTP for signup
   */
  async verifySignupOtp(email: string, code: string): Promise<{ verified: boolean; message: string }> {
    const normalizedEmail = this.normalizeEmail(email);

    // Verify OTP
    await this.otpService.verifyOtp(normalizedEmail, code, OtpType.SIGNUP);

    return {
      verified: true,
      message: 'Email verified successfully. You can now proceed with registration.',
    };
  }

  /**
   * Send OTP for forgot password
   */
  async sendForgotPasswordOtp(email: string, type?: UserRole): Promise<{ message: string; expiresAt: Date; resendCooldown: number }> {
    const normalizedEmail = this.normalizeEmail(email);

    // If type is provided, validate that user exists with that role
    if (type) {
      const user = await this.userService.findByEmailAndRole(normalizedEmail, type);
      if (!user) {
        // User doesn't exist or has different role
        const roleName = type === UserRole.CREATOR ? 'creator' : type === UserRole.FAN ? 'fan' : type === UserRole.AGENT ? 'agent' : 'user';
        throw new BadRequestException(`You are not in an existing ${roleName} records or invalid email.`);
      }
    } else {
      // No type specified - check if email exists at all
      const user = await this.userService.findByEmail(normalizedEmail);
      if (!user) {
        // Don't reveal if email exists or not for security
        // Still return success to prevent email enumeration
        return {
          message: 'If the email exists, an OTP has been sent.',
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
          resendCooldown: 60,
        };
      }
    }

    // Generate and send OTP
    const { code, expiresAt } = await this.otpService.sendOtp(normalizedEmail, OtpType.FORGOT_PASSWORD);
    const resendCooldown = await this.otpService.getResendCooldown(normalizedEmail, OtpType.FORGOT_PASSWORD);

    // Send OTP email
    try {
      await this.emailService.sendOtpEmail({
        userEmail: normalizedEmail,
        otpCode: code,
        otpType: 'forgot_password',
        expiresInMinutes: 10,
      });
    } catch (error) {
      console.error('Failed to send OTP email:', error);
      // Don't throw - OTP is still generated and stored
    }

    return {
      message: 'If the email exists, an OTP has been sent. Please check your email.',
      expiresAt,
      resendCooldown,
    };
  }

  /**
   * Verify OTP for forgot password
   */
  async verifyForgotPasswordOtp(email: string, code: string, type?: UserRole): Promise<{ verified: boolean; message: string }> {
    const normalizedEmail = this.normalizeEmail(email);

    // If type is provided, validate that user exists with that role
    if (type) {
      const user = await this.userService.findByEmailAndRole(normalizedEmail, type);
      if (!user) {
        // User doesn't exist or has different role
        const roleName = type === UserRole.CREATOR ? 'creator' : type === UserRole.FAN ? 'fan' : type === UserRole.AGENT ? 'agent' : 'user';
        throw new BadRequestException(`You are not in an existing ${roleName} records or invalid email.`);
      }
    }

    // Verify OTP
    await this.otpService.verifyOtp(normalizedEmail, code, OtpType.FORGOT_PASSWORD);

    return {
      verified: true,
      message: 'OTP verified successfully. You can now reset your password.',
    };
  }

  /**
   * Reset password using OTP
   */
  async resetPassword(
    email: string,
    otpCode: string,
    newPassword: string,
    confirmPassword: string,
    type?: UserRole,
  ): Promise<{ success: boolean; message: string }> {
    const normalizedEmail = this.normalizeEmail(email);

    // Verify passwords match
    if (newPassword !== confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    // Verify OTP first
    await this.otpService.verifyOtp(normalizedEmail, otpCode, OtpType.FORGOT_PASSWORD);

    // Find user - validate role if type is provided
    let user: User | null;
    if (type) {
      user = await this.userService.findByEmailAndRole(normalizedEmail, type);
      if (!user) {
        // User doesn't exist or has different role
        const roleName = type === UserRole.CREATOR ? 'creator' : type === UserRole.FAN ? 'fan' : type === UserRole.AGENT ? 'agent' : 'user';
        throw new BadRequestException(`You are not in an existing ${roleName} records or invalid email.`);
      }
    } else {
      user = await this.userService.findByEmail(normalizedEmail);
      if (!user) {
        throw new NotFoundException('User not found');
      }
    }

    // Check if new password is same as old password
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      throw new BadRequestException('New password must be different from your current password');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

    // Update password
    await this.userService.updatePassword(user.id, hashedPassword);

    return {
      success: true,
      message: 'Password reset successfully. You can now login with your new password.',
    };
  }
}
