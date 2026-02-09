import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

@Entity({ name: 'comments' })
export class Comment {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: number;

  @Column({ type: 'bigint', name: 'content_id' })
  contentId!: number;

  @Column({ type: 'bigint', name: 'user_id' })
  userId!: number;

  @Column({ type: 'text', name: 'comment_for' })
  commentFor!: string; // content, livestream, image, video

  @Column({ type: 'text', name: 'comment_text' })
  commentText!: string;

  @Column({ type: 'bigint', name: 'parent_comment_id', nullable: true })
  parentCommentId?: number;

  @Column({ type: 'integer', name: 'likes_count', default: 0 })
  likesCount!: number;

  @Column({ type: 'boolean', name: 'is_deleted', default: false })
  isDeleted!: boolean;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;
}
