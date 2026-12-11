import { readFileSync, readdirSync } from 'node:fs';
import { Pool } from 'pg';
/** Aplica backend/drizzle/*.sql em ordem. Rode: bun src/migrate.ts */
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const dir = new URL('../drizzle', import.meta.url).pathname;
for (const f of readdirSync(dir).filter(x => x.endsWith('.sql')).sort()) {
  console.log('Aplicando', f);
  await pool.query(readFileSync(`${dir}/${f}`, 'utf8'));
}
console.log('Migrações aplicadas.');
await pool.end();
