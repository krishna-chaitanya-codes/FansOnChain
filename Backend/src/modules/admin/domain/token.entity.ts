import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity({ name: 'tokens' })
@Index('tokens_symbol_unique', ['symbol'], { unique: true })
export class Token {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id!: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  symbol!: string; // SOL, USDT, USDC, etc.

  @Column({ type: 'varchar', length: 100 })
  name!: string; // "SOL Native", "USDT SPL Token", "USDC SPL Token"

  @Column({ type: 'varchar', length: 255 })
  address!: string; // Token contract address

  @Column({ type: 'varchar', length: 20, default: 'solana' })
  chain!: string; // solana, ethereum, polygon, bsc

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean; // Whether token is available for payments

  @Column({ type: 'integer', default: 8, name: 'decimals' })
  decimals!: number; // Token decimals (usually 8 for SOL, 6-9 for others)

  @Column({ type: 'varchar', length: 500, nullable: true })
  description!: string | null; // Optional description

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'icon_url' })
  iconUrl!: string | null; // Optional icon URL

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt!: Date;
}




