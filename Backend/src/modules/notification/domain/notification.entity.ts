import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity({ name: 'notifications' })
export class Notification {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: number;

  @Column({ type: 'bigint', name: 'reciverd_frm_us' })
  reciverdFrmUs!: number;

  @Column({ type: 'text', name: 'link_to', nullable: true })
  linkTo?: string;

  @Column({ type: 'bigint', name: 'creator_user_id', nullable: true })
  creatorUserId?: number;

  @Column({ type: 'varchar', length: 100, name: 'notification_type' })
  notificationType!: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  message?: string;

  @Column({ type: 'boolean', name: 'is_reached', default: false })
  isReached!: boolean;

  @Column({ type: 'boolean', name: 'is_read', default: false })
  isRead!: boolean;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;
}
