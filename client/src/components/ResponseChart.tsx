import type { Check } from '../types';
import { formatDate } from '../utils/format';

/** Gráfico de barras simples (SVG) com o tempo de resposta das últimas verificações. */
export function ResponseChart({ checks }: { checks: Check[] }) {
  if (checks.length === 0) return <p className="muted">Ainda não há verificações.</p>;

  const ordered = [...checks].reverse();
  const max = Math.max(...ordered.map((c) => c.response_ms ?? 0), 1);
  const width = 600;
  const height = 120;
  const gap = 2;
  const barWidth = Math.max((width - gap * (ordered.length - 1)) / ordered.length, 1);

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Tempo de resposta das últimas verificações">
        {ordered.map((check, i) => {
          const value = check.ok ? (check.response_ms ?? 0) : max;
          const h = Math.max((value / max) * (height - 4), 3);
          return (
            <rect
              key={check.id}
              x={i * (barWidth + gap)}
              y={height - h}
              width={barWidth}
              height={h}
              rx={1.5}
              className={check.ok ? 'chart__bar' : 'chart__bar chart__bar--fail'}
            >
              <title>
                {formatDate(check.checked_at)} — {check.ok ? `${check.response_ms} ms` : (check.error ?? 'Falha')}
              </title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="muted">
        Últimas {ordered.length} verificações · pico de {max} ms · barras vermelhas são falhas
      </figcaption>
    </figure>
  );
}
