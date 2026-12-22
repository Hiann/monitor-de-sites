import mysql from 'mysql2/promise';
import { config } from '../config.ts';

export type Pool = mysql.Pool;

export function createPool(overrides: Partial<mysql.PoolOptions> = {}): Pool {
  const pool = mysql.createPool({
    ...config.db,
    // Todas as datas são gravadas e lidas em UTC.
    timezone: 'Z',
    connectionLimit: 10,
    waitForConnections: true,
    decimalNumbers: true,
    ...overrides,
  });
  // Garante que CURRENT_TIMESTAMP e NOW() também usem UTC, seja qual for o fuso do servidor MySQL.
  pool.pool.on('connection', (conn) => {
    conn.query("SET time_zone = '+00:00'");
  });
  return pool;
}
