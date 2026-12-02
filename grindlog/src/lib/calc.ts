import type { Entry, GroupBy, ReportFilters, Session } from '../types';
import { dateKey, fromKey, inRange, monthLabel, startOfMonth, startOfWeek, type Range } from './dates';

// ---------- per entry ----------

export const buyIn = (e: Entry) => e.buyInPrize + e.buyInRake;
/** Number of bullets fired (first entry + re-entries). */
export const bullets = (e: Entry) => 1 + Math.max(0, e.reEntries);
export const entryCost = (e: Entry) => buyIn(e) * bullets(e) + e.addOnCost;
export const entryWinnings = (e: Entry) => e.cashWon + e.bountiesWon + e.ticketValue;
export const entryProfit = (e: Entry) => entryWinnings(e) - entryCost(e);
export const entryRake = (e: Entry) => e.buyInRake * bullets(e);
/** In the money = cashed or won a ticket (bounties alone don't count). */
export const isItm = (e: Entry) => e.cashWon > 0 || e.ticketValue > 0;
/** Final table = top 9, when the field was bigger than one table. */
export const isFinalTable = (e: Entry) =>
  e.finish != null && e.finish <= 9 && (e.fieldSize == null || e.fieldSize > 9);
export const isWin = (e: Entry) => e.finish === 1;

// ---------- per session ----------

export function sessionHours(s: Session, now: number = Date.now()): number {
  const end = s.endedAt ? new Date(s.endedAt).getTime() : now;
  const ms = end - new Date(s.startedAt).getTime();
  return Math.max(0, ms / 3_600_000 - s.breakMinutes / 60);
}

export const sessionDay = (s: Session) => dateKey(s.startedAt);

/** Cashes added in the session's Cashes box (not tied to a tournament). */
export const sessionCashes = (s: Session) => (s.cashes ?? []).filter((c) => c > 0);

/** Buy-ins entered as one total for a past session. */
export const sessionLumpBuyIns = (s: Session) => Math.max(0, s.lumpBuyIns ?? 0);
export const sessionLumpTournaments = (s: Session) => Math.max(0, Math.round(s.lumpTournaments ?? 0));

/** Session winnings not tied to a tournament: the Cashes box total (plus any older single total). */
export const sessionLump = (s: Session) =>
  sessionCashes(s).reduce((a, b) => a + b, 0) + Math.max(0, s.lumpSumWon ?? 0);

// ---------- aggregate ----------

export interface Stats {
  sessions: number;
  tournaments: number;
  bullets: number;
  reEntryRate: number;
  totalCost: number;
  cash: number;
  bounties: number;
  tickets: number;
  /** Winnings entered as one session total (not per tournament). */
  lumpSum: number;
  winnings: number;
  profit: number;
  roi: number | null;
  abi: number | null;
  itm: number;
  itmPct: number | null;
  finalTables: number;
  wins: number;
  rake: number;
  rakePct: number | null;
  biggestScore: number;
  bountyShare: number | null;
  hours: number;
  hourly: number | null;
  tournamentsPerHour: number | null;
}

/** Minimum playing time before hourly stats are shown. */
export const MIN_HOURS = 0.25;

const ratio = (a: number, b: number) => (b > 0 ? a / b : null);

/** Biggest single score: the best tournament result or the biggest amount added in a session's Cashes box. */
function biggestScoreOf(best: Entry | null, cashes: number[]): number {
  const bestEntry = best ? entryWinnings(best) : 0;
  const bestCash = cashes.length ? Math.max(...cashes) : 0;
  return Math.max(bestEntry, bestCash);
}

/**
 * `includeLump`: add the sessions' one-total winnings. Off for breakdowns by site, format, speed,
 * buy-in level or tournament, where a session total can't be split and would be counted twice.
 */
