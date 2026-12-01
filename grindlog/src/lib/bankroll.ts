import type { AppData } from '../types';
import { computeStats, filterByRange } from './calc';
import { addDays, dateKey } from './dates';

/** Bankroll at the end of `day`: starting bankroll + tournament profit + rakeback up to that day. */
export function bankrollAt(data: AppData, day: string): number {
  const played = filterByRange(data, { from: '0000-01-01', to: day });
  const profit = computeStats(played.entries, played.sessions).profit;
  const rb = data.rakeback.filter((r) => r.date <= day).reduce((s, r) => s + r.amount, 0);
  return data.settings.startingBankroll + profit + rb;
}

/** ABI over the last 30 days, falling back to all-time. */
export function recentAbi(data: AppData, today: string = dateKey(new Date())): number | null {
  const recent = filterByRange(data, { from: addDays(today, -29), to: today });
  return computeStats(recent.entries, []).abi ?? computeStats(data.entries, []).abi;
}

export function rakebackIn(data: AppData, from: string, to: string): number {
  return data.rakeback.filter((r) => r.date >= from && r.date <= to).reduce((s, r) => s + r.amount, 0);
}
