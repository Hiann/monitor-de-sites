import type { RecentCheck } from '../types';

/** Minigráfico de linha com o tempo de resposta recente. */
export function Sparkline({ checks, width = 120, height = 32 }: { checks: RecentCheck[]; width?: number; height?: number }) {
  const values = checks.filter((c) => c.ok && c.response_ms != null).map((c) => c.response_ms!);
  if (values.length < 2) return <svg width={width} height={height} className="sparkline" aria-hidden />;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const step = width / (values.length - 1);
  const points = values.map((v, i) => [i * step, height - 3 - ((v - min) / range) * (height - 6)]);
  const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `0,${height} ${line} ${width},${height}`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sparkline" aria-hidden>
      <polygon points={area} className="sparkline__area" />
      <polyline points={line} className="sparkline__line" />
    </svg>
  );
}