export function computeStats(entries: Entry[], sessions: Session[], now: number = Date.now(), includeLump = true): Stats {
  let bulletCount = 0;
  let totalCost = 0;
  let cash = 0;
  let bounties = 0;
  let tickets = 0;
  let itm = 0;
  let finalTables = 0;
  let wins = 0;
  let rake = 0;
  let biggest: Entry | null = null;

  for (const e of entries) {
    bulletCount += bullets(e);
    totalCost += entryCost(e);
    cash += e.cashWon;
    bounties += e.bountiesWon;
    tickets += e.ticketValue;
    rake += entryRake(e);
    if (isItm(e)) itm++;
    if (isFinalTable(e)) finalTables++;
    if (isWin(e)) wins++;
    if (entryWinnings(e) > 0 && (!biggest || entryWinnings(e) > entryWinnings(biggest))) biggest = e;
  }

  // Tournaments entered one by one; ITM %, re-entry rate and rake % are based on these only.
  const entryTournaments = entries.length;
  const entryCostTotal = totalCost;
  let abiCost = totalCost;

  // Past sessions added as totals (buy-ins, cashes, optional tournament count).
  let lumpTournaments = 0;
  let noHoursProfit = 0;
  if (includeLump) {
    for (const s of sessions) {
      const cost = sessionLumpBuyIns(s);
      const n = sessionLumpTournaments(s);
      totalCost += cost;
      lumpTournaments += n;
      // Without a tournament count, these buy-ins can't be averaged into the ABI.
      if (n > 0) abiCost += cost;
      if ((cost > 0 || s.lumpSumWon) && sessionHours(s, now) <= 0) noHoursProfit += sessionLump(s) - cost;
    }
    bulletCount += lumpTournaments;
  }

  const lumpSum = includeLump ? sessions.reduce((sum, s) => sum + sessionLump(s), 0) : 0;
  const winnings = cash + bounties + tickets + lumpSum;
  const profit = winnings - totalCost;
  const hours = sessions.reduce((sum, s) => sum + sessionHours(s, now), 0);
  const tournaments = entryTournaments + lumpTournaments;
  // Hourly leaves out past sessions saved without playing time.
  const hourlyProfit = profit - noHoursProfit;

  return {
    sessions: sessions.length,
    tournaments,
    bullets: bulletCount,
    reEntryRate: entryTournaments ? (bulletCount - lumpTournaments - entryTournaments) / entryTournaments : 0,
    totalCost,
    cash,
    bounties,
    tickets,
    lumpSum,
    winnings,
    profit,
    roi: ratio(profit, totalCost),
    // ABI = average buy-in per bullet: every re-entry counts as another buy-in.
    abi: ratio(abiCost, bulletCount),
    itm,
    itmPct: ratio(itm, entryTournaments),
    finalTables,
    wins,
    rake,
    rakePct: ratio(rake, entryCostTotal),
    biggestScore: biggestScoreOf(biggest, includeLump ? sessions.flatMap(sessionCashes) : []),
    bountyShare: ratio(bounties, winnings),
    hours,
    // Per-hour numbers are meaningless for very short sessions, so need at least 15 minutes.
    hourly: hours >= MIN_HOURS ? ratio(hourlyProfit, hours) : null,
    tournamentsPerHour: hours >= MIN_HOURS ? ratio(tournaments, hours) : null,
  };
}

// ---------- filtering ----------

export interface Dataset {
  sessions: Session[];
  entries: Entry[];
}

/** Entries are dated by the day their session started. */
export function filterByRange(data: Dataset, range: Range): Dataset {
  const sessions = data.sessions.filter((s) => inRange(sessionDay(s), range));
  const ids = new Set(sessions.map((s) => s.id));
  return { sessions, entries: data.entries.filter((e) => ids.has(e.sessionId)) };
}

export function applyFilters(data: Dataset, f: ReportFilters): Dataset {
  let { sessions } = filterByRange(data, f);
  if (f.tags.length) sessions = sessions.filter((s) => f.tags.some((t) => s.tags.includes(t)));
  const ids = new Set(sessions.map((s) => s.id));
  const entries = data.entries.filter(
    (e) =>
      ids.has(e.sessionId) &&
      (!f.sites.length || f.sites.includes(e.site)) &&
      (!f.formats.length || f.formats.includes(e.format)) &&
      (!f.speeds.length || f.speeds.includes(e.speed)) &&
      (!f.bounties.length || f.bounties.includes(e.bounty)) &&
      (f.minBuyIn == null || buyIn(e) >= f.minBuyIn) &&
      (f.maxBuyIn == null || buyIn(e) <= f.maxBuyIn),
  );
  // If entry-level filters are active, only count sessions that still have entries (for hours).
  const entryFiltered =
    f.sites.length || f.formats.length || f.speeds.length || f.bounties.length || f.minBuyIn != null || f.maxBuyIn != null;
  if (entryFiltered) {
    const used = new Set(entries.map((e) => e.sessionId));
    sessions = sessions.filter((s) => used.has(s.id));
  }
  return { sessions, entries };
}

// ---------- grouping ----------

export const TIERS = [
  { max: 11, label: 'Micro (≤11)' },
  { max: 55, label: 'Low (11–55)' },
  { max: 215, label: 'Mid (55–215)' },
  { max: Infinity, label: 'High (215+)' },
];

