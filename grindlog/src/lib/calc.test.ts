import { describe, expect, it } from 'vitest';
import type { Entry, ReportFilters, Session } from '../types';
import {
  applyFilters,
  computeStats,
  cumulativeProfit,
  entryCost,
  entryProfit,
  groupData,
  isFinalTable,
  maxDownswing,
  sessionHours,
  tierOf,
  topResults,
} from './calc';
import { addMonths, endOfMonth, startOfWeek, weekRange } from './dates';

const session = (id: string, startedAt: string, hours: number, extra: Partial<Session> = {}): Session => ({
  id,
  startedAt,
  endedAt: new Date(new Date(startedAt).getTime() + hours * 3_600_000).toISOString(),
  breakMinutes: 0,
  notes: '',
  tags: [],
  mentalBefore: null,
  mentalAfter: null,
  tilt: false,
  ...extra,
});

let n = 0;
const entry = (sessionId: string, extra: Partial<Entry> = {}): Entry => ({
  id: `e${n++}`,
  sessionId,
  site: 'GGPoker',
  name: 'Bounty Hunters',
  format: 'MTT',
  speed: 'Regular',
  bounty: 'None',
  buyInPrize: 50,
  buyInRake: 4,
  reEntries: 0,
  addOnCost: 0,
  fieldSize: null,
  finish: null,
  cashWon: 0,
  bountiesWon: 0,
  ticketValue: 0,
  notes: '',
  createdAt: new Date(2026, 10, 1, 0, 0, n).toISOString(),
  ...extra,
});

const s1 = session('s1', new Date(2026, 10, 2, 18).toISOString(), 4); // Mon 2 Nov
const s2 = session('s2', new Date(2026, 10, 10, 18).toISOString(), 2, { tags: ['sunday'] });

describe('entry math', () => {
  it('counts re-entries and add-ons in the cost', () => {
    const e = entry('s1', { reEntries: 2, addOnCost: 10 });
    expect(entryCost(e)).toBe(54 * 3 + 10);
  });

  it('profit includes cash, bounties and tickets', () => {
    const e = entry('s1', { cashWon: 100, bountiesWon: 20, ticketValue: 10 });
    expect(entryProfit(e)).toBe(130 - 54);
  });

  it('final table needs a field bigger than one table', () => {
    expect(isFinalTable(entry('s1', { finish: 5, fieldSize: 500 }))).toBe(true);
    expect(isFinalTable(entry('s1', { finish: 5, fieldSize: 9 }))).toBe(false);
    expect(isFinalTable(entry('s1', { finish: 12, fieldSize: 500 }))).toBe(false);
  });

  it('buy-in tiers', () => {
    expect(tierOf(entry('s1', { buyInPrize: 10, buyInRake: 1 }))).toBe('Micro (≤11)');
    expect(tierOf(entry('s1'))).toBe('Low (11–55)');
    expect(tierOf(entry('s1', { buyInPrize: 200, buyInRake: 15 }))).toBe('Mid (55–215)');
    expect(tierOf(entry('s1', { buyInPrize: 1000, buyInRake: 50 }))).toBe('High (215+)');
  });
});

describe('session hours', () => {
  it('subtracts breaks and uses now for running sessions', () => {
    const s = session('x', '2026-11-02T10:00:00.000Z', 3, { breakMinutes: 30 });
    expect(sessionHours(s)).toBeCloseTo(2.5);
    const running = { ...s, endedAt: null, breakMinutes: 0 };
    expect(sessionHours(running, new Date('2026-11-02T11:00:00.000Z').getTime())).toBeCloseTo(1);
  });
});

