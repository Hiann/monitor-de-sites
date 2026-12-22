import { useEffect, useMemo, useState } from 'react';
import { api } from './api/client';
import { IconPlus, IconSearch } from './components/Icons';
import { Modal } from './components/Modal';
import { SiteForm } from './components/SiteForm';
import { SiteRow } from './components/SiteRow';
import { StatCards } from './components/StatCards';
import { ToastProvider, useToast } from './components/Toast';
import { useSites } from './hooks/useSites';
import type { Filter, Site, SiteInput } from './types';
import { formatTime } from './utils/format';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'up', label: 'No ar' },
  { key: 'down', label: 'Fora do ar' },
  { key: 'paused', label: 'Pausados' },
];

function matches(site: Site, filter: Filter) {
  if (filter === 'all') return true;
  if (filter === 'paused') return site.paused;
  return !site.paused && site.status === filter;
}

function Dashboard() {
  const toast = useToast();
  const { sites, loading, error, refresh, updatedAt } = useSites();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? 'dark');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('monitor_theme', theme);
  }, [theme]);
  const [modal, setModal] = useState<{ mode: 'create' } | { mode: 'edit'; site: Site } | null>(null);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sites
      .filter((s) => matches(s, filter))
      .filter((s) => !term || s.name.toLowerCase().includes(term) || s.url.toLowerCase().includes(term))
      .sort((a, b) => Number(b.status === 'down' && !b.paused) - Number(a.status === 'down' && !a.paused));
  }, [sites, filter, search]);

  const down = sites.filter((s) => s.status === 'down' && !s.paused);
  const counts: Record<Filter, number> = {
    all: sites.length,
    up: sites.filter((s) => matches(s, 'up')).length,
    down: down.length,
    paused: sites.filter((s) => s.paused).length,
  };

  async function save(data: SiteInput) {
    if (modal?.mode === 'edit') {
      await api.updateSite(modal.site.id, data);
      toast('Alterações salvas');
    } else {
      const site = await api.createSite(data);
      toast(site.status === 'up' ? `${site.name} adicionado e no ar` : `${site.name} adicionado`, site.status === 'down' ? 'error' : 'success');
    }
    setModal(null);
    await refresh();
  }

  return (
    <div className="layout">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark" aria-hidden />
          <div className="brand__text">
            <h1>
              monitor<span className="accent">.</span>sites
            </h1>
            <span className="brand__meta">
              <span className="brand__meta-dot" />
              ao vivo{updatedAt ? ` · ${formatTime(updatedAt.toISOString())}` : ''}
            </span>
          </div>
        </div>
        <div className="topbar__right">
          <button className="theme-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
            {theme === 'dark' ? 'Claro' : 'Escuro'}
          </button>
          <button className="btn btn--primary" onClick={() => setModal({ mode: 'create' })}>
            <IconPlus /> Adicionar site
          </button>
        </div>
      </header>

      <main className="content">
        {down.length > 0 && (
          <div className="banner" role="alert">
            <span className="banner__dot" />
            {down.length === 1 ? (
              <span>
                <strong>{down[0].name}</strong> está fora do ar.
              </span>
            ) : (
              <span>
                <strong>{down.length} sites</strong> estão fora do ar.
              </span>
            )}
          </div>
        )}

        <div className="section-label">
          <span className="accent">01</span> / visão geral
        </div>
        <StatCards sites={sites} />

        <div className="section-label">
          <span className="accent">02</span> / sites monitorados
        </div>
        <section className="card">
          <div className="toolbar">
            <div className="tabs" role="tablist">
              {FILTERS.map((f) => (
                <button key={f.key} role="tab" aria-selected={filter === f.key} className={`tab ${filter === f.key ? 'tab--active' : ''}`} onClick={() => setFilter(f.key)}>
                  {f.label}
                  <span className="tab__count">{counts[f.key]}</span>
                </button>
              ))}
            </div>
            <label className="search">
              <IconSearch />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome ou endereço" />
            </label>
          </div>

          <div className="list-head">
            <span>Site</span>
            <span>Status</span>
            <span>Últimas 30 verificações</span>
            <span>Resposta</span>
            <span />
          </div>

          {loading && (
            <div className="skeletons">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton" />
              ))}
            </div>
          )}
          {error && <div className="empty">Não foi possível falar com a API: {error}</div>}
          {!loading && !error && sites.length === 0 && (
            <div className="empty">
              <strong>Nenhum site cadastrado ainda</strong>
              <span className="muted">Adicione o primeiro para começar a monitorar.</span>
              <button className="btn btn--primary" onClick={() => setModal({ mode: 'create' })}>
                <IconPlus /> Adicionar site
              </button>
            </div>
          )}
          {!loading && sites.length > 0 && visible.length === 0 && <div className="empty muted">Nenhum site encontrado com esse filtro.</div>}

          <div className="list">
            {visible.map((site) => (
              <SiteRow key={site.id} site={site} onChange={refresh} onEdit={(s) => setModal({ mode: 'edit', site: s })} />
            ))}
          </div>
        </section>

        <footer className="footer">
          <span>atualização automática a cada 15s</span>
          <span>
            feito por <a href="https://github.com/Hiann" target="_blank" rel="noreferrer">Hiann</a>
          </span>
        </footer>
      </main>

      <Modal open={modal !== null} title={modal?.mode === 'edit' ? 'Editar site' : 'Adicionar site'} onClose={() => setModal(null)}>
        <SiteForm initial={modal?.mode === 'edit' ? modal.site : undefined} onSubmit={save} onCancel={() => setModal(null)} />
      </Modal>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Dashboard />
    </ToastProvider>
  );
}
