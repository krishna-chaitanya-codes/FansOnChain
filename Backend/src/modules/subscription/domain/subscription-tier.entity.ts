import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../user/domain/user.entity';

export enum SubscriptionBillingCycle {
  WEEKLY = 'weekly',
  MONTHLY = 'monthly',
  YEARLY = 'yearly',
}

@Entity({ name: 'subscription_tiers' })
export class SubscriptionTier {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'bigint', name: 'creator_user_id', nullable: true })
  creatorUserId!: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'creator_user_id' })
  user!: User | null;

  @Column({ type: 'varchar', length: 100, name: 'name' })
  name!: string;

  @Column({
    type: 'double precision',
    name: 'price_usd',
    nullable: false,
  })
  priceUsd!: number;

  @Column({
    type: 'enum',
    enum: SubscriptionBillingCycle,
    name: 'billing_cycle',
    default: SubscriptionBillingCycle.MONTHLY,
  })
  billingCycle!: SubscriptionBillingCycle;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;
}