describe('computeStats', () => {
  const entries = [
    entry('s1', { reEntries: 1 }), // cost 108
    entry('s1', { buyInPrize: 10, buyInRake: 1, cashWon: 300, finish: 1, fieldSize: 400 }), // cost 11, +289
    entry('s1', { buyInPrize: 20, buyInRake: 2, bountiesWon: 15 }), // cost 22, -7, not ITM
  ];
  const st = computeStats(entries, [s1]);

  it('calculates ABI per bullet', () => {
    expect(st.bullets).toBe(4);
    expect(st.totalCost).toBe(141);
    // 54 twice (re-entry), 11 and 22
    expect(st.abi).toBeCloseTo(141 / 4);
  });

  it('ABI of a $10 and a $5 tournament is $7.50, re-entries count as buy-ins', () => {
    const ten = entry('s1', { buyInPrize: 9, buyInRake: 1 });
    const five = entry('s1', { buyInPrize: 4.5, buyInRake: 0.5 });
    expect(computeStats([ten, five], [s1]).abi).toBeCloseTo(7.5);
    // one re-entry on the $10: (10 + 10 + 5) / 3
    expect(computeStats([{ ...ten, reEntries: 1 }, five], [s1]).abi).toBeCloseTo(25 / 3);
  });

  it('calculates profit, ROI and ITM', () => {
    expect(st.profit).toBe(315 - 141);
    expect(st.roi).toBeCloseTo(174 / 141);
    expect(st.itm).toBe(1);
    expect(st.itmPct).toBeCloseTo(1 / 3);
    expect(st.wins).toBe(1);
    expect(st.finalTables).toBe(1);
  });

  it('calculates rake, hourly and biggest score', () => {
    expect(st.rake).toBe(4 * 2 + 1 + 2);
    expect(st.hours).toBeCloseTo(4);
    expect(st.hourly).toBeCloseTo(174 / 4);
    expect(st.biggestScore).toBe(300);
    expect(st.reEntryRate).toBeCloseTo(1 / 3);
  });

  it('handles no data', () => {
    const empty = computeStats([], []);
    expect(empty.abi).toBeNull();
    expect(empty.roi).toBeNull();
    expect(empty.profit).toBe(0);
  });
});

describe('filters and groups', () => {
  const data = {
    sessions: [s1, s2],
    entries: [
      entry('s1', { site: 'GGPoker' }),
      entry('s1', { site: 'CoinPoker', format: 'Spin' }),
      entry('s2', { site: 'WPT Global', cashWon: 500 }),
    ],
  };
  const base: ReportFilters = {
    from: '2026-11-01',
    to: '2026-11-30',
    sites: [],
    formats: [],
    speeds: [],
    bounties: [],
    minBuyIn: null,
    maxBuyIn: null,
    tags: [],
  };

  it('filters by date range', () => {
    expect(applyFilters(data, { ...base, to: '2026-11-05' }).entries).toHaveLength(2);
  });

  it('filters by site and drops sessions without entries', () => {
    const r = applyFilters(data, { ...base, sites: ['WPT Global'] });
    expect(r.entries).toHaveLength(1);
    expect(r.sessions.map((s) => s.id)).toEqual(['s2']);
  });

  it('filters by tag', () => {
    expect(applyFilters(data, { ...base, tags: ['sunday'] }).entries).toHaveLength(1);
  });

  it('groups by site and by week', () => {
    expect(groupData(data, 'site').map((g) => g.key).sort()).toEqual(['CoinPoker', 'GGPoker', 'WPT Global']);
    const weeks = groupData(data, 'week');
    expect(weeks).toHaveLength(2);
    expect(weeks[0].stats.tournaments).toBe(2);
  });

  it('cumulative profit and downswing', () => {
    const pts = cumulativeProfit(data);
    expect(pts.map((p) => p.value)).toEqual([-54, -108, 338]);
    expect(maxDownswing(pts)).toBe(108);
  });

  it('top results', () => {
    const { best, worst } = topResults(data.entries, 5);
    expect(best).toHaveLength(1);
    expect(worst).toHaveLength(2);
  });
});

describe('dates', () => {
  it('weeks start on Monday', () => {
    expect(startOfWeek('2026-11-08')).toBe('2026-11-02'); // Sunday -> Monday
    expect(weekRange('2026-11-02')).toEqual({ from: '2026-11-02', to: '2026-11-08' });
  });

  it('month helpers', () => {
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-01');
  });
});

describe('hourly guard', () => {
  it('hides hourly for sessions under 15 minutes', () => {
    const short = session('short', '2026-11-02T10:00:00.000Z', 0.1);
    expect(computeStats([entry('short')], [short]).hourly).toBeNull();
  });
});

