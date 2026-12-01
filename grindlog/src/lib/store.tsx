import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppData, Entry, Rakeback, SavedReport, Session, Settings } from '../types';

const STORAGE_KEY = 'grindlog:v1';

export const emptyData = (): AppData => ({
  version: 1,
  sessions: [],
  entries: [],
  rakeback: [],
  settings: { currency: 'USD', startingBankroll: 0 },
  savedReports: [],
});

function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    return { ...emptyData(), ...JSON.parse(raw) };
  } catch {
    return emptyData();
  }
}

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

interface Store {
  data: AppData;
  activeSession: Session | null;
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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(load);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // storage full or blocked: data stays in memory for this visit
    }
  }, [data]);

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
    [data, startSession],
  );

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
