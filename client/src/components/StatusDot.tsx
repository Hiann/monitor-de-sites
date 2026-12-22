import type { Site } from '../types';

export const STATUS_LABEL = { up: 'No ar', down: 'Fora do ar', unknown: 'Aguardando', paused: 'Pausado' } as const;

export function statusKey(site: Site): keyof typeof STATUS_LABEL {
  return site.paused ? 'paused' : site.status;
}

export function StatusPill({ site }: { site: Site }) {
  const key = statusKey(site);
  return (
    <span className={`pill pill--${key}`}>
      <span className="pill__dot" aria-hidden />
      {STATUS_LABEL[key]}
    </span>
  );
}
