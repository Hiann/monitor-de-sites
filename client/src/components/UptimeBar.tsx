import type { RecentCheck } from '../types';
import { formatDate } from '../utils/format';

const SLOTS = 30;

/** Barra com as últimas 30 verificações, no estilo das páginas de status. */
export function UptimeBar({ checks }: { checks: RecentCheck[] }) {
  const empty = Math.max(SLOTS - checks.length, 0);
  return (
    <div className="uptime-bar" aria-label="Últimas verificações">
      {Array.from({ length: empty }, (_, i) => (
        <span key={`e${i}`} className="uptime-bar__slot uptime-bar__slot--empty" />
      ))}
      {checks.slice(-SLOTS).map((c, i) => (
        <span
          key={i}
          className={`uptime-bar__slot ${c.ok ? 'uptime-bar__slot--ok' : 'uptime-bar__slot--fail'}`}
          title={`${formatDate(c.checked_at)} — ${c.ok ? `${c.response_ms} ms` : 'falha'}`}
        />
      ))}
    </div>
  );
}
