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

export enum RelationshipStatus {
  PENDING = 'pending', // Creator signed up or requested, waiting for agent action
  ACTIVE = 'active', // Agent set terms, relationship is active
  EXPIRED = 'expired', // Lock period completed
}

export enum RelationshipType {
  REFERRAL = 'referral', // Creator signed up via agent's referral link
  REQUEST = 'request', // Creator manually requested to join agent
}

@Entity({ name: 'agent_creator_relationship' })
@Index('agent_creator_relationship_creator_unique', ['creatorId'], {
  unique: true,
  where: '"status" = \'active\'',
})
export class AgentCreatorRelationship {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Index()
  @Column({ type: 'bigint', name: 'agent_id' })
  agentId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'agent_id' })
  agent!: User;

  @Index()
  @Column({ type: 'bigint', name: 'creator_id' })
  creatorId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'creator_id' })
  creator!: User;

  @Column({
    type: 'enum',
    enum: RelationshipType,
    name: 'relationship_type',
  })
  relationshipType!: RelationshipType;

  @Column({
    type: 'enum',
    enum: RelationshipStatus,
    default: RelationshipStatus.PENDING,
  })
  status!: RelationshipStatus;

  @Column({
    type: 'numeric',
    precision: 5,
    scale: 2,
    name: 'commission_percent',
    nullable: true,
  })
  commissionPercent!: string | null;

  @Column({
    type: 'integer',
    name: 'lock_period_months',
    nullable: true,
  })
  lockPeriodMonths!: number | null;

  @Column({
    type: 'numeric',
    precision: 5,
    scale: 2,
    name: 'proposed_commission_percent',
    nullable: true,
  })
  proposedCommissionPercent!: string | null;

  @Column({
    type: 'integer',
    name: 'proposed_lock_period_months',
    nullable: true,
  })
  proposedLockPeriodMonths!: number | null;

  @Column({
    type: 'timestamp',
    name: 'valid_until',
    nullable: true,
  })
  validUntil!: Date | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt!: Date;
}


