import { createPool } from '../src/db/connection.ts';
import { migrate } from '../src/db/migrate.ts';

const exemplos = [
  ['GitHub', 'https://github.com', 60],
  ['Google', 'https://www.google.com', 60],
  ['Site inexistente (para testar alerta)', 'https://este-site-nao-existe-123.com.br', 60],
] as const;

const pool = createPool();
await migrate(pool);
for (const [name, url, interval] of exemplos) {
  await pool.execute('INSERT IGNORE INTO sites (name, url, interval_seconds) VALUES (?, ?, ?)', [name, url, interval]);
}
console.log('Sites de exemplo cadastrados.');
await pool.end();
