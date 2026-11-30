import { useState } from 'react';
import type { Point } from '../lib/calc';
import { tone, useMoney } from '../lib/format';

const W = 640;
const H = 200;
const PAD = 8;

export function ProfitChart({ points, title = 'Profit over time' }: { points: Point[]; title?: string }) {
  const money = useMoney();
  const [hover, setHover] = useState<number | null>(null);
  if (points.length === 0) return null;

  const series = [{ label: 'Start', value: 0 }, ...points];
  const values = series.map((p) => p.value);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const x = (i: number) => PAD + (i / Math.max(1, series.length - 1)) * (W - PAD * 2);
  const y = (v: number) => PAD + (1 - (v - min) / span) * (H - PAD * 2);
  const path = series.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const last = series[series.length - 1].value;
  const shown = hover != null ? series[hover] : series[series.length - 1];

  return (
    <div className="card">
      <div className="chart-head">
        <h3>{title}</h3>
        <div className="chart-readout">
          <span className="muted">{hover != null ? shown.label : `${points.length} tournaments`}</span>{' '}
          <strong className={tone(shown.value)}>{money(shown.value)}</strong>
        </div>
      </div>
      <svg
        className="chart"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`${title}: ends at ${money(last)}`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(ev) => {
          const rect = ev.currentTarget.getBoundingClientRect();
          const rel = (ev.clientX - rect.left) / rect.width;
          setHover(Math.round(rel * (series.length - 1)));
        }}
      >
        <line x1={0} x2={W} y1={y(0)} y2={y(0)} className="chart-zero" />
        <path d={path} className={`chart-line ${last >= 0 ? 'up' : 'down'}`} vectorEffect="non-scaling-stroke" />
        {hover != null && (
          <circle cx={x(hover)} cy={y(series[hover].value)} r={4} className="chart-dot" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
    </div>
  );
}
