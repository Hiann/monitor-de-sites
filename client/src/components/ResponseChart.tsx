import type { Check } from '../types';
import { formatDate, formatTime } from '../utils/format';

/** Gráfico de área com o tempo de resposta; quedas aparecem como faixas vermelhas. */
export function ResponseChart({ checks }: { checks: Check[] }) {
  if (checks.length === 0) return <p className="muted">Ainda não há verificações.</p>;

  const data = [...checks].reverse();
  const W = 720;
  const H = 180;
  const pad = { top: 12, right: 12, bottom: 24, left: 44 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const values = data.map((c) => (c.ok ? (c.response_ms ?? 0) : 0));
  const max = Math.max(...values, 1);
  const niceMax = Math.ceil(max / 100) * 100 || 100;
  const step = data.length > 1 ? innerW / (data.length - 1) : 0;
  const x = (i: number) => pad.left + i * step;
  const y = (v: number) => pad.top + innerH - (v / niceMax) * innerH;

  const okPoints = data.map((c, i) => (c.ok ? `${x(i)},${y(c.response_ms ?? 0)}` : null));
  const line = okPoints.filter(Boolean).join(' ');
  const area = line ? `${pad.left},${pad.top + innerH} ${line} ${x(data.length - 1)},${pad.top + innerH}` : '';
  const ticks = [0, 0.5, 1].map((t) => Math.round(niceMax * t));

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Tempo de resposta das últimas verificações">
        <defs>
          <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} className="chart__grid" />
            <text x={pad.left - 8} y={y(t) + 4} className="chart__label" textAnchor="end">
              {t} ms
            </text>
          </g>
        ))}
        {data.map((c, i) =>
          c.ok ? null : (
            <rect key={c.id} x={x(i) - Math.max(step / 2, 2)} y={pad.top} width={Math.max(step, 4)} height={innerH} className="chart__fail">
              <title>{`${formatDate(c.checked_at)} — ${c.error ?? 'falha'}`}</title>
            </rect>
          ),
        )}
        {area && <polygon points={area} fill="url(#chartFill)" />}
        {line && <polyline points={line} className="chart__line" />}
        {data.map((c, i) =>
          c.ok ? (
            <circle key={c.id} cx={x(i)} cy={y(c.response_ms ?? 0)} r="3" className="chart__point">
              <title>{`${formatDate(c.checked_at)} — ${c.response_ms} ms`}</title>
            </circle>
          ) : null,
        )}
        <text x={pad.left} y={H - 6} className="chart__label">
          {formatTime(data[0].checked_at)}
        </text>
        <text x={W - pad.right} y={H - 6} className="chart__label" textAnchor="end">
          {formatTime(data[data.length - 1].checked_at)}
        </text>
      </svg>
    </figure>
  );
}
