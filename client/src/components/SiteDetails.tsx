import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Check, Incident, Site } from '../types';
import { formatDate, formatDuration, formatUptime } from '../utils/format';
import { ResponseChart } from './ResponseChart';

export function SiteDetails({ site }: { site: Site }) {
  const [checks, setChecks] = useState<Check[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.listChecks(site.id, 60), api.listIncidents(site.id)])
      .then(([c, i]) => {
        if (!active) return;
        setChecks(c);
        setIncidents(i);
      })
      .catch((err: Error) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [site.id, site.last_checked_at]);

  if (error) return <p className="form__error">{error}</p>;

  const stats = [
    { label: 'Uptime 24h', value: formatUptime(site.uptime_24h) },
    { label: 'Uptime 7 dias', value: formatUptime(site.uptime_7d) },
    { label: 'Resposta média', value: site.avg_response_24h != null ? `${site.avg_response_24h} ms` : '—' },
    { label: 'Último código HTTP', value: site.last_status_code ? String(site.last_status_code) : '—' },
    { label: 'Incidentes 7 dias', value: String(site.incidents_7d ?? 0) },
  ];

  return (
    <div className="details">
      <div className="details__stats">
        {stats.map((s) => (
          <div key={s.label} className="mini-stat">
            <span>{s.label}</span>
            <strong>{s.value}</strong>
          </div>
        ))}
      </div>

      <div className="details__grid">
        <section className="panel">
          <h4>Tempo de resposta · últimas {checks.length} verificações</h4>
          <ResponseChart checks={checks} />
        </section>

        <section className="panel">
          <h4>Histórico de incidentes</h4>
          {incidents.length === 0 ? (
            <div className="empty-mini">Nenhuma queda registrada.</div>
          ) : (
            <ol className="timeline">
              {incidents.map((incident) => (
                <li key={incident.id} className={incident.ended_at ? '' : 'timeline__item--open'}>
                  <span className="timeline__dot" />
                  <div>
                    <strong>{incident.ended_at ? `Fora do ar por ${formatDuration(incident.started_at, incident.ended_at)}` : 'Fora do ar agora'}</strong>
                    <span className="muted">
                      {formatDate(incident.started_at)} · {incident.reason}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
