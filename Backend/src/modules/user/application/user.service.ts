import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { existsSync, mkdirSync, renameSync } from 'fs';
import { join, extname } from 'path';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcryptjs';
import type { Multer } from 'multer';
import {
  User,
  UserRole,
  UserStatus,
  UserKycStatus,
} from '../domain/user.entity';
import { EditProfileDto } from '../dto/edit-profile.dto';
import { UpdateWalletAddressDto } from '../dto/update-wallet-address.dto';
import { EmailService } from '../../email/application/email.service';
import { StorageService } from '../../../storage/application/storage.service';
export interface CreateUserInput {
  email: string;
  password: string;
  firstName?: string | null;
  lastName?: string | null;
  role?: UserRole;
  status?: UserStatus;
  referralCode?: string | null;
  referredBy?: string | null;
  profileImage?: string | null;
  bio?: string | null;
  walletAddress?: string | null;
  networkType?: string | null;
  subscriptionPrice?: string | null;
  region?: string | null;
  username?: string | null;
  termsAccepted?: boolean;
  kycReferenceId?: string | null;
}

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
    private readonly emailService: EmailService,
    private readonly StorageService:StorageService
  ) {}

  async createUser(input: CreateUserInput): Promise<User> {
    const nameBaseRaw = input.username ?? input.email.split('@')[0];
    const nameBase = nameBaseRaw
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 40);
    const storageId = `${nameBase}-${randomBytes(4).toString('hex')}`;
    let referredByValue: string | null = null;
    if (input.referredBy) {
      if (input.role === UserRole.CREATOR) {
        referredByValue = input.referredBy;
      } else {
        const referringUser = await this.findByReferralCode(input.referredBy);
        referredByValue = referringUser?.username ?? null;
      }
    }

    const user = this.repository.create({
      email: input.email,
      password: input.password,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
      role: input.role ?? UserRole.USER,
      status: input.status ?? UserStatus.INACTIVE,
      referralCode: input.referralCode ?? null,
      referredBy: referredByValue,
      profileImage: input.profileImage ?? null,
      bio: input.bio ?? null,
      walletAddress: input.walletAddress ?? null,
      networkType: input.networkType ?? null,
      subscriptionPrice: input.subscriptionPrice ?? null,
      region: input.region ?? null,
      username: input.username ?? null,
      storageId,
      termsAccepted: input.termsAccepted ?? false,
      kycStatus: UserKycStatus.PENDING,
      kycReferenceId: input.kycReferenceId ?? null,
      oldPasswords: [],
    }); 
    try {
      const basePath = join(process.cwd(), 'uploads', 'users', storageId);
      const imagesPath = join(basePath, 'images');
      const videosPath = join(basePath, 'videos');

      if (!existsSync(imagesPath)) {
        mkdirSync(imagesPath, { recursive: true });
      }
      if (!existsSync(videosPath)) {
        mkdirSync(videosPath, { recursive: true });
      }
    } catch (err) {
    }

    return this.repository.save(user);
  }

  findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({
      where: { email },
    });
  }

  findByEmailAndRole(email: string, role: UserRole): Promise<User | null> {
    return this.repository.findOne({
      where: { email, role },
    });
  }

  findByUsername(username: string): Promise<User | null> {
    return this.repository.findOne({
      where: { username },
    });
  }

  findById(id: string): Promise<User | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  findByReferralCode(referralCode: string): Promise<User | null> {
    return this.repository.findOne({
      where: { referralCode },
    });
  }

  findByKycReferenceId(kycReferenceId: string): Promise<User | null> {
    return this.repository.findOne({
      where: { kycReferenceId },
    });
  }

  async updateLastLogin(
    id: string,
    lastLogin: Date,
    ipAddress?: string | null,
  ): Promise<void> {
    await this.repository.update(
      { id },
      {
        lastLogin,
        ipAddress: ipAddress ?? null,
        lastLoginIp: ipAddress ?? null,
        loginAttempts: 0,
      },
    );
  }
  async setSession(
    id: string,
    sessionId: string,
    expiresAt: Date,
    deviceName?: string | null,
  ): Promise<void> {
    await this.repository.update(
      { id },
      {
        currentSessionId: sessionId,
        sessionExpiresAt: expiresAt,
        currentDeviceName: deviceName ?? null,
      },
    );
  }
  async clearSession(id: string): Promise<void> {
    await this.repository.update(
      { id },
      {
        currentSessionId: null,
        sessionExpiresAt: null,
        currentDeviceName: null,
      },
    );
  }
  async verifySession(id: string, sessionId: string): Promise<{
    isValid: boolean;
    reason?: 'expired' | 'mismatch' | 'not_found';
    deviceName?: string | null;
  }> {
    const user = await this.findById(id);
    if (!user) {
      return { isValid: false, reason: 'not_found' };
    }
    if (user.sessionExpiresAt && new Date() > user.sessionExpiresAt) {
      return { isValid: false, reason: 'expired' };
    }
    if (user.currentSessionId !== sessionId) {
      if (user.currentSessionId) {
        return { 
          isValid: false, 
          reason: 'mismatch',
          deviceName: user.currentDeviceName,
        };
      }
      return { isValid: false, reason: 'not_found' };
    }
    return { isValid: true };
  }
  async incrementLoginAttempts(id: string): Promise<void> {
    await this.repository.increment({ id }, 'loginAttempts', 1);
  }
  async resetLoginAttempts(id: string): Promise<void> {
    await this.repository.update(
      { id },
      {
        loginAttempts: 0,
      },
    );
  }
  async lockAccount(id: string, lockedUntil: Date): Promise<void> {
    await this.repository.update(
      { id },
      {
        lockedUntil,
      },
    );
  }
  async unlockAccount(id: string): Promise<void> {
    await this.repository.update(
      { id },
      {
        lockedUntil: null,
        loginAttempts: 0,
      },
    );
  }
  async updatePassword(id: string, hashedPassword: string): Promise<void> {
    const user = await this.repository.findOne({ where: { id } });
    if (!user) {
      return;
    }
    const updatedOldPasswords = Array.isArray(user.oldPasswords)
      ? [...user.oldPasswords, user.password]
      : [user.password];

    await this.repository.update(
      { id },
      {
        password: hashedPassword,
        oldPasswords: updatedOldPasswords.slice(-10),
      },
    );
  }
  async updateWalletAddress(userId: string, dto: UpdateWalletAddressDto) {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid password');
    }
    const oldWalletAddress = user.walletAddress;
    user.walletAddress = dto.walletAddress.trim();
    await this.repository.save(user);
    try {
      await this.emailService.sendWalletAddressUpdateEmail({
        userEmail: user.email,
        username: user.username || user.email.split('@')[0],
        userRole: user.role,
        oldWalletAddress: oldWalletAddress,
        newWalletAddress: user.walletAddress,
        updateDate: new Date(),
      });
    } catch (error) {
      console.error('Failed to send wallet address update email:', error);
    }
    return {
      message: 'Wallet address updated successfully',
      walletAddress: user.walletAddress,
    };
  }
  async getProfile(userId: string) {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.mapProfile(user);
  }
  async editProfile(
    userId: string,
    dto: EditProfileDto,
    profileImageFile?: Multer.File,
  ) {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (profileImageFile) {
      const storageId = `user-${user.id}`;
      const uploadResult = await this.StorageService.uploadProfileImage(
        storageId,
        profileImageFile,
      );
      user.profileImage = uploadResult.url; 
    }
    if (dto.firstName !== undefined) user.firstName = dto.firstName;
    if (dto.lastName !== undefined) user.lastName = dto.lastName;
    if (dto.bio !== undefined) user.bio = dto.bio;
    if (dto.username !== undefined) {
      const username = dto.username.trim();
      if (username && username !== user.username) {
        const existing = await this.findByUsername(username);
        if (existing && existing.id !== user.id) {
          throw new ConflictException('username already exist');
        }
        user.username = username;
      } else if (!username) {
        user.username = null;
      }
    }
    if (dto.subscriptionPrice !== undefined) {
      user.subscriptionPrice =
        dto.subscriptionPrice === null ? null : dto.subscriptionPrice.toString();
    }

    await this.repository.save(user);
    return this.mapProfile(user, false);
  }
  private mapProfile(user: User, includeWalletAddress: boolean = true) {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      bio: user.bio,
      subscriptionPrice: this.parseNumber(user.subscriptionPrice),
      username: user.username,
      walletAddress: includeWalletAddress ? user.walletAddress : null,
      kycStatus: user.kycStatus,
    };
  }

  private parseNumber(value?: string | null): number | null {
    if (value === undefined || value === null) {
      return null;
    }
    const num = Number(value);
    return Number.isNaN(num) ? null : num;
  }

  async searchCreators(query?: string) {
    const qb = this.repository
      .createQueryBuilder('user')
      .where('user.role = :role', { role: UserRole.CREATOR });
    if (query) {
      qb.andWhere(
        '(user.username ILIKE :search OR user.firstName ILIKE :search OR user.lastName ILIKE :search)',
        { search: `%${query}%` },
      );
    }
    return qb.orderBy('user.username', 'ASC').limit(50).getMany();
  }

  async findCreatorsByIds(ids: string[]): Promise<User[]> {
    if (ids.length === 0) {
      return [];
    }
    return this.repository.find({
      where: { id: In(ids) },
    });
  }

  async updateKycStatus(
    userId: string,
    status: UserKycStatus,
  ): Promise<void> {
    await this.repository.update(userId, {
      kycStatus: status,
    });
  }

  async updateKycReferenceId(
    userId: string,
    kycReferenceId: string,
  ): Promise<void> {
    await this.repository.update(userId, {
      kycReferenceId,
    });
  }
  async updateUserForReregistration(
    userId: string,
    updates: {
      password?: string;
      firstName?: string | null;
      lastName?: string | null;
      kycReferenceId?: string | null;
      username?: string | null;
      walletAddress?: string | null;
      networkType?: string | null;
      termsAccepted?: boolean;
    },
  ): Promise<User> {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (updates.password) {
      user.password = updates.password;
    }
    if (updates.firstName !== undefined) {
      user.firstName = updates.firstName;
    }
    if (updates.lastName !== undefined) {
      user.lastName = updates.lastName;
    }
    if (updates.kycReferenceId !== undefined) {
      user.kycReferenceId = updates.kycReferenceId;
    }
    if (updates.username !== undefined) {
      user.username = updates.username;
    }
    if (updates.walletAddress !== undefined) {
      user.walletAddress = updates.walletAddress;
    }
    if (updates.networkType !== undefined) {
      user.networkType = updates.networkType;
    }
    if (updates.termsAccepted !== undefined) {
      user.termsAccepted = updates.termsAccepted;
    } 
    user.kycStatus = UserKycStatus.PENDING;

    return this.repository.save(user);
  }
  async findPendingKycUsers(): Promise<User[]> {
    return this.repository.find({
      where: { kycStatus: UserKycStatus.PENDING },
      order: { createdAt: 'ASC' },
    });
  }
  async findByKycReference(reference: string): Promise<User | null> {
    const userId = reference.startsWith('KYC_USER_')
      ? reference.replace('KYC_USER_', '')
      : reference;

    return this.findById(userId);
  }
}
