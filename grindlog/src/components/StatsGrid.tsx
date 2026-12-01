import type { Stats } from '../lib/calc';
import { formatHours } from '../lib/dates';
import { num, pct, tone, useMoney } from '../lib/format';
import { useHiddenStats } from '../lib/settings';

type Kind = 'money' | 'pct' | 'num' | 'int' | 'hours';

export interface Metric {
  key: keyof Stats;
  label: string;
  kind: Kind;
  signed?: boolean;
  /** For deltas: is a higher value better? */
  higherIsBetter?: boolean;
  /** Shown under a '–' so it's clear why there's no value. */
  emptyHint?: string;
}

export const MAIN: Metric[] = [
  { key: 'profit', label: 'Profit', kind: 'money', signed: true, higherIsBetter: true },
  { key: 'roi', label: 'ROI', kind: 'pct', signed: true, higherIsBetter: true, emptyHint: 'needs a buy-in' },
  { key: 'abi', label: 'ABI', kind: 'money', emptyHint: 'no tournaments' },
  { key: 'tournaments', label: 'Tournaments', kind: 'int' },
  { key: 'itmPct', label: 'ITM', kind: 'pct', higherIsBetter: true, emptyHint: 'no tournaments' },
  { key: 'hours', label: 'Hours', kind: 'hours' },
  { key: 'hourly', label: 'Hourly', kind: 'money', signed: true, higherIsBetter: true, emptyHint: 'shown after 15 min of play' },
  { key: 'totalCost', label: 'Total buy-ins', kind: 'money' },
];

export const EXTRA: Metric[] = [
  { key: 'bullets', label: 'Bullets fired', kind: 'int' },
  { key: 'reEntryRate', label: 'Re-entry rate', kind: 'pct' },
  { key: 'finalTables', label: 'Final tables', kind: 'int', higherIsBetter: true },
  { key: 'wins', label: 'Wins', kind: 'int', higherIsBetter: true },
  { key: 'biggestScore', label: 'Biggest score', kind: 'money' },
  { key: 'profitWithoutBiggest', label: 'Profit w/o biggest', kind: 'money', signed: true, higherIsBetter: true },
  { key: 'bountyShare', label: 'Bounty share', kind: 'pct', emptyHint: 'nothing won yet' },
  { key: 'rake', label: 'Rake paid', kind: 'money', higherIsBetter: false },
  { key: 'rakePct', label: 'Rake % of buy-ins', kind: 'pct', higherIsBetter: false, emptyHint: 'needs a buy-in' },
  { key: 'tournamentsPerHour', label: 'Tournaments / hour', kind: 'num', emptyHint: 'shown after 15 min of play' },
];

export function StatsGrid({ stats, compare, extended = false }: { stats: Stats; compare?: Stats; extended?: boolean }) {
  const money = useMoney();
  const fmt = (kind: Kind, v: number | null) => {
    switch (kind) {
      case 'money':
        return money(v);
      case 'pct':
        return pct(v);
      case 'int':
        return v == null ? '–' : String(v);
      case 'hours':
        return v == null ? '–' : formatHours(v);
      default:
        return num(v);
    }
  };
  const hidden = useHiddenStats();
  const metrics = (extended ? [...MAIN, ...EXTRA] : MAIN).filter((m) => !hidden.has(m.key));

  return (
    <div className="stats-grid">
      {metrics.map((m) => {
        const v = stats[m.key] as number | null;
        const prev = compare ? (compare[m.key] as number | null) : undefined;
        const delta = prev != null && v != null ? v - prev : null;
        let deltaTone = '';
        if (delta && m.higherIsBetter !== undefined) deltaTone = (delta > 0) === m.higherIsBetter ? 'pos' : 'neg';
        return (
          <div className="stat" key={m.key}>
            <div className="stat-label">{m.label}</div>
            <div className={`stat-value ${m.signed ? tone(v) : ''}`}>{fmt(m.kind, v)}</div>
            {!compare && v == null && m.emptyHint && <div className="stat-delta">{m.emptyHint}</div>}
            {compare && (
              <div className={`stat-delta ${deltaTone}`}>
                {delta == null ? 'no previous data' : `${delta >= 0 ? '+' : ''}${fmt(m.kind, delta)}`}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
