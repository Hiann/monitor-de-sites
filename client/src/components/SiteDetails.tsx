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
    Promise.all([api.listChecks(site.id), api.listIncidents(site.id)])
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

  if (error) return <p className="form-error">{error}</p>;

  return (
    <div className="details">
      <div className="details__stats">
        <div>
          <span className="muted">Uptime 24h</span>
          <strong>{formatUptime(site.uptime_24h)}</strong>
        </div>
        <div>
          <span className="muted">Uptime 7 dias</span>
          <strong>{formatUptime(site.uptime_7d)}</strong>
        </div>
        <div>
          <span className="muted">Resposta média 24h</span>
          <strong>{site.avg_response_24h != null ? `${site.avg_response_24h} ms` : '—'}</strong>
        </div>
        <div>
          <span className="muted">Incidentes 7 dias</span>
          <strong>{site.incidents_7d ?? 0}</strong>
        </div>
      </div>

      <h4>Tempo de resposta</h4>
      <ResponseChart checks={checks} />

      <h4>Incidentes</h4>
      {incidents.length === 0 ? (
        <p className="muted">Nenhuma queda registrada. 🎉</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Início</th>
              <th>Duração</th>
              <th>Motivo</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr key={incident.id}>
                <td>{formatDate(incident.started_at)}</td>
                <td>
                  {formatDuration(incident.started_at, incident.ended_at)}
                  {!incident.ended_at && <span className="tag tag--down">em andamento</span>}
                </td>
                <td>{incident.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