describe('session cashes box (amounts added one by one)', () => {
  const sa = session('la', new Date(2026, 10, 2, 18).toISOString(), 4, { cashes: [5, 10, 8] });
  const sb = session('lb', new Date(2026, 10, 3, 18).toISOString(), 2, { lumpSumWon: 277 });
  const data = {
    sessions: [sa, sb],
    entries: [
      entry('la', { site: 'GGPoker' }), // -54
      entry('la', { site: 'WPT Global' }), // -54
      entry('lb', { site: 'GGPoker', cashWon: 100 }), // +46
    ],
  };

  it('adds up the cashes, plus an older single total', () => {
    const st = computeStats(data.entries, data.sessions);
    expect(st.lumpSum).toBe(23 + 277);
    expect(st.profit).toBe(23 + 277 + 100 - 54 * 3);
  });

  it("doesn't change ITM (only tournaments with a result entered count)", () => {
    expect(computeStats(data.entries.slice(0, 2), [sa]).itm).toBe(0);
    expect(computeStats(data.entries, data.sessions).itm).toBe(1);
  });

  it('is in time groupings but not in per-site breakdowns', () => {
    const days = groupData(data, 'day');
    expect(days[0].stats.profit).toBe(23 - 108);
    const total = groupData(data, 'site').reduce((sum, g) => sum + g.stats.profit, 0);
    expect(total).toBe(100 - 54 * 3);
  });

  it('appears in the profit chart after its session', () => {
    expect(cumulativeProfit(data).map((p) => p.value)).toEqual([-54, -108, -85, -39, 238]);
  });
});

describe('biggest score', () => {
  it('includes amounts added in the Cashes box', () => {
    const s = session('bx', new Date(2026, 10, 2, 18).toISOString(), 3, { cashes: [5, 120, 8] });
    const st = computeStats([entry('bx', { cashWon: 60 })], [s]);
    expect(st.biggestScore).toBe(120);
  });
  it('uses the tournament result when it is bigger', () => {
    const s = session('by', new Date(2026, 10, 2, 18).toISOString(), 3, { cashes: [20] });
    const st = computeStats([entry('by', { cashWon: 300 })], [s]);
    expect(st.biggestScore).toBe(300);
  });
});

describe('past session added as totals', () => {
  const past = (id: string, extra: Partial<Session>) => ({ ...session(id, new Date(2026, 10, 25, 18).toISOString(), 0), ...extra });

  it('counts buy-ins and cashes in profit and ROI', () => {
    const s = past('p1', { lumpBuyIns: 200, lumpSumWon: 350, lumpTournaments: 10 });
    const st = computeStats([], [s]);
    expect(st.totalCost).toBe(200);
    expect(st.winnings).toBe(350);
    expect(st.profit).toBe(150);
    expect(st.roi).toBeCloseTo(0.75);
    expect(st.tournaments).toBe(10);
    expect(st.abi).toBeCloseTo(20);
  });

  it('leaves the ABI alone when the number of tournaments is unknown', () => {
    const s = past('p2', { lumpBuyIns: 500, lumpSumWon: 0 });
    const st = computeStats([entry('p2', { buyInPrize: 10, buyInRake: 1 })], [s]);
    expect(st.totalCost).toBe(511);
    expect(st.abi).toBeCloseTo(11);
    expect(st.tournaments).toBe(1);
  });

  it('keeps hourly to sessions with playing time', () => {
    const played = session('h1', new Date(2026, 10, 26, 18).toISOString(), 2);
    const st = computeStats([entry('h1', { cashWon: 100 })], [played, past('p3', { lumpBuyIns: 100, lumpSumWon: 1000 })]);
    expect(st.hourly).toBeCloseTo((100 - 54) / 2);
    const withHours = { ...past('p4', { lumpBuyIns: 100, lumpSumWon: 300 }), endedAt: new Date(2026, 10, 25, 22).toISOString() };
    expect(computeStats([], [withHours]).hourly).toBeCloseTo(200 / 4);
  });

  it('shows in the profit chart and not in per-site breakdowns', () => {
    const data = { sessions: [past('p5', { lumpBuyIns: 100, lumpSumWon: 40 })], entries: [] as Entry[] };
    expect(cumulativeProfit(data).map((p) => p.value)).toEqual([-60]);
    expect(groupData(data, 'site')).toEqual([]);
    expect(groupData(data, 'day')[0].stats.profit).toBe(-60);
  });
});
