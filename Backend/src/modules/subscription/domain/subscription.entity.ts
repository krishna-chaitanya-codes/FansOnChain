import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity({ name: 'subscriptions' })
export class Subscription {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: number;

  @Column({ type: 'bigint', name: 'subscriber_user_id' })
  subscriberUserId!: number;

  @Column({ type: 'bigint', name: 'creator_user_id' })
  creatorUserId!: number;

  @Column({ type: 'bigint', name: 'tier_id', nullable: true })
  tierId!: number | null;

  @Column({ type: 'text' })
  status!: 'active' | 'cancelled' | 'expired' | 'pending' | 'inactive';

  @Column({ type: 'timestamp', name: 'start_date' })
  startDate!: Date;

  @Column({ type: 'timestamp', name: 'end_date', nullable: true })
  endDate!: Date | null;

  @Column({ type: 'numeric', precision: 18, scale: 2, name: 'amount_in_usd', nullable: true })
  amountInUsd!: number | null;

  @Column({ type: 'text', name: 'tx_hash', nullable: true })
  txHash!: string;

  @Column({ type: 'boolean', name: 'auto_renew', default: false })
  autoRenew!: boolean;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt!: Date;
}