export function tierOf(e: Entry): string {
  const b = buyIn(e);
  return TIERS.find((t) => b <= t.max)!.label;
}

export interface Group {
  key: string;
  label: string;
  stats: Stats;
}

export function groupData(data: Dataset, by: GroupBy, now: number = Date.now()): Group[] {
  const sessionById = new Map(data.sessions.map((s) => [s.id, s]));
  const timeKey = (s: Session): [string, string] => {
    const day = sessionDay(s);
    if (by === 'day') return [day, fromKey(day).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })];
    if (by === 'week') {
      const w = startOfWeek(day);
      return [w, 'Week of ' + fromKey(w).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })];
    }
    const m = startOfMonth(day);
    return [m, monthLabel(m)];
  };
  const entryKey = (e: Entry): [string, string] => {
    switch (by) {
      case 'site':
        return [e.site, e.site];
      case 'format':
        return [e.format, e.format];
      case 'speed':
        return [e.speed, e.speed];
      case 'tier': {
        const label = tierOf(e);
        return [String(TIERS.findIndex((t) => t.label === label)), label];
      }
      case 'name':
        return [`${e.site} · ${e.name}`, `${e.name} (${e.site})`];
      default:
        return timeKey(sessionById.get(e.sessionId)!);
    }
  };

  const buckets = new Map<string, { label: string; entries: Entry[]; sessions: Set<Session> }>();
  const bucket = (key: string, label: string) => {
    if (!buckets.has(key)) buckets.set(key, { label, entries: [], sessions: new Set() });
    return buckets.get(key)!;
  };

  const isTime = by === 'day' || by === 'week' || by === 'month';
  if (isTime) {
    for (const s of data.sessions) {
      const [k, l] = timeKey(s);
      bucket(k, l).sessions.add(s);
    }
  }
  for (const e of data.entries) {
    const s = sessionById.get(e.sessionId);
    if (!s) continue;
    const [k, l] = entryKey(e);
    const b = bucket(k, l);
    b.entries.push(e);
    b.sessions.add(s);
  }

  const groups = [...buckets.entries()].map(([key, b]) => ({
    key,
    label: b.label,
    // For non-time groupings, hours of a session are shared by several groups, so hourly is only indicative.
    stats: computeStats(b.entries, [...b.sessions], now, isTime),
  }));
  if (isTime || by === 'tier') groups.sort((a, b) => a.key.localeCompare(b.key));
  else groups.sort((a, b) => b.stats.totalCost - a.stats.totalCost);
  return groups;
}

// ---------- series ----------

export interface Point {
  label: string;
  value: number;
}

/** Entries in play order: by session start, then by when they were registered. */
export function orderedEntries(data: Dataset): Entry[] {
  const start = new Map(data.sessions.map((s) => [s.id, s.startedAt]));
  return [...data.entries].sort(
    (a, b) =>
      (start.get(a.sessionId) ?? '').localeCompare(start.get(b.sessionId) ?? '') ||
      a.createdAt.localeCompare(b.createdAt),
  );
}

export function cumulativeProfit(data: Dataset): Point[] {
  let total = 0;
  const points: Point[] = [];
  const bySession = new Map<string, Entry[]>();
  for (const e of data.entries) bySession.set(e.sessionId, [...(bySession.get(e.sessionId) ?? []), e]);
  // Sessions in order; inside each, tournaments in the order registered, then the session's one-total win.
  for (const s of [...data.sessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    for (const e of (bySession.get(s.id) ?? []).sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
      total += entryProfit(e);
      points.push({ label: `${e.name} (${e.site})`, value: total });
    }
    const net = sessionLump(s) - sessionLumpBuyIns(s);
    if (sessionLump(s) > 0 || sessionLumpBuyIns(s) > 0) {
      total += net;
      points.push({ label: sessionLumpBuyIns(s) > 0 ? 'Session totals' : 'Session total cashes', value: total });
    }
  }
  return points;
}

/** Largest peak-to-trough drop of the running profit. */
export function maxDownswing(points: Point[]): number {
  let peak = 0;
  let worst = 0;
  for (const p of points) {
    peak = Math.max(peak, p.value);
    worst = Math.max(worst, peak - p.value);
  }
  return worst;
}

export function topResults(entries: Entry[], n: number) {
  const sorted = [...entries].sort((a, b) => entryProfit(b) - entryProfit(a));
  return {
    best: sorted.filter((e) => entryProfit(e) > 0).slice(0, n),
    worst: sorted.filter((e) => entryProfit(e) < 0).reverse().slice(0, n),
  };
}

export function distinct<T>(values: T[]): T[] {
  return [...new Set(values)].sort();
}
