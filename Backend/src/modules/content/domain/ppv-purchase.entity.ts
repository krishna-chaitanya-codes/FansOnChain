import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity({ name: 'ppv_purchases' })
@Index('ppv_purchases_user_content_unique', ['userId', 'contentId'], { unique: true })
export class PpvPurchase {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: number;

  @Index()
  @Column({ type: 'bigint', name: 'user_id' })
  userId!: number;

  @Index()
  @Column({ type: 'bigint', name: 'content_id' })
  contentId!: string;

  @Column({ type: 'numeric', precision: 18, scale: 8, name: 'amount_crypto', nullable: true })
  amountCrypto!: string | null;

  @Column({ type: 'numeric', precision: 18, scale: 2, name: 'amount_in_usd', nullable: true })
  amountInUsd!: string | null;

  @Column({ type: 'varchar', length: 10, nullable: true })
  currency!: string | null;

  @Column({ type: 'text', name: 'tx_hash', nullable: true })
  txHash!: string | null;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt!: Date;
}

