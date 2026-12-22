import { api } from './api/client';
import { SiteCard } from './components/SiteCard';
import { SiteForm } from './components/SiteForm';
import { SummaryCards } from './components/SummaryCards';
import { useSites } from './hooks/useSites';
import type { SiteInput } from './types';

export default function App() {
  const { sites, loading, error, refresh } = useSites();

  async function addSite(data: SiteInput) {
    await api.createSite(data);
    await refresh();
  }

  const down = sites.filter((s) => s.status === 'down' && !s.paused);

  return (
    <div className="container">
      <header className="topbar">
        <div>
          <h1>Monitor de Sites</h1>
          <p className="muted">Acompanhe se os seus sites estão no ar e receba um aviso quando algum cair.</p>
        </div>
      </header>

      {down.length > 0 && (
        <div className="alert" role="alert">
          {down.length === 1 ? `${down[0].name} está fora do ar.` : `${down.length} sites estão fora do ar.`}
        </div>
      )}

      <SummaryCards sites={sites} />

      <section className="card">
        <h2>Adicionar site</h2>
        <SiteForm onSubmit={addSite} />
      </section>

      <section className="sites">
        <h2>Sites</h2>
        {loading && <p className="muted">Carregando…</p>}
        {error && <p className="form-error">Não foi possível falar com a API: {error}</p>}
        {!loading && !error && sites.length === 0 && (
          <p className="muted">Nenhum site cadastrado ainda. Adicione o primeiro acima.</p>
        )}
        {sites.map((site) => (
          <SiteCard key={site.id} site={site} onChange={refresh} />
        ))}
      </section>

      <footer className="footer muted">A lista é atualizada a cada 15 segundos.</footer>
    </div>
  );
}
