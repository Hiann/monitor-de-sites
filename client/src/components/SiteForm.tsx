import { useState, type FormEvent } from 'react';
import type { Site, SiteInput } from '../types';

const INTERVALS = [
  { value: 30, label: '30 segundos' },
  { value: 60, label: '1 minuto' },
  { value: 300, label: '5 minutos' },
  { value: 900, label: '15 minutos' },
  { value: 3600, label: '1 hora' },
];

interface Props {
  initial?: Site;
  onSubmit: (data: SiteInput) => Promise<void>;
  onCancel: () => void;
}

export function SiteForm({ initial, onSubmit, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [url, setUrl] = useState(initial?.url ?? 'https://');
  const [interval, setInterval] = useState(initial?.interval_seconds ?? 60);
  const [paused, setPaused] = useState(initial?.paused ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ name: name.trim(), url: url.trim(), interval_seconds: interval, paused });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const options = INTERVALS.some((i) => i.value === interval)
    ? INTERVALS
    : [...INTERVALS, { value: interval, label: `${interval} segundos` }];

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="field">
        <span>Nome</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Meu portfólio" required maxLength={80} autoFocus />
      </label>
      <label className="field">
        <span>Endereço (URL)</span>
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://exemplo.com" required />
      </label>
      <label className="field">
        <span>Verificar a cada</span>
        <select value={interval} onChange={(e) => setInterval(Number(e.target.value))}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      {initial && (
        <label className="switch">
          <input type="checkbox" checked={paused} onChange={(e) => setPaused(e.target.checked)} />
          <span className="switch__track" aria-hidden />
          Pausar monitoramento
        </label>
      )}
      {error && <p className="form__error">{error}</p>}
      <div className="form__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Salvando…' : initial ? 'Salvar alterações' : 'Adicionar site'}
        </button>
      </div>
    </form>
  );
}
