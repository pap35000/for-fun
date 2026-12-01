import type { Entry, Session } from '../types';
import { buyIn, bullets, entryCost, entryProfit, entryWinnings, type Group } from './calc';
import { dateKey } from './dates';

const cell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (rows: unknown[][]) => rows.map((r) => r.map(cell).join(',')).join('\n');

export function entriesCsv(entries: Entry[], sessions: Session[]): string {
  const byId = new Map(sessions.map((s) => [s.id, s]));
  const rows: unknown[][] = [
    ['Date', 'Site', 'Tournament', 'Format', 'Speed', 'Bounty', 'Buy-in', 'Rake', 'Bullets', 'Add-ons', 'Total cost',
      'Field', 'Finish', 'Cash', 'Bounties', 'Tickets', 'Winnings', 'Profit', 'Notes'],
  ];
  for (const e of entries) {
    const s = byId.get(e.sessionId);
    rows.push([
      s ? dateKey(s.startedAt) : '', e.site, e.name, e.format, e.speed, e.bounty, buyIn(e), e.buyInRake * bullets(e),
      bullets(e), e.addOnCost, entryCost(e), e.fieldSize, e.finish, e.cashWon, e.bountiesWon, e.ticketValue,
      entryWinnings(e), entryProfit(e), e.notes,
    ]);
  }
  return toCsv(rows);
}

export function groupsCsv(groups: Group[]): string {
  const rows: unknown[][] = [
    ['Group', 'Tournaments', 'Bullets', 'Total cost', 'Winnings', 'Profit', 'ROI', 'ABI', 'ITM %', 'Hours', 'Hourly'],
  ];
  for (const g of groups) {
    const s = g.stats;
    rows.push([g.label, s.tournaments, s.bullets, s.totalCost.toFixed(2), s.winnings.toFixed(2), s.profit.toFixed(2),
      s.roi?.toFixed(4), s.abi?.toFixed(2), s.itmPct?.toFixed(4), s.hours.toFixed(2), s.hourly?.toFixed(2)]);
  }
  return toCsv(rows);
}

export function download(filename: string, content: string, type = 'text/csv') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
