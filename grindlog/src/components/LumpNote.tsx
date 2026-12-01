import type { Stats } from '../lib/calc';
import { useMoney } from '../lib/format';

/** Explains that some winnings were entered as session totals, so per-tournament stats leave them out. */
export function LumpNote({ stats }: { stats: Stats }) {
  const money = useMoney();
  if (!stats.lumpSum) return null;
  return (
    <p className="muted small lump-note">
      {money(stats.lumpSum)} was added in the sessions' Cashes boxes. It's included in profit, ROI and hourly, but not in ITM, best results or
      the breakdowns by site, format, speed and buy-in level, because it isn't tied to a specific tournament.
    </p>
  );
}
