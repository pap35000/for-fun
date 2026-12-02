import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChipToggle } from '../components/ChipToggle';
import { ConfirmButton } from '../components/ConfirmButton';
import { EDIT_FIELD_LABELS } from '../components/EditFieldsPicker';
import { LIVE_ITEMS } from '../components/LiveBar';
import { EXTRA, MAIN } from '../components/StatsGrid';
import {
  deleteUser,
  fetchActivity,
  fetchUsers,
  lastActiveOf,
  overview,
  saveAnnouncement,
  saveDefaults,
  setBlocked,
  type ActivityDay,
  type AdminUser,
} from '../lib/admin';
import { useAppConfig } from '../lib/appConfigContext';
import { BUILT_IN_DEFAULTS, type AppDefaults } from '../lib/defaults';
import { makeMoney } from '../lib/format';
import { ageOn } from '../lib/profile';
import { EDIT_FIELD_KEYS } from '../types';
import { useIsAdmin, useProfile } from './ProfileGate';

const TABS = [
  ['overview', 'Overview'],
  ['players', 'Players'],
  ['defaults', 'Defaults'],
  ['announcement', 'Announcement'],
] as const;
type Tab = (typeof TABS)[number][0];

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '–');
const usd = makeMoney('USD');

export function Admin() {
  const admin = useIsAdmin();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'overview') as Tab;
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [activity, setActivity] = useState<ActivityDay[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [u, a] = await Promise.all([fetchUsers(), fetchActivity(30)]);
      setUsers(u);
      setActivity(a);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    if (admin) load();
  }, [admin, load]);

  if (!admin)
    return (
      <div className="page">
        <h1>Admin</h1>
        <p className="muted">This page is only for admins.</p>
      </div>
    );

  return (
    <div className="page">
      <div className="section-head">
        <h1>Admin</h1>
        <button className="small-btn" onClick={load}>
          Refresh
        </button>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => setParams({ tab: key })}>
            {label}
          </button>
        ))}
      </div>
      {error && (
        <p className="form-errors" role="alert">
          {error}
        </p>
      )}
      {tab === 'overview' && <Overview users={users} activity={activity} />}
      {tab === 'players' && <Players users={users} onChanged={load} />}
      {tab === 'defaults' && <Defaults />}
      {tab === 'announcement' && <Announcement />}
    </div>
  );
}

