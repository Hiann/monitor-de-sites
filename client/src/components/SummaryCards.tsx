import type { Site } from '../types';

export function SummaryCards({ sites }: { sites: Site[] }) {
  const active = sites.filter((s) => !s.paused);
  const up = active.filter((s) => s.status === 'up').length;
  const down = active.filter((s) => s.status === 'down').length;
  const uptimes = active.map((s) => s.uptime_24h).filter((v): v is number => v != null);
  const avg = uptimes.length ? uptimes.reduce((a, b) => a + b, 0) / uptimes.length : null;

  return (
    <section className="summary">
      <div className="card summary__item">
        <span className="summary__label">Sites monitorados</span>
        <strong>{sites.length}</strong>
      </div>
      <div className="card summary__item summary__item--up">
        <span className="summary__label">No ar</span>
        <strong>{up}</strong>
      </div>
      <div className="card summary__item summary__item--down">
        <span className="summary__label">Fora do ar</span>
        <strong>{down}</strong>
      </div>
      <div className="card summary__item">
        <span className="summary__label">Uptime médio (24h)</span>
        <strong>{avg == null ? '—' : `${avg.toFixed(2)}%`}</strong>
      </div>
    </section>
  );
}
