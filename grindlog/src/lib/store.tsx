import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppData, Entry, Rakeback, SavedReport, Session, Settings } from '../types';
import { useDefaults } from './defaults';
import { DATA_TABLE, supabase } from './supabase';

const STORAGE_KEY = 'grindlog:v1';
/** Each account keeps its own copy in this browser, so switching accounts never mixes data. */
const localKey = (userId?: string) => (userId ? `${STORAGE_KEY}:${userId}` : STORAGE_KEY);
const dismissKey = (userId: string) => `grindlog:import-dismissed:${userId}`;

export const emptyData = (): AppData => ({
  version: 1,
  sessions: [],
  entries: [],
  rakeback: [],
  settings: { currency: 'USD', startingBankroll: 0 },
  savedReports: [],
});

function load(key: string): AppData {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return emptyData();
    return { ...emptyData(), ...JSON.parse(raw) };
  } catch {
    return emptyData();
  }
}

/** Turn Supabase database errors into something a person can act on. */
export function explainDbError(error: { message?: string; code?: string }): string {
  const msg = error.message ?? '';
  if (error.code === 'PGRST205' || error.code === '42P01' || /could not find the table|does not exist/i.test(msg))
    return 'The database table is missing. In Supabase open SQL Editor, run the file grindlog/supabase/schema.sql, then click Retry.';
  if (error.code === '42501' || /permission denied|row-level security/i.test(msg))
    return 'The database refused access. Run grindlog/supabase/schema.sql again in the Supabase SQL Editor, then click Retry.';
  if (/failed to fetch|network/i.test(msg)) return "Can't reach the server. Check your internet connection, then click Retry.";
  return msg || 'Unknown error from the server.';
}

const hasData = (d: AppData) => d.sessions.length > 0 || d.entries.length > 0;

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [...list, item];
  const copy = [...list];
  copy[i] = item;
  return copy;
}

/**
 * local: no account, data only in this browser.
 * loading: fetching the account's data. saving / saved: syncing to the account.
 * load-error: couldn't fetch the account's data (nothing is saved until it loads, so the online copy is never overwritten).
 * save-error: the last change didn't reach the server yet.
 */
export type SyncStatus = 'local' | 'loading' | 'saving' | 'saved' | 'load-error' | 'save-error';