function Overview({ users, activity }: { users: AdminUser[] | null; activity: ActivityDay[] }) {
  if (!users) return <p className="muted">Loading…</p>;
  const o = overview(users);
  const tiles: [string, string | number][] = [
    ['Players', o.players],
    ['New, last 7 days', o.new7],
    ['New, last 30 days', o.new30],
    ['Active, last 7 days', o.active7],
    ['Active, last 30 days', o.active30],
    ['Sessions logged', o.sessions],
    ['Tournaments logged', o.tournaments],
    ['Buy-ins tracked', usd(o.buyIns)],
    ['Blocked', o.blocked],
  ];
  const max = Math.max(1, ...activity.map((d) => Math.max(d.players, d.signups)));
  return (
    <>
      <div className="stats-grid">
        {tiles.map(([label, value]) => (
          <div className="stat" key={label}>
            <div className="stat-label">{label}</div>
            <div className="stat-value">{value}</div>
          </div>
        ))}
      </div>
      <p className="muted small">"Active" means the player saved data or logged in during that time. Buy-ins add up all players' amounts as entered, whatever their currency.</p>
      <div className="card">
        <div className="chart-head">
          <h3>Last 30 days</h3>
          <span className="legend small">
            <span className="key players" /> Players who played <span className="key signups" /> Sign-ups
          </span>
        </div>
        <div className="activity" role="img" aria-label="Players who played and sign-ups per day for the last 30 days">
          {activity.map((d) => (
            <div className="activity-day" key={d.day} title={`${fmtDate(d.day)}: ${d.players} played, ${d.signups} signed up`}>
              <div className="bars">
                <span className="bar players" style={{ height: `${(d.players / max) * 100}%` }} />
                <span className="bar signups" style={{ height: `${(d.signups / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="activity-axis small muted">
          <span>{activity[0] ? fmtDate(activity[0].day) : ''}</span>
          <span>Today</span>
        </div>
      </div>
    </>
  );
}

type Sort = 'newest' | 'active' | 'tournaments' | 'username';

function Players({ users, onChanged }: { users: AdminUser[] | null; onChanged: () => void }) {
  const me = useProfile();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('newest');
  const [selected, setSelected] = useState<string | null>(null);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = (users ?? []).filter(
      (u) => !needle || (u.username ?? '').toLowerCase().includes(needle) || (u.email ?? '').toLowerCase().includes(needle),
    );
    const by: Record<Sort, (a: AdminUser, b: AdminUser) => number> = {
      newest: (a, b) => b.created_at.localeCompare(a.created_at),
      active: (a, b) => (lastActiveOf(b) ?? '').localeCompare(lastActiveOf(a) ?? ''),
      tournaments: (a, b) => b.tournaments - a.tournaments,
      username: (a, b) => (a.username ?? '').localeCompare(b.username ?? ''),
    };
    return [...filtered].sort(by[sort]);
  }, [users, q, sort]);

  if (!users) return <p className="muted">Loading…</p>;
  const current = users.find((u) => u.id === selected) ?? null;

  return (
    <>
      <div className="card">
        <div className="cash-form">
          <label className="grow">
            <span>Search username or email</span>
            <input id="admin-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. RiverRat" />
          </label>
          <label>
            <span>Sort by</span>
            <select id="admin-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="newest">Newest sign-up</option>
              <option value="active">Last active</option>
              <option value="tournaments">Most tournaments</option>
              <option value="username">Username</option>
            </select>
          </label>
        </div>
        <p className="muted small">
          {list.length} of {users.length} players. Click a player for details.
        </p>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Player</th>
                <th className="r">Age</th>
                <th>Joined</th>
                <th>Last active</th>
                <th className="r">Sessions</th>
                <th className="r">Tourn.</th>
                <th className="r">Buy-ins</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map((u) => (
                <tr key={u.id} className={u.id === selected ? 'selected' : ''} onClick={() => setSelected(u.id === selected ? null : u.id)}>
                  <td>
                    <button type="button" className="link row-link" aria-expanded={u.id === selected}>
                      {u.username ?? '(no username yet)'}
                    </button>
                    <div className="muted small">{u.email}</div>
                  </td>
                  <td className="r">{u.date_of_birth ? ageOn(u.date_of_birth) : '–'}</td>
                  <td>{fmtDate(u.created_at)}</td>
                  <td>{fmtDate(lastActiveOf(u))}</td>
                  <td className="r">{u.sessions}</td>
                  <td className="r">{u.tournaments}</td>
                  <td className="r">{usd(u.buy_ins)}</td>
                  <td>
                    {u.is_admin && <span className="tag">admin</span>}
                    {u.blocked && <span className="tag blocked">blocked</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {current && <PlayerDetails user={current} isMe={current.id === me?.id} onChanged={onChanged} onDeleted={() => setSelected(null)} />}
    </>
  );
}

function PlayerDetails({ user, isMe, onChanged, onDeleted }: { user: AdminUser; isMe: boolean; onChanged: () => void; onDeleted: () => void }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const name = user.username ?? user.email ?? '';

  const run = async (fn: () => Promise<void>, after?: () => void) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      after?.();
      onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const rows: [string, string | number][] = [
    ['Username', user.username ?? '(no username yet)'],
    ['Email', user.email ?? '–'],
    ['Date of birth', user.date_of_birth ? `${fmtDate(user.date_of_birth)} (age ${ageOn(user.date_of_birth)})` : '–'],
    ['Signed up', fmtDate(user.created_at)],
    ['Last log in', fmtDate(user.last_sign_in_at)],
    ['Last saved data', fmtDate(user.last_saved_at)],
    ['Sessions', user.sessions],
    ['Tournaments', user.tournaments],
    ['Buy-ins tracked', usd(user.buy_ins)],
  ];

  return (
    <div className="card player-details">
      <h3>{name}</h3>
      <dl className="details">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {isMe ? (
        <p className="muted small">This is your own account, so it can't be blocked or deleted here.</p>
      ) : (
        <>
          <div className="actions">
            {user.blocked ? (
              <button disabled={busy} onClick={() => run(() => setBlocked(user.id, false))}>
                Unblock
              </button>
            ) : (
              <ConfirmButton className="danger" confirmText="Click again to block" onConfirm={() => run(() => setBlocked(user.id, true))}>
                Block player
              </ConfirmButton>
            )}
          </div>
          <p className="muted small">A blocked player can still log in, but sees a "your account is blocked" screen and can't read or save data.</p>
          <form
            className="cash-form danger-zone-inline"
            onSubmit={(e) => {
              e.preventDefault();
              if (typed === name) run(() => deleteUser(user.id), onDeleted);
            }}
          >
            <label className="grow">
              <span>To delete this account and all its data, type {user.username ? 'the username' : 'the email'}</span>
              <input id="admin-delete-confirm" autoComplete="off" placeholder={name} value={typed} onChange={(e) => setTyped(e.target.value)} />
            </label>
            <button type="submit" className="danger-solid" disabled={busy || typed !== name}>
              Delete account
            </button>
          </form>
        </>
      )}
      {error && (
        <p className="form-errors" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const STAT_ITEMS = [...MAIN, ...EXTRA].map((m) => ({ key: m.key, label: m.label }));
const LIVE = LIVE_ITEMS.map((i) => ({ key: i.key, label: i.label }));
const EDIT = EDIT_FIELD_KEYS.map((k) => ({ key: k, label: EDIT_FIELD_LABELS[k] }));

function Defaults() {
  const { config, reload } = useAppConfig();
  const [draft, setDraft] = useState<AppDefaults>(config?.defaults ?? BUILT_IN_DEFAULTS);
  const [status, setStatus] = useState('');
  const set = <K extends keyof AppDefaults>(k: K, v: AppDefaults[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setStatus('');
  };
  const shownStats = STAT_ITEMS.map((s) => s.key).filter((k) => !draft.hiddenStats.includes(k));

  const save = async (value: AppDefaults) => {
    try {
      await saveDefaults(value);
      await reload();
      setDraft(value);
      setStatus('Saved. New players, and players who never changed these settings, now get them.');
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <>
      <p className="muted small">
        These are the settings every player starts with. A player who changes a setting keeps their own choice; everyone else follows these.
      </p>
      <div className="card">
        <h3>Stats shown on the home screen and in reports</h3>
        <ChipToggle label="Stats shown" items={STAT_ITEMS} value={shownStats} onChange={(on) => set('hiddenStats', STAT_ITEMS.map((s) => s.key).filter((k) => !on.includes(k)))} />
      </div>
      <div className="card">
        <h3>Live session bar</h3>
        <ChipToggle label="Live bar items" items={LIVE} value={draft.liveStats} onChange={(v) => set('liveStats', v)} />
      </div>
      <div className="card">
        <h3>Edit / result form fields</h3>
        <ChipToggle label="Edit form fields" items={EDIT} value={draft.editFields} onChange={(v) => set('editFields', v)} />
      </div>
      <div className="card">
        <h3>Tournament list and currency</h3>
        <div className="form-grid">
          <label>
            <span>Tournaments per page</span>
            <select id="default-page-size" value={draft.tablePageSize} onChange={(e) => set('tablePageSize', Number(e.target.value))}>
              {[10, 20, 50, 0].map((n) => (
                <option key={n} value={n}>
                  {n ? `${n} per page` : 'All (scroll)'}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Currency for new players</span>
            <select id="default-currency" value={draft.currency} onChange={(e) => set('currency', e.target.value)}>
              {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'USDT'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className="actions">
        <button className="primary" onClick={() => save(draft)}>
          Save defaults
        </button>
        <button onClick={() => save(BUILT_IN_DEFAULTS)}>Back to the original defaults</button>
      </div>
      {status && (
        <p className="small" role="status">
          {status}
        </p>
      )}
    </>
  );
}

function Announcement() {
  const { config, reload } = useAppConfig();
  const [text, setText] = useState(config?.announcement ?? '');
  const [status, setStatus] = useState('');
  const save = async (value: string) => {
    try {
      await saveAnnouncement(value);
      await reload();
      setText(value);
      setStatus(value ? 'Published. Every player sees it at the top of the app until they close it.' : 'Announcement removed.');
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <div className="card">
      <h3>Message to all players</h3>
      <p className="muted small">Shown as a banner at the top of the app. Each player can close it; a new message shows again.</p>
      <label className="full">
        <span>Message</span>
        <textarea id="announcement-text" rows={3} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. New: star your favourite tournaments to keep them on top." />
      </label>
      <p className="muted small">{text.length}/300</p>
      <div className="actions">
        <button className="primary" disabled={!text.trim()} onClick={() => save(text.trim())}>
          Publish
        </button>
        <button disabled={!config?.announcement} onClick={() => save('')}>
          Remove current message
        </button>
      </div>
      {config?.announcement && (
        <>
          <p className="small muted">Live now:</p>
          <div className="announcement preview">{config.announcement}</div>
        </>
      )}
      {status && (
        <p className="small" role="status">
          {status}
        </p>
      )}
    </div>
  );
}
