import { Link, useSearchParams } from 'react-router-dom';
import { EditFieldsPicker } from '../components/EditFieldsPicker';
import { RegisterFieldsPicker } from '../components/RegisterFieldsPicker';
import { useTips } from '../components/Tip';
import { ResetAllCard } from '../components/ResetAllCard';
import { LiveStatsPicker } from '../components/LiveBar';
import { EXTRA, MAIN } from '../components/StatsGrid';
import { useHiddenStats } from '../lib/settings';
import { useStore } from '../lib/store';
import { useDefaults } from '../lib/defaults';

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

const TABS = [
  ['stats', 'Stats'],
  ['session', 'Session'],
  ['bankroll', 'Bankroll'],
  ['account', 'Account'],
] as const;
type Tab = (typeof TABS)[number][0];

export function Settings() {
  const { data, saveSettings } = useStore();
  const hidden = useHiddenStats();
  const defaults = useDefaults();
  const tips = useTips();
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

  const [params, setParams] = useSearchParams();
  const tab = (TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'stats') as Tab;

  return (
    <div className="page">
      <h1>Settings</h1>
      <div className="tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => setParams({ tab: key })}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'stats' && (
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
              title={`Default hides: ${defaults.hiddenStats.length} stats`}
            >
              Reset to default
            </button>
          </div>
        </div>
      )}

      {tab === 'session' && (
        <>
          <div className="card">
            <h3>Live session bar</h3>
            <p className="muted small">
              Choose what the bar at the top of a running session shows. You can also change this during a session with its Customize button.
            </p>
            <LiveStatsPicker />
          </div>

          <div className="card">
            <h3>Tournament list</h3>
            <label className="inline-select">
              <span>Tournaments per page</span>
              <select
                id="settings-page-size"
                value={data.settings.tablePageSize ?? defaults.tablePageSize}
                onChange={(e) => saveSettings({ ...data.settings, tablePageSize: Number(e.target.value) })}
              >
                {[10, 20, 50, 0].map((n) => (
                  <option key={n} value={n}>
                    {n ? `${n} per page` : 'All (scroll)'}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted small">Favourites (★) are always at the top, then the newest tournaments.</p>
          </div>

          <div className="card">
            <h3>Register a tournament</h3>
            <p className="muted small">Choose the extra fields shown when registering. Site and tournament are always there.</p>
            <RegisterFieldsPicker />
          </div>

          <div className="card">
            <h3>Tips</h3>
            <p className="muted small">The first-time hints on the home and session screens.</p>
            <div className="actions">
              <button disabled={!tips.anyClosed} onClick={tips.reset}>
                Show tips again
              </button>
            </div>
          </div>

          <div className="card">
            <h3>Edit / result form</h3>
            <p className="muted small">
              Choose which fields appear when you edit a tournament. Site, tournament and format are always shown. Hidden fields keep what's already saved.
            </p>
            <EditFieldsPicker />
          </div>
        </>
      )}

      {tab === 'bankroll' && (
        <div className="card">
          <h3>Bankroll and currency</h3>
          <div className="form-grid">
            <label>
              <span>Starting bankroll</span>
              <input
                id="settings-bankroll"
                inputMode="decimal"
                value={data.settings.startingBankroll || ''}
                placeholder="0"
                onChange={(e) => saveSettings({ ...data.settings, startingBankroll: parseFloat(e.target.value) || 0 })}
              />
            </label>
            <label>
              <span>Currency</span>
              <select id="settings-currency" value={data.settings.currency} onChange={(e) => saveSettings({ ...data.settings, currency: e.target.value })}>
                {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'USDT'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <p className="muted small">
            Bankroll = starting bankroll + tournament profit + rakeback. Rakeback and backups are on the <Link to="/bankroll">Bankroll</Link> page.
          </p>
        </div>
      )}

      {tab === 'account' && <ResetAllCard />}
    </div>
  );
}