interface Store {
  data: AppData;
  activeSession: Session | null;
  sync: SyncStatus;
  /** Plain-language reason when loading or saving failed. */
  syncError: string;
  retrySync: () => void;
  /** Data found in this browser from before the account existed, offered for import once. */
  importOffer: AppData | null;
  acceptImport: () => void;
  dismissImport: () => void;
  startSession: () => Session;
  saveSession: (s: Session) => void;
  deleteSession: (id: string) => void;
  saveEntry: (e: Entry) => void;
  deleteEntry: (id: string) => void;
  saveRakeback: (r: Rakeback) => void;
  deleteRakeback: (id: string) => void;
  saveSettings: (s: Settings) => void;
  saveReport: (r: SavedReport) => void;
  deleteReport: (id: string) => void;
  replaceAll: (d: AppData) => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children, userId }: { children: ReactNode; userId?: string }) {
  const cloud = !!(userId && supabase);
  const defaultCurrency = useDefaults().currency;
  const key = localKey(userId);
  const [data, setData] = useState<AppData>(() => load(key));
  const [sync, setSync] = useState<SyncStatus>(cloud ? 'loading' : 'local');
  const [importOffer, setImportOffer] = useState<AppData | null>(null);
  const [syncError, setSyncError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveAttempt, setSaveAttempt] = useState(0);
  const loaded = useRef(!cloud);
  const skipNextSave = useRef(false);

  // Local copy: instant start, and nothing lost if the connection drops.
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      // storage full or blocked: data stays in memory for this visit
    }
  }, [data, key]);

  // Fetch the account's data once.
  useEffect(() => {
    if (!cloud || !userId || !supabase) return;
    let cancelled = false;
    setSync('loading');
    supabase
      .from(DATA_TABLE)
      .select('data')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data: row, error }) => {
        if (cancelled) return;
        if (error) {
          setSyncError(explainDbError(error));
          setSync('load-error');
          return;
        }
        setSyncError('');
        if (row?.data) {
          skipNextSave.current = true;
          setData({ ...emptyData(), ...(row.data as AppData) });
        } else {
          let dismissed = false;
          try {
            dismissed = localStorage.getItem(dismissKey(userId)) === '1';
          } catch {
            // ignore
          }
          const legacy = load(STORAGE_KEY);
          if (!dismissed && hasData(legacy)) setImportOffer(legacy);
          // A brand-new account starts with the app's default currency.
          setData((d) => (hasData(d) || d.settings.currency === defaultCurrency ? d : { ...d, settings: { ...d.settings, currency: defaultCurrency } }));
        }
        loaded.current = true;
        setSync('saved');
      });
    return () => {
      cancelled = true;
    };
  }, [cloud, userId, loadAttempt]);

  // Save every change to the account, a moment after the last edit.
  useEffect(() => {
    if (!cloud || !userId || !supabase || !loaded.current) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    setSync('saving');
    const client = supabase;
    const t = setTimeout(() => {
      client
        .from(DATA_TABLE)
        .upsert({ user_id: userId, data, updated_at: new Date().toISOString() })
        .then(({ error }) => {
          setSyncError(error ? explainDbError(error) : '');
          setSync(error ? 'save-error' : 'saved');
        });
    }, 800);
    return () => clearTimeout(t);
  }, [data, cloud, userId, saveAttempt]);

  // Warn before closing the window while a change is still on its way.
  useEffect(() => {
    if (sync !== 'saving' && sync !== 'save-error') return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [sync]);

  const startSession = useCallback(() => {
    const s: Session = {
      id: newId(),
      startedAt: new Date().toISOString(),
      endedAt: null,
      breakMinutes: 0,
      notes: '',
      tags: [],
      mentalBefore: null,
      mentalAfter: null,
      tilt: false,
    };
    setData((d) => ({ ...d, sessions: [...d.sessions, s] }));
    return s;
  }, []);

  const store = useMemo<Store>(
    () => ({
      data,
      activeSession: data.sessions.find((s) => !s.endedAt) ?? null,
      sync,
      syncError,
      retrySync: () => (sync === 'load-error' ? setLoadAttempt((n) => n + 1) : setSaveAttempt((n) => n + 1)),
      importOffer,
      acceptImport: () => {
        if (importOffer) setData(importOffer);
        setImportOffer(null);
      },
      dismissImport: () => {
        try {
          if (userId) localStorage.setItem(dismissKey(userId), '1');
        } catch {
          // ignore
        }
        setImportOffer(null);
      },
      startSession,
      saveSession: (s) => setData((d) => ({ ...d, sessions: upsert(d.sessions, s) })),
      deleteSession: (id) =>
        setData((d) => ({
          ...d,
          sessions: d.sessions.filter((s) => s.id !== id),
          entries: d.entries.filter((e) => e.sessionId !== id),
        })),
      saveEntry: (e) => setData((d) => ({ ...d, entries: upsert(d.entries, e) })),
      deleteEntry: (id) => setData((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) })),
      saveRakeback: (r) => setData((d) => ({ ...d, rakeback: upsert(d.rakeback, r) })),
      deleteRakeback: (id) => setData((d) => ({ ...d, rakeback: d.rakeback.filter((r) => r.id !== id) })),
      saveSettings: (settings) => setData((d) => ({ ...d, settings })),
      saveReport: (r) => setData((d) => ({ ...d, savedReports: upsert(d.savedReports, r) })),
      deleteReport: (id) => setData((d) => ({ ...d, savedReports: d.savedReports.filter((r) => r.id !== id) })),
      replaceAll: (next) => setData({ ...emptyData(), ...next }),
    }),
    [data, startSession, sync, syncError, importOffer, userId],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
