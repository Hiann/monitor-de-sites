import { useState } from 'react';
import { api } from '../api/client';
import type { Site } from '../types';
import { formatInterval, formatUptime, hostname, timeAgo } from '../utils/format';
import { IconChevron, IconEdit, IconExternal, IconPause, IconPlay, IconRefresh, IconTrash } from './Icons';
import { SiteDetails } from './SiteDetails';
import { Sparkline } from './Sparkline';
import { StatusPill, statusKey } from './StatusDot';
import { useToast } from './Toast';
import { UptimeBar } from './UptimeBar';

interface Props {
  site: Site;
  onEdit: (site: Site) => void;
  onChange: () => Promise<void>;
}

export function SiteRow({ site, onEdit, onChange }: Props) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const key = statusKey(site);

  async function checkNow() {
    setChecking(true);
    try {
      const result = await api.checkNow(site.id);
      await onChange();
      toast(
        result.status === 'up' ? `${site.name} respondeu em ${result.last_response_ms} ms` : `${site.name}: ${result.last_error ?? 'falhou'}`,
        result.status === 'up' ? 'success' : 'error',
      );
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setChecking(false);
    }
  }

  async function togglePause() {
    await api.updateSite(site.id, { name: site.name, url: site.url, interval_seconds: site.interval_seconds, paused: !site.paused });
    await onChange();
    toast(site.paused ? `Monitoramento de ${site.name} retomado` : `${site.name} pausado`, 'info');
  }

  async function remove() {
    if (!confirm(`Remover "${site.name}" e todo o histórico dele?`)) return;
    await api.deleteSite(site.id);
    await onChange();
    toast(`${site.name} removido`, 'info');
  }

  return (
    <article className={`site site--${key} ${open ? 'site--open' : ''}`}>
      <div className="site__main">
        <button className="site__identity" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <span className={`avatar avatar--${key}`}>{site.name.trim().charAt(0).toUpperCase()}</span>
          <span className="site__name">
            <strong>{site.name}</strong>
            <span className="muted">{hostname(site.url)}</span>
          </span>
        </button>

        <div className="site__status">
          <StatusPill site={site} />
          <span className="muted small">{site.paused ? 'sem verificações' : `verificado ${timeAgo(site.last_checked_at)}`}</span>
        </div>

        <div className="site__history">
          <UptimeBar checks={site.recent ?? []} />
          <span className="muted small">
            {formatUptime(site.uptime_24h)} nas últimas 24h · a cada {formatInterval(site.interval_seconds)}
          </span>
        </div>

        <div className="site__latency">
          <Sparkline checks={site.recent ?? []} />
          {site.last_response_ms != null ? <strong>{site.last_response_ms} ms</strong> : <span className="muted small">sem resposta</span>}
        </div>

        <div className="site__actions">
          <button className="icon-btn" onClick={checkNow} disabled={checking} title="Verificar agora" aria-label="Verificar agora">
            <IconRefresh className={checking ? 'spin' : ''} />
          </button>
          <button className="icon-btn" onClick={togglePause} title={site.paused ? 'Retomar' : 'Pausar'} aria-label={site.paused ? 'Retomar' : 'Pausar'}>
            {site.paused ? <IconPlay /> : <IconPause />}
          </button>
          <button className="icon-btn" onClick={() => onEdit(site)} title="Editar" aria-label="Editar">
            <IconEdit />
          </button>
          <a className="icon-btn" href={site.url} target="_blank" rel="noreferrer" title="Abrir site" aria-label="Abrir site">
            <IconExternal />
          </a>
          <button className="icon-btn icon-btn--danger" onClick={remove} title="Remover" aria-label="Remover">
            <IconTrash />
          </button>
          <button className={`icon-btn chevron ${open ? 'chevron--open' : ''}`} onClick={() => setOpen((v) => !v)} aria-label="Detalhes">
            <IconChevron />
          </button>
        </div>
      </div>

      {site.status === 'down' && !site.paused && site.last_error && (
        <div className="site__error">Erro na última verificação: {site.last_error}</div>
      )}

      {open && <SiteDetails site={site} />}
    </article>
  );
}
