import { createContext, useContext, type ReactNode } from 'react';
import { DEFAULT_HIDDEN_STATS, DEFAULT_LIVE_STATS, EDIT_FIELD_KEYS } from '../types';

/** Settings a player gets until they change them. An admin can change these for everyone (Admin → Defaults). */
export interface AppDefaults {
  hiddenStats: string[];
  liveStats: string[];
  editFields: string[];
  tablePageSize: number;
  currency: string;
}

export const BUILT_IN_DEFAULTS: AppDefaults = {
  hiddenStats: DEFAULT_HIDDEN_STATS,
  liveStats: DEFAULT_LIVE_STATS,
  editFields: EDIT_FIELD_KEYS,
  tablePageSize: 10,
  currency: 'USD',
};

/** Admin-saved defaults on top of the built-in ones (ignores anything malformed). */
export function mergeDefaults(saved: unknown): AppDefaults {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<Record<keyof AppDefaults, unknown>>;
  const list = (v: unknown, fallback: string[]) => (Array.isArray(v) && v.every((x) => typeof x === 'string') ? (v as string[]) : fallback);
  return {
    hiddenStats: list(s.hiddenStats, BUILT_IN_DEFAULTS.hiddenStats),
    liveStats: list(s.liveStats, BUILT_IN_DEFAULTS.liveStats),
    editFields: list(s.editFields, BUILT_IN_DEFAULTS.editFields),
    tablePageSize: [0, 10, 20, 50].includes(s.tablePageSize as number) ? (s.tablePageSize as number) : BUILT_IN_DEFAULTS.tablePageSize,
    currency: typeof s.currency === 'string' && s.currency ? s.currency : BUILT_IN_DEFAULTS.currency,
  };
}

const DefaultsContext = createContext<AppDefaults>(BUILT_IN_DEFAULTS);

export function DefaultsProvider({ value, children }: { value: AppDefaults; children: ReactNode }) {
  return <DefaultsContext.Provider value={value}>{children}</DefaultsContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useDefaults = () => useContext(DefaultsContext);
