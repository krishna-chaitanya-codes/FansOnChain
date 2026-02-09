import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum UserRole {
  USER = 'user',
  FAN = 'fan',
  CREATOR = 'creator',
  AGENT = 'agent',
  SUB_ADMIN = 'sub_admin',
  ADMIN = 'admin',
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
}

export enum UserKycStatus {
  PENDING = 'pending',
  VERIFIED = 'verified',
  REJECTED = 'rejected',
}

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Index('users_email_unique', { unique: true })
  @Column({ type: 'text', unique: true })
  email!: string;

  @Column({ type: 'text' })
  password!: string;

  @Column({
    type: 'text',
    array: true,
    default: () => "'{}'",
    name: 'old_passwords',
  })
  oldPasswords!: string[];

  @Column({ type: 'varchar', length: 100, name: 'first_name', nullable: true })
  firstName!: string | null;

  @Column({ type: 'varchar', length: 100, name: 'last_name', nullable: true })
  lastName!: string | null;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.USER,
  })
  role!: UserRole;

  @Column({
    type: 'varchar',
    length: 50,
    name: 'referral_code',
    unique: true,
    nullable: true,
  })
  referralCode!: string | null;

  @Column({ type: 'varchar', length: 50, name: 'referred_by', nullable: true })
  referredBy!: string | null;

  @Column({ type: 'text', name: 'profile_image', nullable: true })
  profileImage!: string | null;

  @Column({
    type: 'varchar',
    length: 255,
    name: 'kyc_reference_id',
    nullable: true,
  })
  kycReferenceId!: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  bio!: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    name: 'wallet_address',
    nullable: true,
  })
  walletAddress!: string | null;

  @Column({ type: 'text', name: 'network_type', nullable: true })
  networkType!: string | null;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.INACTIVE,
  })
  status!: UserStatus;

  @Column({
    type: 'numeric',
    precision: 18,
    scale: 8,
    name: 'subscription_price',
    nullable: true,
  })
  subscriptionPrice!: string | null;

  @Column({
    type: 'numeric',
    precision: 18,
    scale: 8,
    name: 'total_money_earned',
    default: 0,
  })
  totalMoneyEarned!: string;

  @Column({
    type: 'enum',
    enum: UserKycStatus,
    name: 'kyc_status',
    default: UserKycStatus.PENDING,
  })
  kycStatus!: UserKycStatus;

  @Column({ type: 'boolean', name: 'mfa_enabled', default: false })
  mfaEnabled!: boolean;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt!: Date;

  @Column({ type: 'timestamp', name: 'last_login', nullable: true })
  lastLogin!: Date | null;

  @Column({ type: 'inet', name: 'ip_address', nullable: true })
  ipAddress!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  region!: string | null;

  @Column({ type: 'integer', name: 'login_attempts', default: 0 })
  loginAttempts!: number;

  @Column({
    type: 'timestamp',
    name: 'locked_until',
    nullable: true,
  })
  lockedUntil!: Date | null;

  @Column({ type: 'boolean', name: 'is_deleted', default: false })
  isDeleted!: boolean;

  @DeleteDateColumn({ type: 'timestamp', name: 'deleted_at', nullable: true })
  deletedAt!: Date | null;

  @Column({ type: 'integer', name: 'fan_rank', nullable: true })
  fanRank!: number | null;

  @Index('users_username_unique', { unique: true })
  @Column({ type: 'varchar', length: 100, nullable: true })
  username!: string | null;

  @Index('users_storage_id_unique', { unique: true })
  @Column({ type: 'varchar', length: 150, name: 'storage_id', nullable: true })
  storageId!: string | null;

  @Column({ type: 'boolean', name: 'terms_accepted', default: false })
  termsAccepted!: boolean;

  @Column({ type: 'integer', name: 'followers_count', default: 0 })
  followersCount!: number;

  @Column({
    type: 'varchar',
    length: 255,
    name: 'current_session_id',
    nullable: true,
  })
  currentSessionId!: string | null;

  @Column({
    type: 'timestamp',
    name: 'session_expires_at',
    nullable: true,
  })
  sessionExpiresAt!: Date | null;

  @Column({ type: 'inet', name: 'last_login_ip', nullable: true })
  lastLoginIp!: string | null;

  @Column({ type: 'varchar', length: 500, name: 'current_device_name', nullable: true })
  currentDeviceName!: string | null;

  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
  updatedAt!: Date;
}
