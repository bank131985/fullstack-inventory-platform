import { MigrationInterface, QueryRunner } from 'typeorm';
export class Initial1730000000000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query(`CREATE TABLE users (id serial PRIMARY KEY, email varchar NOT NULL UNIQUE, password_hash varchar NOT NULL, role varchar NOT NULL CHECK(role IN ('admin','viewer')))`);
    await q.query(`CREATE TABLE products (id serial PRIMARY KEY, sku varchar NOT NULL UNIQUE, name varchar NOT NULL, stock integer NOT NULL DEFAULT 0 CHECK(stock>=0), reorder_level integer NOT NULL DEFAULT 5 CHECK(reorder_level>=0))`);
    await q.query(`CREATE TABLE stock_movements (id serial PRIMARY KEY, product_id integer NOT NULL REFERENCES products(id), actor_id integer NOT NULL REFERENCES users(id), request_id uuid NOT NULL UNIQUE, direction varchar NOT NULL CHECK(direction IN ('IN','OUT')), quantity integer NOT NULL CHECK(quantity>0), reason varchar(200) NOT NULL, balance_after integer NOT NULL CHECK(balance_after>=0), created_at timestamptz NOT NULL DEFAULT now())`);
    await q.query('CREATE INDEX movement_product_id_idx ON stock_movements(product_id,id DESC)');
  }
  async down(q: QueryRunner) { await q.query('DROP TABLE stock_movements'); await q.query('DROP TABLE products'); await q.query('DROP TABLE users'); }
}
