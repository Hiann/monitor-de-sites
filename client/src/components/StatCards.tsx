import type { Site } from '../types';
import { formatUptime } from '../utils/format';
import { IconAlert, IconCheck, IconGauge, IconGlobe } from './Icons';

export function StatCards({ sites }: { sites: Site[] }) {
  const active = sites.filter((s) => !s.paused);
  const up = active.filter((s) => s.status === 'up').length;
  const down = active.filter((s) => s.status === 'down').length;
  const uptimes = active.map((s) => s.uptime_24h).filter((v): v is number => v != null);
  const avgUptime = uptimes.length ? uptimes.reduce((a, b) => a + b, 0) / uptimes.length : null;
  const times = active.map((s) => s.avg_response_24h).filter((v): v is number => v != null);
  const avgTime = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null;

  const cards = [
    { label: 'Sites monitorados', value: String(sites.length), hint: `${active.length} ativos`, icon: <IconGlobe />, tone: 'neutral' },
    { label: 'No ar', value: String(up), hint: active.length ? `${Math.round((up / active.length) * 100)}% dos ativos` : '—', icon: <IconCheck />, tone: 'up' },
    { label: 'Fora do ar', value: String(down), hint: down ? 'precisa de atenção' : 'tudo certo', icon: <IconAlert />, tone: down ? 'down' : 'neutral' },
    {
      label: 'Uptime médio 24h',
      value: formatUptime(avgUptime == null ? null : Math.round(avgUptime * 10) / 10),
      hint: avgTime == null ? 'sem dados' : `resposta média ${avgTime} ms`,
      icon: <IconGauge />,
      tone: 'accent',
    },
  ];

  return (
    <section className="stats">
      {cards.map((c) => (
        <div key={c.label} className={`stat stat--${c.tone}`}>
          <div className="stat__icon">{c.icon}</div>
          <div>
            <span className="stat__label">{c.label}</span>
            <strong className="stat__value">{c.value}</strong>
            <span className="stat__hint">{c.hint}</span>
          </div>
        </div>
      ))}
    </section>
  );
}
