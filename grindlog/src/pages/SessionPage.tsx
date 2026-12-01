import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmButton } from '../components/ConfirmButton';
import { CashesCard } from '../components/CashesCard';
import { EntryForm } from '../components/EntryForm';
import { EntryTable } from '../components/EntryTable';
import { computeStats, sessionHours } from '../lib/calc';
import { formatHours, toLocalInput } from '../lib/dates';
import { pct, tone, useMoney } from '../lib/format';
import { useStore } from '../lib/store';
import { useNow } from '../lib/useNow';
import type { Session } from '../types';

function Rating({ value, onChange, label }: { value: number | null; onChange: (v: number | null) => void; label: string }) {
  return (
    <div className="rating">
      <span>{label}</span>
      <div>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={value === n ? 'on' : ''}
            onClick={() => onChange(value === n ? null : n)}
            aria-pressed={value === n}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SessionPage() {
  const { id } = useParams();
  const { data, saveSession, deleteSession } = useStore();
  const navigate = useNavigate();
  const money = useMoney();
  const session = data.sessions.find((s) => s.id === id);
  const now = useNow(!!session && !session.endedAt, 15_000);
  const [tagText, setTagText] = useState(session?.tags.join(', ') ?? '');

  if (!session) return <div className="page"><p>Session not found. <Link to="/">Go home</Link></p></div>;

  const live = !session.endedAt;
  const entries = data.entries.filter((e) => e.sessionId === session.id);
  const stats = computeStats(entries, [session], now);
  const update = (patch: Partial<Session>) => saveSession({ ...session, ...patch });

  const end = () => {
    update({ endedAt: new Date().toISOString() });
    navigate(`/session/${session.id}/report`);
  };

  return (
    <div className="page">
      <div className="section-head">
        <div>
          {live && <div className="badge">● Live</div>}
          <h1>{live ? 'Current session' : 'Edit session'}</h1>
          <p className="muted">
            {new Date(session.startedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · {formatHours(sessionHours(session, now))} played
          </p>
        </div>
        {live ? (
          <button className="primary big" onClick={end}>
            End session
          </button>
        ) : (
          <Link className="button primary" to={`/session/${session.id}/report`}>
            View report
          </Link>
        )}
      </div>

      <div className="live-strip card">
        <div><span className="stat-label">Tournaments</span><strong>{stats.tournaments}</strong></div>
        <div><span className="stat-label">Bullets</span><strong>{stats.bullets}</strong></div>
        <div><span className="stat-label">Invested</span><strong>{money(stats.totalCost)}</strong></div>
        <div><span className="stat-label">ABI</span><strong>{money(stats.abi)}</strong></div>
        <div><span className="stat-label">Won</span><strong>{money(stats.winnings)}</strong></div>
        <div><span className="stat-label">Profit</span><strong className={tone(stats.profit)}>{money(stats.profit)}</strong></div>
        <div><span className="stat-label">ROI</span><strong className={tone(stats.roi)}>{pct(stats.roi)}</strong></div>
      </div>

      <div className="card">
        <h3>Register a tournament</h3>
        <EntryForm sessionId={session.id} />
      </div>

      <div className="card">
        <h3>Tournaments this session</h3>
        <p className="muted small">Use "+1 bullet" for re-entries and "Edit / result" when a tournament finishes.</p>
        <EntryTable entries={entries} editable />
      </div>

      <CashesCard session={session} entries={entries} />

      <div className="card">
        <h3>Session details</h3>
        <div className="form-grid">
          <label>
            <span>Started</span>
            <input
              type="datetime-local"
              value={toLocalInput(session.startedAt)}
              onChange={(e) => e.target.value && update({ startedAt: new Date(e.target.value).toISOString() })}
            />
          </label>
          {!live && session.endedAt && (
            <label>
              <span>Ended</span>
              <input
                type="datetime-local"
                value={toLocalInput(session.endedAt)}
                onChange={(e) => e.target.value && update({ endedAt: new Date(e.target.value).toISOString() })}
              />
            </label>
          )}
          <label>
            <span>Breaks (minutes)</span>
            <input
              inputMode="numeric"
              value={session.breakMinutes || ''}
              placeholder="0"
              onChange={(e) => update({ breakMinutes: Math.max(0, parseInt(e.target.value) || 0) })}
            />
          </label>
          <label>
            <span>Tags (comma separated)</span>
            <input
              value={tagText}
              placeholder="sunday, study-day"
              onChange={(e) => setTagText(e.target.value)}
              onBlur={() => update({ tags: [...new Set(tagText.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))] })}
            />
          </label>
        </div>
        <div className="ratings">
          <Rating label="Mental state before" value={session.mentalBefore} onChange={(v) => update({ mentalBefore: v })} />
          <Rating label="Mental state after" value={session.mentalAfter} onChange={(v) => update({ mentalAfter: v })} />
          <label className="check">
            <input type="checkbox" checked={session.tilt} onChange={(e) => update({ tilt: e.target.checked })} /> I tilted this session
          </label>
        </div>
        <label className="full">
          <span>Session notes</span>
          <textarea rows={3} value={session.notes} onChange={(e) => update({ notes: e.target.value })} placeholder="How did it go? Anything to work on?" />
        </label>
        <div className="actions">
          <ConfirmButton
            className="danger"
            confirmText="Click again to delete the session and its tournaments"
            onConfirm={() => {
              deleteSession(session.id);
              navigate('/');
            }}
          >
            Delete session
          </ConfirmButton>
        </div>
      </div>
    </div>
  );
}
