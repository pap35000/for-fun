export const FORMATS = ['MTT', 'SNG', 'Spin', 'Satellite'] as const;
export const SPEEDS = ['Regular', 'Turbo', 'Hyper'] as const;
export const BOUNTY_TYPES = ['None', 'PKO', 'Mystery'] as const;

export type Format = (typeof FORMATS)[number];
export type Speed = (typeof SPEEDS)[number];
export type BountyType = (typeof BOUNTY_TYPES)[number];

/** One tournament played inside a session. Money values are in the app currency. */
export interface Entry {
  id: string;
  sessionId: string;
  site: string;
  name: string;
  format: Format;
  speed: Speed;
  bounty: BountyType;
  /** Part of the buy-in that goes to the prize pool, e.g. 50 in "$50 + $4". */
  buyInPrize: number;
  /** Rake part of the buy-in, e.g. 4 in "$50 + $4". */
  buyInRake: number;
  /** Extra bullets after the first entry. */
  reEntries: number;
  /** Total spent on add-ons / rebuys. */
  addOnCost: number;
  fieldSize: number | null;
  finish: number | null;
  cashWon: number;
  bountiesWon: number;
  /** Value of satellite tickets won. */
  ticketValue: number;
  notes: string;
  createdAt: string;
  /** Starred in the session's list: shown at the top. */
  favorite?: boolean;
}

export interface Session {
  id: string;
  startedAt: string;
  endedAt: string | null;
  breakMinutes: number;
  notes: string;
  tags: string[];
  /** 1-5 */
  mentalBefore: number | null;
  /** 1-5 */
  mentalAfter: number | null;
  tilt: boolean;
  /**
   * Cashes added one by one in the session's Cashes box (5, then 10, then 8...): one number per cashed tournament.
   * Count in profit, ROI and hourly, but not in ITM, best results or per-site/format breakdowns.
   */
  cashes?: number[];
  /** Older single "session total" (kept so earlier data still counts). */
  lumpSumWon?: number;
  /** Total buy-ins of a session added afterwards as totals ("Add past session"), not per tournament. */
  lumpBuyIns?: number;
  /** Number of tournaments in that past session, if known (used for ABI and tournament counts). */
  lumpTournaments?: number;
}

export interface Rakeback {
  id: string;
  /** yyyy-mm-dd */
  date: string;
  site: string;
  amount: number;
  note: string;
}

export interface Settings {
  currency: string;
  startingBankroll: number;
  /** Stats the player chose not to see. Missing means the default (DEFAULT_HIDDEN_STATS). */
  hiddenStats?: string[];
  /** What the bar at the top of a live session shows, in order. Missing means DEFAULT_LIVE_STATS. */
  liveStats?: string[];
  /** Fields shown when editing a tournament. Missing means all of EDIT_FIELD_KEYS. */
  editFields?: string[];
  /** Tournaments per page in a session's list: 10, 20, 50, or 0 for all (scrolling). Missing means 10. */
  tablePageSize?: number;
  /** Extra fields of the "Register a tournament" form (site and tournament are always shown). Missing means ['format']. */
  registerFields?: string[];
  /** First-time tips the player has closed ('all' hides every tip). */
  seenTips?: string[];
  /** The ABI the player plans to play, for the buy-in planner on the Bankroll page. */
  targetAbi?: number;
  /** How many buy-ins the player wants to keep, for the planner. Missing means 100. */
  targetBuyIns?: number;
}

/** Hidden until the player switches them on in Settings. */
export const DEFAULT_HIDDEN_STATS = ['finalTables', 'wins', 'bountyShare', 'rake', 'rakePct'];

/** Optional fields of the Edit / result form (site, tournament and format are always shown). */
export const EDIT_FIELD_KEYS = ['speed', 'bounty', 'buyInRake', 'fieldSize', 'reEntries', 'addOnCost', 'finish', 'cashWon', 'bountiesWon', 'ticketValue', 'notes'];

/** The live session bar's default items. */
export const DEFAULT_LIVE_STATS = ['tournaments', 'bullets', 'invested', 'abi', 'won', 'profit', 'roi'];

export const GROUP_BYS = ['day', 'week', 'month', 'site', 'format', 'speed', 'tier', 'name'] as const;
export type GroupBy = (typeof GROUP_BYS)[number];

export interface ReportFilters {
  /** yyyy-mm-dd, inclusive */
  from: string;
  /** yyyy-mm-dd, inclusive */
  to: string;
  sites: string[];
  formats: Format[];
  speeds: Speed[];
  bounties: BountyType[];
  minBuyIn: number | null;
  maxBuyIn: number | null;
  tags: string[];
}

export interface SavedReport {
  id: string;
  name: string;
  filters: ReportFilters;
  groupBy: GroupBy;
}

export interface AppData {
  version: 1;
  sessions: Session[];
  entries: Entry[];
  rakeback: Rakeback[];
  settings: Settings;
  savedReports: SavedReport[];
}
