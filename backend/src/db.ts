import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

/**
 * Conexão Postgres via DATABASE_URL.
 * Em produção, DATABASE_URL vem de variável de ambiente da hospedagem,
 * nunca de arquivo versionado. Para desenvolvimento local com Turso/SQLite,
 * veja docs/alternativa-sqlite.md — o schema SQL em drizzle/ é portável.
 */
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL não definida. Copie .env.example para .env e preencha.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

export const db = drizzle(pool, { schema });
export { pool };
