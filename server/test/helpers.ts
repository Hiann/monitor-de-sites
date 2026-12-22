import { createPool, type Pool } from '../src/db/connection.ts';
import { migrate } from '../src/db/migrate.ts';

/** Abre conexão com o banco de testes (DB_NAME do ambiente) e zera as tabelas. */
export async function testPool(): Promise<Pool> {
  const pool = createPool({ connectionLimit: 2 });
  await migrate(pool, () => {});
  await pool.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const table of ['alerts', 'incidents', 'checks', 'sites']) await pool.query(`TRUNCATE TABLE ${table}`);
  await pool.query('SET FOREIGN_KEY_CHECKS = 1');
  return pool;
}
