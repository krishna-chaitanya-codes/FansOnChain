import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity({ name: 'user_likes' })
export class UserLike {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: number;

  @Column({ type: 'boolean', name: 'like_status' })
  likeStatus!: boolean;

  @Column({ type: 'bigint', name: 'user_id' })
  userId!: number;

  @Column({ type: 'bigint', name: 'content_id' })
  contentId!: number;

  @Column({ type: 'text', name: 'target_type' })
  targetType!: 'content' | 'comment';

  @CreateDateColumn({ type: 'timestamp', name: 'created_at' })
  createdAt!: Date;
}
