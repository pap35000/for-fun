import { Link } from 'react-router-dom';
import { EditFieldsPicker } from '../components/EditFieldsPicker';
import { ResetAllCard } from '../components/ResetAllCard';
import { LiveStatsPicker } from '../components/LiveBar';
import { EXTRA, MAIN } from '../components/StatsGrid';
import { useHiddenStats } from '../lib/settings';
import { useStore } from '../lib/store';
import { DEFAULT_HIDDEN_STATS } from '../types';

const DESCRIPTIONS: Record<string, string> = {
  profit: 'Total won minus total buy-ins',
  roi: 'Profit as a % of buy-ins',
  abi: 'Average buy-in per bullet',
  tournaments: 'Number of tournaments registered',
  itmPct: 'Share of tournaments with a cash entered on them',
  hours: 'Playing time, minus breaks',
  hourly: 'Profit per hour played',
  totalCost: 'Everything spent on buy-ins, re-entries and add-ons',
  bullets: 'Entries including re-entries',
  reEntryRate: 'Re-entries per tournament',
  finalTables: 'Top 9 finishes in fields bigger than 9',
  wins: 'Tournaments won',
  biggestScore: 'Largest single cash',
  bountyShare: 'Bounties as a % of everything won',
  rake: 'Total rake paid',
  rakePct: 'Rake as a % of buy-ins',
  tournamentsPerHour: 'Tournaments played per hour',
};

export function Settings() {
  const { data, saveSettings } = useStore();
  const hidden = useHiddenStats();
  const isDefault = !data.settings.hiddenStats;

  const toggle = (key: string, show: boolean) => {
    const next = new Set(hidden);
    if (show) next.delete(key);
    else next.add(key);
    saveSettings({ ...data.settings, hiddenStats: [...next] });
  };

  const group = (title: string, metrics: typeof MAIN) => (
    <fieldset className="stat-toggles">
      <legend>{title}</legend>
      {metrics.map((m) => (
        <label className="check toggle-row" key={m.key}>
          <input id={`show-${m.key}`} type="checkbox" checked={!hidden.has(m.key)} onChange={(e) => toggle(m.key, e.target.checked)} />
          <span>
            <strong>{m.label}</strong>
            <span className="muted small"> · {DESCRIPTIONS[m.key] ?? ''}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );

  return (
    <div className="page">
      <h1>Settings</h1>

      <div className="card">
        <h3>Stats to show</h3>
        <p className="muted small">
          Choose which stats appear on your home screen, session reports and weekly, monthly and custom reports. Switching one off only hides it: nothing
          is lost, and you can switch it back on at any time.
        </p>
        <div className="two-col">
          {group('Main stats (home screen and reports)', MAIN)}
          {group('Extra stats (reports)', EXTRA)}
        </div>
        <div className="actions">
          <button
            disabled={isDefault}
            onClick={() => saveSettings({ ...data.settings, hiddenStats: undefined })}
            title={`Default hides: ${DEFAULT_HIDDEN_STATS.length} stats`}
          >
            Reset to default
          </button>
        </div>
      </div>

      <div className="card">
        <h3>Live session bar</h3>
        <p className="muted small">
          Choose what the bar at the top of a running session shows. You can also change this during a session with its Customize button.
        </p>
        <LiveStatsPicker />
      </div>

      <div className="card">
        <h3>Edit / result form</h3>
        <p className="muted small">
          Choose which fields appear when you edit a tournament. Site, tournament and format are always shown. Hidden fields keep what's already saved.
        </p>
        <EditFieldsPicker />
      </div>

      <div className="card">
        <h3>Bankroll and currency</h3>
        <p className="muted small">
          Starting bankroll, currency and rakeback are on the <Link to="/bankroll">Bankroll</Link> page.
        </p>
      </div>

      <ResetAllCard />
    </div>
  );
}
