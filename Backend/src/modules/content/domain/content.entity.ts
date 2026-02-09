import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../user/domain/user.entity';

export enum ContentFileType {
  VIDEO = 'video',
  IMAGE = 'image',
  AUDIO = 'audio',
  TEXT = 'text',
}

export enum ContentVisibility {
  PUBLIC = 'public',
  SUBSCRIBERS = 'subscribers',
  PPV = 'ppv',
}

export enum ContentModerationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

@Entity({ name: 'content' })
@Index('content_user_title_unique', ['userId', 'title'], { unique: true })
export class Content {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Index()
  @Column({ type: 'bigint', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'text', name: 'media_url' })
  mediaUrl!: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({
    type: 'enum',
    enum: ContentFileType,
    name: 'file_type',
  })
  fileType!: ContentFileType;

  @Column({ type: 'varchar', length: 100, nullable: true })
  category!: string | null;

  @Column({
    type: 'enum',
    enum: ContentVisibility,
    name: 'visibility_for',
    default: ContentVisibility.PUBLIC,
  })
  visibilityFor!: ContentVisibility;

  @Column({
    type: 'numeric',
    precision: 18,
    scale: 8,
    name: 'price_crypto',
    nullable: true,
  })
  priceCrypto!: string | null;

  @Column({
    type: 'numeric',
    precision: 18,
    scale: 2,
    name: 'price_in_usd',
    nullable: true,
  })
  priceInUsd!: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  currency!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  tags!: string[] | Record<string, unknown> | null;

  @Column({
    type: 'enum',
    enum: ContentModerationStatus,
    name: 'moderation_status',
    default: ContentModerationStatus.PENDING,
  })
  moderationStatus!: ContentModerationStatus;

  @Column({ type: 'integer', name: 'views_count', default: 0 })
  viewsCount!: number;

  @Column({ type: 'integer', name: 'view_time_total_sec', default: 0 })
  viewTimeTotalSec!: number;

  @Column({ type: 'integer', name: 'likes_count', default: 0 })
  likesCount!: number;

  @Column({ type: 'integer', name: 'comment_count', default: 0 })
  commentCount!: number;

  @Column({ type: 'integer', name: 'shares_count', default: 0 })
  sharesCount!: number;

  @Column({ type: 'numeric', precision: 3, scale: 2, default: 0 })
  rating!: number;

  @Column({
    type: 'numeric',
    precision: 18,
    scale: 8,
    name: 'tips_total',
    default: 0,
  })
  tipsTotal!: string;

  @Column({ type: 'boolean', name: 'is_draft', default: false })
  isDraft!: boolean;

  @Column({ type: 'bigint', name: 'tier_id', nullable: true })
  tierId!: number | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt!: Date;
}

