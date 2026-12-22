import type { Site } from '../types';

const LABELS = { up: 'No ar', down: 'Fora do ar', unknown: 'Aguardando' } as const;

export function StatusBadge({ site }: { site: Site }) {
  const key = site.paused ? 'paused' : site.status;
  return (
    <span className={`badge badge--${key}`}>
      <span className="badge__dot" aria-hidden />
      {site.paused ? 'Pausado' : LABELS[site.status]}
    </span>
  );
}
