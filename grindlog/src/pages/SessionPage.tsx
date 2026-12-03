import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmButton } from '../components/ConfirmButton';
import { CashesCard } from '../components/CashesCard';
import { RegisterFieldsPicker } from '../components/RegisterFieldsPicker';
import { Tip } from '../components/Tip';
import { PastSessionForm } from '../components/PastSessionForm';
import { EntryForm } from '../components/EntryForm';
import { EntryTable } from '../components/EntryTable';
import { LiveBar } from '../components/LiveBar';
import { computeStats, sessionHours } from '../lib/calc';
import { formatHours, toLocalInput } from '../lib/dates';
import { useMoney } from '../lib/format';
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

      <LiveBar stats={stats} session={session} entries={entries} />

      {session.lumpBuyIns != null && <PastTotalsCard session={session} />}

      <div className="card">
        <RegisterCardHead />
        <Tip id="register">
          Type the tournament name <strong>with its buy-in</strong>, e.g. <em>Bounty Hunters $54</em> or <em>Daily $10+$1</em>. GrindLog reads the
          buy-in, speed and bounty type from the name. Use <strong>Customize</strong> to show more fields.
        </Tip>
        <EntryForm sessionId={session.id} />
      </div>

      <CashesCard session={session} entries={entries} />

      <div className="card">
        <h3>Tournaments this session</h3>
        <p className="muted small session-hint">Type a cash in a row's Cash box and press Enter to add it to that tournament. Use "+1 bullet" for re-entries and "Edit / result" for everything else.</p>
        {entries.length > 0 && (
          <Tip id="list">
            <strong>★</strong> keeps a tournament at the top. <strong>+1 bullet</strong> adds a re-entry. <strong>Edit / result</strong> changes
            anything else, like the finish or bounties.
          </Tip>
        )}
        <EntryTable entries={entries} editable paged />
      </div>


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

/** For a session added afterwards as totals: shows them and lets the player change them. */
function PastTotalsCard({ session }: { session: Session }) {
  const money = useMoney();
  const [editing, setEditing] = useState(false);
  return (
    <div className="card">
      <div className="section-head">
        <h3>Session totals</h3>
        {!editing && (
          <button className="small-btn" onClick={() => setEditing(true)}>
            Edit totals
          </button>
        )}
      </div>
      {editing ? (
        <PastSessionForm session={session} onCancel={() => setEditing(false)} />
      ) : (
        <p>
          Buy-ins <strong>{money(session.lumpBuyIns ?? 0)}</strong> · Cashes <strong>{money(session.lumpSumWon ?? 0)}</strong>
          {session.lumpTournaments ? ` · ${session.lumpTournaments} tournaments` : ''}
        </p>
      )}
    </div>
  );
}

/** Title of the register box, with a Customize button for its fields. */
function RegisterCardHead() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="section-head card-head">
        <h3>Register a tournament</h3>
        <button type="button" className="small-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Done' : 'Customize'}
        </button>
      </div>
      {open && (
        <>
          <p className="muted small">Choose the extra fields to show when registering. Site and tournament are always there.</p>
          <RegisterFieldsPicker />
        </>
      )}
    </>
  );
}
