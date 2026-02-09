import { registerAs } from '@nestjs/config';
require('dotenv').config({path: './.env'});

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  synchronize: boolean;
  logging: boolean;
  ssl: boolean;
}


export default registerAs<DatabaseConfig>('database', () => ({
  host: process.env.DB_HOST!,
  port: Number.parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USERNAME!,
  password: process.env.DB_PASSWORD!,
  database: process.env.DB_DATABASE!,
  synchronize: (process.env.DB_SYNCHRONIZE ?? 'true') === 'true',
  logging: (process.env.DB_LOGGING ?? 'false') === 'true',
  ssl: (process.env.DB_SSL ?? 'false') === 'true',
}));
