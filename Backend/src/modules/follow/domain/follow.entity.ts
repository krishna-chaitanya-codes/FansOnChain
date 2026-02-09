import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity({ name: 'follows' })
@Index('follows_follower_creator_unique', ['followerId', 'creatorId'], { unique: true })
export class Follow {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: number;

  @Index()
  @Column({ type: 'bigint', name: 'follower_id' })
  followerId!: number;

  @Index()
  @Column({ type: 'bigint', name: 'creator_id' })
  creatorId!: number;

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt!: Date;
}

