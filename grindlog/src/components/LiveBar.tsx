import { useState, type ReactNode } from 'react';
import { sessionCashes, entryWinnings, type Stats } from '../lib/calc';
import { formatHours } from '../lib/dates';
import { pct, tone, useMoney } from '../lib/format';
import { useStore } from '../lib/store';
import { useDefaults } from '../lib/defaults';
import type { Entry, Session } from '../types';

type Money = ReturnType<typeof useMoney>;

interface LiveItem {
  key: string;
  label: string;
  render: (ctx: { stats: Stats; session: Session; entries: Entry[]; money: Money }) => ReactNode;
}

/** Everything the live session bar can show. */
export const LIVE_ITEMS: LiveItem[] = [
  { key: 'tournaments', label: 'Tournaments', render: ({ stats }) => stats.tournaments },
  { key: 'bullets', label: 'Bullets', render: ({ stats }) => stats.bullets },
  { key: 'invested', label: 'Invested', render: ({ stats, money }) => money(stats.totalCost) },
  { key: 'abi', label: 'ABI', render: ({ stats, money }) => money(stats.abi) },
  { key: 'won', label: 'Won', render: ({ stats, money }) => money(stats.winnings) },
  { key: 'profit', label: 'Profit', render: ({ stats, money }) => <span className={tone(stats.profit)}>{money(stats.profit)}</span> },
  { key: 'roi', label: 'ROI', render: ({ stats }) => <span className={tone(stats.roi)}>{pct(stats.roi)}</span> },
  { key: 'time', label: 'Time played', render: ({ stats }) => formatHours(stats.hours) },
  { key: 'hourly', label: 'Hourly', render: ({ stats, money }) => <span className={tone(stats.hourly)}>{money(stats.hourly)}</span> },
  {
    key: 'cashes',
    label: 'Cashes',
    render: ({ session, entries }) => sessionCashes(session).length + entries.filter((e) => entryWinnings(e) > 0).length,
  },
  { key: 'biggest', label: 'Biggest score', render: ({ stats, money }) => money(stats.biggestScore) },
  { key: 'reEntryRate', label: 'Re-entry rate', render: ({ stats }) => pct(stats.reEntryRate) },
];

export function useLiveStats(): [string[], (keys: string[]) => void] {
  const { data, saveSettings } = useStore();
  const defaults = useDefaults();
  const keys = data.settings.liveStats ?? defaults.liveStats;
  return [keys, (next) => saveSettings({ ...data.settings, liveStats: next })];
}

/** Tick boxes to choose the live bar's items (used in the bar itself and on the Settings page). */
export function LiveStatsPicker() {
  const [keys, setKeys] = useLiveStats();
  const { data, saveSettings } = useStore();
  const toggle = (key: string, on: boolean) =>
    // Keep the fixed order of LIVE_ITEMS so the bar doesn't jump around.
    setKeys(LIVE_ITEMS.map((i) => i.key).filter((k) => (k === key ? on : keys.includes(k))));
  return (
    <div className="live-picker">
      <div className="chips">
        {LIVE_ITEMS.map((i) => {
          const on = keys.includes(i.key);
          return (
            <button key={i.key} type="button" className={on ? 'chip on' : 'chip'} aria-pressed={on} onClick={() => toggle(i.key, !on)}>
              {i.label}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="link small"
        disabled={!data.settings.liveStats}
        onClick={() => saveSettings({ ...data.settings, liveStats: undefined })}
      >
        Reset to default
      </button>
    </div>
  );
}

/** The bar at the top of a session, showing the items the player chose. */
export function LiveBar({ stats, session, entries }: { stats: Stats; session: Session; entries: Entry[] }) {
  const money = useMoney();
  const [keys] = useLiveStats();
  const [editing, setEditing] = useState(false);
  const items = LIVE_ITEMS.filter((i) => keys.includes(i.key));

  return (
    <div className="card live-bar">
      <div className="live-bar-head">
        <span className="muted small">{editing ? 'Choose what this bar shows:' : ''}</span>
        <button type="button" className="small-btn" aria-expanded={editing} onClick={() => setEditing(!editing)}>
          {editing ? 'Done' : 'Customize'}
        </button>
      </div>
      {editing && <LiveStatsPicker />}
      {items.length ? (
        <div className="live-strip">
          {items.map((i) => (
            <div key={i.key}>
              <span className="stat-label">{i.label}</span>
              <strong>{i.render({ stats, session, entries, money })}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted small">Nothing selected. Click Customize to choose what to show.</p>
      )}
    </div>
  );
}
