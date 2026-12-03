import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { Product, StockMovement, User } from './entities';
import { Initial1730000000000 } from './migrations/1730000000000-initial';
export const options: DataSourceOptions = {
  type: 'postgres', host: process.env.DB_HOST ?? 'localhost', port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.POSTGRES_USER, password: process.env.POSTGRES_PASSWORD, database: process.env.POSTGRES_DB,
  entities: [Product, StockMovement, User], migrations: [Initial1730000000000], synchronize: false,
};
export default new DataSource(options);
