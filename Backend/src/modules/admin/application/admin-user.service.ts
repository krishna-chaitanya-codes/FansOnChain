import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Brackets } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole, UserStatus, UserKycStatus } from '../../user/domain/user.entity';
import { CreateSubAdminDto } from '../dto/create-sub-admin.dto';
import { UpdateSubAdminStatusDto } from '../dto/update-sub-admin-status.dto';
import { UserFilterDto, UserFilterRole, UserFilterStatus } from '../dto/user-filter.dto';
import { UpdateUserStatusDto } from '../dto/update-user-status.dto';

@Injectable()
export class AdminUserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /**
   * Create a new sub-admin
   * Only ADMIN can create sub-admins
   */
  async createSubAdmin(dto: CreateSubAdminDto): Promise<{
    message: string;
    user: Partial<User>;
  }> {
    // Check if email already exists
    const existingUser = await this.userRepo.findOne({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Check if username already exists (if provided)
    if (dto.username) {
      const existingUsername = await this.userRepo.findOne({
        where: { username: dto.username },
      });

      if (existingUsername) {
        throw new ConflictException('Username already taken');
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Generate username if not provided
    const username = dto.username || `subadmin_${Date.now()}`;

    // Create sub-admin user
    const subAdmin = this.userRepo.create({
      email: dto.email,
      password: hashedPassword,
      firstName: dto.firstName,
      lastName: dto.lastName,
      username: username,
      role: UserRole.SUB_ADMIN,
      status: UserStatus.ACTIVE,
      kycStatus: UserKycStatus.VERIFIED,
      termsAccepted: true,
      mfaEnabled: false,
      isDeleted: false,
      loginAttempts: 0,
      followersCount: 0,
      totalMoneyEarned: '0',
    });

    const savedUser = await this.userRepo.save(subAdmin);

    return {
      message: 'Sub-admin created successfully',
      user: {
        id: savedUser.id,
        email: savedUser.email,
        firstName: savedUser.firstName,
        lastName: savedUser.lastName,
        username: savedUser.username,
        role: savedUser.role,
        status: savedUser.status,
        createdAt: savedUser.createdAt,
      },
    };
  }

  /**
   * Get all sub-admins
   */
  async getAllSubAdmins(): Promise<Partial<User>[]> {
    const subAdmins = await this.userRepo.find({
      where: { role: UserRole.SUB_ADMIN, isDeleted: false },
      order: { createdAt: 'DESC' },
    });

    return subAdmins.map((user) => ({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      role: user.role,
      status: user.status,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }));
  }

  /**
   * Get sub-admin by ID
   */
  async getSubAdminById(id: string): Promise<Partial<User>> {
    const subAdmin = await this.userRepo.findOne({
      where: { id, role: UserRole.SUB_ADMIN, isDeleted: false },
    });

    if (!subAdmin) {
      throw new NotFoundException('Sub-admin not found');
    }

    return {
      id: subAdmin.id,
      email: subAdmin.email,
      firstName: subAdmin.firstName,
      lastName: subAdmin.lastName,
      username: subAdmin.username,
      role: subAdmin.role,
      status: subAdmin.status,
      lastLogin: subAdmin.lastLogin,
      createdAt: subAdmin.createdAt,
      updatedAt: subAdmin.updatedAt,
    };
  }

  /**
   * Update sub-admin status (activate/suspend)
   */
  async updateSubAdminStatus(
    id: string,
    dto: UpdateSubAdminStatusDto,
  ): Promise<{ message: string; user: Partial<User> }> {
    const subAdmin = await this.userRepo.findOne({
      where: { id, role: UserRole.SUB_ADMIN, isDeleted: false },
    });

    if (!subAdmin) {
      throw new NotFoundException('Sub-admin not found');
    }

    subAdmin.status = dto.status;
    const updatedUser = await this.userRepo.save(subAdmin);

    return {
      message: `Sub-admin ${dto.status === UserStatus.ACTIVE ? 'activated' : 'suspended'} successfully`,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        username: updatedUser.username,
        role: updatedUser.role,
        status: updatedUser.status,
      },
    };
  }

  /**
   * Delete sub-admin (soft delete)
   */
  async deleteSubAdmin(id: string): Promise<{ message: string }> {
    const subAdmin = await this.userRepo.findOne({
      where: { id, role: UserRole.SUB_ADMIN, isDeleted: false },
    });

    if (!subAdmin) {
      throw new NotFoundException('Sub-admin not found');
    }

    // Soft delete
    subAdmin.isDeleted = true;
    subAdmin.deletedAt = new Date();
    subAdmin.status = UserStatus.INACTIVE;
    await this.userRepo.save(subAdmin);

    return {
      message: 'Sub-admin deleted successfully',
    };
  }

  /**
   * Get all admins (for super admin view)
   */
  async getAllAdmins(): Promise<Partial<User>[]> {
    const admins = await this.userRepo.find({
      where: { role: In([UserRole.ADMIN, UserRole.SUB_ADMIN]), isDeleted: false },
      order: { role: 'ASC', createdAt: 'DESC' },
    });

    return admins.map((user) => ({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      role: user.role,
      status: user.status,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }));
  }

  // ==========================================
  // USER MANAGEMENT (fans, creators, agents)
  // ==========================================

  /**
   * Get all users with filters
   * 
   * Filters:
   * - role dropdown: all, fans, creators, agents
   * - status dropdown: all, active, inactive, suspended
   * - search: by referral code, username, full name
   * 
   * Response: userId, username, firstName, lastName, role, profileImage, status
   */
  async getAllUsers(filters: UserFilterDto): Promise<{
    items: Array<{
      userId: string;
      username: string | null;
      firstName: string | null;
      lastName: string | null;
      role: UserRole;
      profileImage: string | null;
      status: UserStatus;
    }>;
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const { role, status, search, page = 1, pageSize = 20 } = filters;

    // Build query
    const queryBuilder = this.userRepo
      .createQueryBuilder('user')
      .where('user.isDeleted = :isDeleted', { isDeleted: false });

    // Exclude admin and sub_admin from user management list
    queryBuilder.andWhere('user.role NOT IN (:...excludedRoles)', {
      excludedRoles: [UserRole.ADMIN, UserRole.SUB_ADMIN],
    });

    // Filter by role (if not 'all')
    if (role && role !== UserFilterRole.ALL) {
      const roleMapping: Record<string, UserRole> = {
        [UserFilterRole.FAN]: UserRole.FAN,
        [UserFilterRole.CREATOR]: UserRole.CREATOR,
        [UserFilterRole.AGENT]: UserRole.AGENT,
      };
      
      if (roleMapping[role]) {
        queryBuilder.andWhere('user.role = :role', { role: roleMapping[role] });
      }
    }

    // Filter by status (if not 'all')
    if (status && status !== UserFilterStatus.ALL) {
      const statusMapping: Record<string, UserStatus> = {
        [UserFilterStatus.ACTIVE]: UserStatus.ACTIVE,
        [UserFilterStatus.INACTIVE]: UserStatus.INACTIVE,
        [UserFilterStatus.SUSPENDED]: UserStatus.SUSPENDED,
      };
      
      if (statusMapping[status]) {
        queryBuilder.andWhere('user.status = :status', { status: statusMapping[status] });
      }
    }

    // Search by referral code, username, or full name
    if (search && search.trim()) {
      const searchTerm = `%${search.trim().toLowerCase()}%`;
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('LOWER(user.referralCode) LIKE :search', { search: searchTerm })
            .orWhere('LOWER(user.username) LIKE :search', { search: searchTerm })
            .orWhere('LOWER(user.firstName) LIKE :search', { search: searchTerm })
            .orWhere('LOWER(user.lastName) LIKE :search', { search: searchTerm })
            .orWhere("LOWER(CONCAT(user.firstName, ' ', user.lastName)) LIKE :search", { search: searchTerm });
        }),
      );
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    const skip = (page - 1) * pageSize;
    queryBuilder
      .orderBy('user.createdAt', 'DESC')
      .skip(skip)
      .take(pageSize);

    // Execute query
    const users = await queryBuilder.getMany();

    // Map to response format
    const items = users.map((user) => ({
      userId: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      profileImage: user.profileImage,
      status: user.status,
    }));

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  /**
   * Update user status (suspend/ban/activate)
   * 
   * Allows admin to change user status to:
   * - active: User can access the platform
   * - inactive: User account is inactive
   * - suspended: User is banned/suspended from the platform
   */
  async updateUserStatus(
    userId: string,
    dto: UpdateUserStatusDto,
  ): Promise<{
    message: string;
    user: {
      userId: string;
      username: string | null;
      firstName: string | null;
      lastName: string | null;
      role: UserRole;
      profileImage: string | null;
      status: UserStatus;
    };
  }> {
    // Find the user
    const user = await this.userRepo.findOne({
      where: { id: userId, isDeleted: false },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Prevent modifying admin or sub-admin accounts through this endpoint
    if (user.role === UserRole.ADMIN || user.role === UserRole.SUB_ADMIN) {
      throw new BadRequestException(
        'Cannot modify admin accounts through this endpoint. Use sub-admin management instead.',
      );
    }

    // Update status
    const previousStatus = user.status;
    user.status = dto.status;
    const updatedUser = await this.userRepo.save(user);

    // Generate appropriate message
    let message: string;
    switch (dto.status) {
      case UserStatus.ACTIVE:
        message = `User ${user.username || user.id} has been activated`;
        break;
      case UserStatus.INACTIVE:
        message = `User ${user.username || user.id} has been deactivated`;
        break;
      case UserStatus.SUSPENDED:
        message = `User ${user.username || user.id} has been suspended`;
        break;
      default:
        message = `User status updated from ${previousStatus} to ${dto.status}`;
    }

    return {
      message,
      user: {
        userId: updatedUser.id,
        username: updatedUser.username,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        role: updatedUser.role,
        profileImage: updatedUser.profileImage,
        status: updatedUser.status,
      },
    };
  }

  /**
   * Get a single user by ID
   */
  async getUserById(userId: string): Promise<{
    userId: string;
    username: string | null;
    firstName: string | null;
    lastName: string | null;
    role: UserRole;
    profileImage: string | null;
    status: UserStatus;
    email: string;
    referralCode: string | null;
    kycStatus: UserKycStatus;
    createdAt: Date;
    lastLogin: Date | null;
  }> {
    const user = await this.userRepo.findOne({
      where: { id: userId, isDeleted: false },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Prevent viewing admin or sub-admin through this endpoint
    if (user.role === UserRole.ADMIN || user.role === UserRole.SUB_ADMIN) {
      throw new BadRequestException(
        'Cannot view admin accounts through this endpoint',
      );
    }

    return {
      userId: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      profileImage: user.profileImage,
      status: user.status,
      email: user.email,
      referralCode: user.referralCode,
      kycStatus: user.kycStatus,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin,
    };
  }
}

