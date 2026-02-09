import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  JoinColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../user/domain/user.entity';
import { Content } from '../../content/domain/content.entity';
import { Subscription } from '../../subscription/domain/subscription.entity';
import { SubscriptionTier } from '../../subscription/domain/subscription-tier.entity';

export enum TransactionType {
  SUBSCRIPTION = 'subscription',
  PPV = 'ppv',
  TIP = 'tip',
  REFUND = 'refund',
}

export enum ChainNetwork {
  SOLANA = 'solana',
  ETHEREUM = 'ethereum',
  POLYGON = 'polygon',
  BSC = 'bsc',
}

export enum TransactionStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUCCESS = 'success',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

// Interface for payment split entries stored in JSONB
export interface PaymentSplit {
  recipientId: string | null;      // User/Agent ID (null for platform)
  recipientType: 'creator' | 'agent' | 'platform';
  amountCrypto: string;
  amountUsd: string | null;
  walletAddress: string;
  txHash: string | null;           // Individual blockchain tx hash (if separate)
  percentage: number;              // e.g., 80, 10, 10
  agentRelationshipId?: string;    // For agent splits - FK reference
}

@Entity({ name: 'transactions' })
@Index('transactions_from_to', ['fromId', 'toId'])
export class Transaction {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  // ===== PAYER (who initiated the payment) =====
  @Index()
  @Column({ type: 'bigint', name: 'from_id' })
  fromId!: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'from_id' })
  fromUser!: User;

  // ===== PRIMARY RECIPIENT (Creator - for easy querying) =====
  @Index()
  @Column({ type: 'bigint', name: 'to_id' })
  toId!: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'to_id' })
  toUser!: User;

  // ===== TRANSACTION TYPE & STATUS =====
  @Column({
    type: 'enum',
    enum: TransactionType,
    name: 'transaction_type',
  })
  transactionType!: TransactionType;

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING,
  })
  status!: TransactionStatus;

  // ===== TOTAL AMOUNT (full payment from fan) =====
  @Column({
    type: 'numeric',
    precision: 18,
    scale: 8,
    name: 'total_amount_crypto',
  })
  totalAmountCrypto!: string;

  @Column({
    type: 'numeric',
    precision: 18,
    scale: 2,
    name: 'total_amount_usd',
    nullable: true,
  })
  totalAmountUsd!: string | null;

  @Column({ type: 'varchar', length: 20, name: 'crypto_symbol' })
  cryptoSymbol!: string;

  // ===== PAYMENT SPLITS (JSONB - stores all recipients) =====
  @Column({ type: 'jsonb', name: 'payment_splits', nullable: true })
  paymentSplits!: PaymentSplit[] | null;

  // ===== BLOCKCHAIN DETAILS =====
  @Column({
    type: 'enum',
    enum: ChainNetwork,
    name: 'chain_network',
  })
  chainNetwork!: ChainNetwork;

  @Index('transactions_tx_hash_unique', { unique: true })
  @Column({ type: 'varchar', length: 255, name: 'tx_hash' })
  txHash!: string;

  @Column({ type: 'varchar', length: 255, name: 'from_wallet' })
  fromWallet!: string;

  @Column({ type: 'integer', default: 0 })
  confirmations!: number;

  @Column({
    type: 'numeric',
    precision: 18,
    scale: 8,
    name: 'gas_fee',
    nullable: true,
  })
  gasFee!: string | null;

  // ===== CONTENT REFERENCE (for PPV, TIP) =====
  @Index()
  @Column({ type: 'bigint', name: 'referenced_content_id', nullable: true })
  referencedContentId!: string | null;

  @ManyToOne(() => Content, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'referenced_content_id' })
  referencedContent!: Content | null;

  // ===== SUBSCRIPTION REFERENCE =====
  @Index()
  @Column({ type: 'bigint', name: 'subscription_id', nullable: true })
  subscriptionId!: string | null;

  @ManyToOne(() => Subscription, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'subscription_id' })
  subscription!: Subscription | null;

  // ===== TIER REFERENCE =====
  @Index()
  @Column({ type: 'bigint', name: 'tier_id', nullable: true })
  tierId!: string | null;

  @ManyToOne(() => SubscriptionTier, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'tier_id' })
  tier!: SubscriptionTier | null;

  // ===== ADMIN MANAGEMENT FIELDS =====
  @Column({ type: 'text', name: 'admin_notes', nullable: true })
  adminNotes!: string | null;

  @Column({ type: 'bigint', name: 'resolved_by_admin_id', nullable: true })
  resolvedByAdminId!: string | null;

  @Column({ type: 'timestamptz', name: 'resolved_at', nullable: true })
  resolvedAt!: Date | null;

  @Column({ type: 'varchar', length: 100, name: 'resolution_type', nullable: true })
  resolutionType!: string | null;

  @Column({ type: 'text', name: 'failure_reason', nullable: true })
  failureReason!: string | null;

  @Column({ type: 'integer', name: 'retry_count', default: 0 })
  retryCount!: number;

  @Column({ type: 'timestamptz', name: 'last_retry_at', nullable: true })
  lastRetryAt!: Date | null;

  @Column({ type: 'bigint', name: 'refunded_by_admin_id', nullable: true })
  refundedByAdminId!: string | null;

  @Column({ type: 'timestamptz', name: 'refunded_at', nullable: true })
  refundedAt!: Date | null;

  @Column({ type: 'text', name: 'refund_reason', nullable: true })
  refundReason!: string | null;

  // ===== TIMESTAMPS =====
  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt!: Date;
}
