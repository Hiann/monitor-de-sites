import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import type { Pool } from './connection.ts';
import type { AlertRecord, Check, CheckResult, Incident, RecentCheck, Site, SiteWithSummary } from '../types.ts';

export interface SiteInput {
  name: string;
  url: string;
  interval_seconds: number;
  paused?: boolean;
}

const SITE_COLUMNS = `id, name, url, interval_seconds, status, consecutive_failures, last_checked_at,
  last_response_ms, last_status_code, last_error, paused, created_at`;

function toSite(row: RowDataPacket): Site {
  return { ...(row as Site), paused: Boolean(row.paused) };
}

export function createRepository(pool: Pool) {
  async function getSite(id: number): Promise<Site | undefined> {
    const [rows] = await pool.query<RowDataPacket[]>(`SELECT ${SITE_COLUMNS} FROM sites WHERE id = ?`, [id]);
    return rows[0] ? toSite(rows[0]) : undefined;
  }

  return {
    getSite,

    async listSites(): Promise<SiteWithSummary[]> {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT s.id, s.name, s.url, s.interval_seconds, s.status, s.consecutive_failures, s.last_checked_at,
                s.last_response_ms, s.last_status_code, s.last_error, s.paused, s.created_at,
                r.uptime_24h, r.uptime_7d, r.media_resposta_24h AS avg_response_24h, r.incidentes_7d AS incidents_7d
         FROM sites s JOIN vw_sites_resumo r ON r.site_id = s.id
         ORDER BY s.name`,
      );
      // Últimas 30 verificações de cada site, para a barra de status e o minigráfico.
      const [recentRows] = await pool.query<RowDataPacket[]>(
        `SELECT site_id, ok, response_ms, checked_at FROM (
           SELECT site_id, ok, response_ms, checked_at,
                  ROW_NUMBER() OVER (PARTITION BY site_id ORDER BY checked_at DESC) AS posicao
           FROM checks WHERE checked_at >= UTC_TIMESTAMP(3) - INTERVAL 1 DAY
         ) ultimas
         WHERE posicao <= 30
         ORDER BY site_id, checked_at`,
      );
      const recent = new Map<number, RecentCheck[]>();
      for (const r of recentRows) {
        const list = recent.get(r.site_id) ?? [];
        list.push({ ok: Boolean(r.ok), response_ms: r.response_ms, checked_at: r.checked_at });
        recent.set(r.site_id, list);
      }
      return rows.map(
        (row) =>
          ({
            ...toSite(row),
            incidents_7d: Number(row.incidents_7d),
            recent: recent.get(row.id) ?? [],
          }) as SiteWithSummary,
      );
    },

    async createSite(input: SiteInput): Promise<Site> {
      const [result] = await pool.execute<ResultSetHeader>(
        'INSERT INTO sites (name, url, interval_seconds, paused) VALUES (?, ?, ?, ?)',
        [input.name, input.url, input.interval_seconds, input.paused ? 1 : 0],
      );
      return (await getSite(result.insertId))!;
    },

    async updateSite(id: number, input: SiteInput): Promise<Site | undefined> {
      await pool.execute('UPDATE sites SET name = ?, url = ?, interval_seconds = ?, paused = ? WHERE id = ?', [
        input.name,
        input.url,
        input.interval_seconds,
        input.paused ? 1 : 0,
        id,
      ]);
      return getSite(id);
    },

    async deleteSite(id: number): Promise<boolean> {
      const [result] = await pool.execute<ResultSetHeader>('DELETE FROM sites WHERE id = ?', [id]);
      return result.affectedRows > 0;
    },

    async dueSites(now: Date): Promise<Site[]> {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT ${SITE_COLUMNS} FROM sites
         WHERE paused = 0
           AND (last_checked_at IS NULL OR last_checked_at <= ? - INTERVAL interval_seconds SECOND)`,
        [now],
      );
      return rows.map(toSite);
    },

    /** Grava a verificação e atualiza o site na mesma transação. */
    async recordCheck(site: Site, result: CheckResult, at: Date, status: Site['status'], failures: number) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        await conn.execute(
          'INSERT INTO checks (site_id, checked_at, ok, status_code, response_ms, error) VALUES (?, ?, ?, ?, ?, ?)',
          [site.id, at, result.ok ? 1 : 0, result.statusCode, result.responseMs, result.error],
        );
        await conn.execute(
          `UPDATE sites SET status = ?, consecutive_failures = ?, last_checked_at = ?,
             last_response_ms = ?, last_status_code = ?, last_error = ? WHERE id = ?`,
          [status, failures, at, result.responseMs, result.statusCode, result.error, site.id],
        );
        await conn.commit();
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    },

    async openIncident(siteId: number, at: Date, reason: string): Promise<number> {
      const [result] = await pool.execute<ResultSetHeader>(
        'INSERT INTO incidents (site_id, started_at, reason) VALUES (?, ?, ?)',
        [siteId, at, reason],
      );
      return result.insertId;
    },

    async closeIncident(siteId: number, at: Date): Promise<Incident | undefined> {
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM incidents WHERE site_id = ? AND ended_at IS NULL ORDER BY id DESC LIMIT 1',
        [siteId],
      );
      const open = rows[0] as Incident | undefined;
      if (!open) return undefined;
      await pool.execute('UPDATE incidents SET ended_at = ? WHERE id = ?', [at, open.id]);
      return { ...open, ended_at: at };
    },

    async logAlert(alert: AlertRecord) {
      await pool.execute(
        'INSERT INTO alerts (site_id, incident_id, kind, channel, success, detail) VALUES (?, ?, ?, ?, ?, ?)',
        [alert.siteId, alert.incidentId, alert.kind, alert.channel, alert.success ? 1 : 0, alert.detail?.slice(0, 255) ?? null],
      );
    },

    async listChecks(siteId: number, limit: number): Promise<Check[]> {
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM checks WHERE site_id = ? ORDER BY checked_at DESC LIMIT ?',
        [siteId, limit],
      );
      return rows.map((r) => ({ ...(r as Check), ok: Boolean(r.ok) }));
    },

    async listIncidents(siteId: number, limit: number): Promise<Incident[]> {
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT * FROM incidents WHERE site_id = ? ORDER BY started_at DESC LIMIT ?',
        [siteId, limit],
      );
      return rows as Incident[];
    },

    async pruneChecks(olderThanDays: number) {
      await pool.execute('DELETE FROM checks WHERE checked_at < UTC_TIMESTAMP(3) - INTERVAL ? DAY', [olderThanDays]);
    },
  };
}

export type Repository = ReturnType<typeof createRepository>;
