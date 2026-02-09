import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum OtpType {
  SIGNUP = 'signup',
  FORGOT_PASSWORD = 'forgot_password',
}

@Entity({ name: 'otps' })
export class Otp {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Index()
  @Column({ type: 'text' })
  email!: string;

  @Column({ type: 'varchar', length: 6 })
  code!: string;

  @Column({
    type: 'enum',
    enum: OtpType,
    name: 'otp_type',
  })
  otpType!: OtpType;

  @Column({ type: 'timestamp', name: 'expires_at' })
  expiresAt!: Date;

  @Column({ type: 'boolean', default: false, name: 'is_used' })
  isUsed!: boolean;

  @Column({ type: 'integer', default: 0, name: 'attempts' })
  attempts!: number;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt!: Date;
}

