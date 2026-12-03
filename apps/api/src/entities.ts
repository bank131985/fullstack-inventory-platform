import { Column, Entity, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';
export type Role = 'admin' | 'viewer';
@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ unique: true }) email!: string;
  @Column({ name: 'password_hash' }) passwordHash!: string;
  @Column({ type: 'varchar' }) role!: Role;
}
@Entity('products')
export class Product {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ unique: true }) sku!: string;
  @Column() name!: string;
  @Column({ type: 'integer', default: 0 }) stock!: number;
  @Column({ name: 'reorder_level', type: 'integer', default: 5 }) reorderLevel!: number;
}
@Entity('stock_movements')
@Index(['productId', 'id'])
export class StockMovement {
  @PrimaryGeneratedColumn() id!: number;
  @Column({ name: 'product_id', type: 'integer' }) productId!: number;
  @Column({ name: 'actor_id', type: 'integer' }) actorId!: number;
  @Column({ name: 'request_id', type: 'uuid', unique: true }) requestId!: string;
  @Column({ type: 'varchar' }) direction!: 'IN' | 'OUT';
  @Column({ type: 'integer' }) quantity!: number;
  @Column({ type: 'varchar', length: 200 }) reason!: string;
  @Column({ name: 'balance_after', type: 'integer' }) balanceAfter!: number;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
}
