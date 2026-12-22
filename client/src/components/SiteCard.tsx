import { useState } from 'react';
import { api } from '../api/client';
import type { Site, SiteInput } from '../types';
import { formatInterval, formatUptime, timeAgo } from '../utils/format';
import { SiteDetails } from './SiteDetails';
import { SiteForm } from './SiteForm';
import { StatusBadge } from './StatusBadge';

interface Props {
  site: Site;
  onChange: () => Promise<void>;
}

export function SiteCard({ site, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [checking, setChecking] = useState(false);

  async function checkNow() {
    setChecking(true);
    try {
      await api.checkNow(site.id);
      await onChange();
    } finally {
      setChecking(false);
    }
  }

  async function remove() {
    if (!confirm(`Remover "${site.name}" e todo o histórico dele?`)) return;
    await api.deleteSite(site.id);
    await onChange();
  }

  async function save(data: SiteInput) {
    await api.updateSite(site.id, data);
    setEditing(false);
    await onChange();
  }

  return (
    <article className={`card site site--${site.paused ? 'paused' : site.status}`}>
      <header className="site__header">
        <button className="site__toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <StatusBadge site={site} />
          <div className="site__title">
            <h3>{site.name}</h3>
            <a href={site.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
              {site.url}
            </a>
          </div>
        </button>

        <dl className="site__meta">
          <div>
            <dt>Resposta</dt>
            <dd>{site.last_response_ms != null ? `${site.last_response_ms} ms` : '—'}</dd>
          </div>
          <div>
            <dt>Uptime 24h</dt>
            <dd>{formatUptime(site.uptime_24h)}</dd>
          </div>
          <div>
            <dt>Verificado</dt>
            <dd title={site.last_checked_at ?? ''}>{timeAgo(site.last_checked_at)}</dd>
          </div>
          <div>
            <dt>Intervalo</dt>
            <dd>{formatInterval(site.interval_seconds)}</dd>
          </div>
        </dl>

        <div className="site__actions">
          <button className="btn btn--ghost" onClick={checkNow} disabled={checking}>
            {checking ? 'Verificando…' : 'Verificar agora'}
          </button>
          <button className="btn btn--ghost" onClick={() => setEditing((v) => !v)}>
            Editar
          </button>
          <button className="btn btn--danger" onClick={remove}>
            Remover
          </button>
        </div>
      </header>

      {site.status === 'down' && site.last_error && !site.paused && (
        <p className="site__error">Último erro: {site.last_error}</p>
      )}

      {editing && <SiteForm initial={site} onSubmit={save} onCancel={() => setEditing(false)} />}
      {open && <SiteDetails site={site} />}
    </article>
  );
}
