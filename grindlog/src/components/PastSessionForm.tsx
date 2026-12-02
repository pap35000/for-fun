import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { dateKey, toLocalInput } from '../lib/dates';
import { useMoney } from '../lib/format';
import { parseAmount } from '../lib/parse';
import { newId, useStore } from '../lib/store';
import type { Session } from '../types';

/**
 * Add a session that already happened, as totals: date, total buy-ins and total cashes are required;
 * number of tournaments, start time, hours played and notes are optional.
 * With `session`, it edits the totals of a past session instead.
 */
export function PastSessionForm({ session, onCancel }: { session?: Session; onCancel?: () => void }) {
  const { saveSession } = useStore();
  const navigate = useNavigate();
  const money = useMoney();
  const today = dateKey(new Date());
  const start = session ? toLocalInput(session.startedAt) : '';
  const playedHours = session?.endedAt ? (new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 3_600_000 : 0;

  const [date, setDate] = useState(session ? start.slice(0, 10) : '');
  const [buyIns, setBuyIns] = useState(session?.lumpBuyIns != null ? String(session.lumpBuyIns) : '');
  const [cashes, setCashes] = useState(session?.lumpSumWon != null ? String(session.lumpSumWon) : session ? '0' : '');
  const [count, setCount] = useState(session?.lumpTournaments ? String(session.lumpTournaments) : '');
  const [time, setTime] = useState(session ? start.slice(11, 16) : '');
  const [hours, setHours] = useState(playedHours > 0 ? String(Math.round(playedHours * 100) / 100) : '');
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [errors, setErrors] = useState<string[]>([]);

  const b = parseAmount(buyIns);
  const c = parseAmount(cashes);
  const preview = b != null && c != null ? c - b : null;

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const problems: string[] = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) problems.push('Choose the date of the session.');
    else if (date > today) problems.push("The date can't be in the future.");
    if (b == null || b < 0) problems.push('Enter the total buy-ins, e.g. 120.');
    if (c == null || c < 0) problems.push('Enter the total cashes (0 if nothing cashed).');
    const n = count.trim() === '' ? null : parseAmount(count);
    if (n !== null && (n < 0 || !Number.isInteger(n))) problems.push('Number of tournaments must be a whole number.');
    const h = hours.trim() === '' ? 0 : parseAmount(hours);
    if (h == null || h < 0 || h > 48) problems.push('Hours played must be a number between 0 and 48, e.g. 4.5.');
    setErrors(problems);
    if (problems.length || b == null || c == null || h == null) return;

    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = (time || '12:00').split(':').map(Number);
    const started = new Date(y, m - 1, d, hh, mm);
    const ended = new Date(started.getTime() + h * 3_600_000);
    const next: Session = {
      ...(session ?? {
        id: newId(),
        breakMinutes: 0,
        tags: [],
        mentalBefore: null,
        mentalAfter: null,
        tilt: false,
      }),
      startedAt: started.toISOString(),
      endedAt: ended.toISOString(),
      notes: notes.trim(),
      lumpBuyIns: b,
      lumpSumWon: c,
      lumpTournaments: n ?? undefined,
    };
    saveSession(next);
    if (session) onCancel?.();
    else navigate(`/session/${next.id}/report`);
  };

  return (
    <form className="past-form" onSubmit={submit} noValidate>
      <div className="form-grid">
        <label>
          <span>Date *</span>
          <input id="past-date" type="date" max={today} value={date} onChange={(e) => { setDate(e.target.value); setErrors([]); }} required />
        </label>
        <label>
          <span>Total buy-ins *</span>
          <input id="past-buyins" inputMode="decimal" placeholder="e.g. 120" value={buyIns} onChange={(e) => { setBuyIns(e.target.value); setErrors([]); }} required />
        </label>
        <label>
          <span>Total cashes *</span>
          <input id="past-cashes" inputMode="decimal" placeholder="0 if nothing cashed" value={cashes} onChange={(e) => { setCashes(e.target.value); setErrors([]); }} required />
        </label>
      </div>
      {preview != null && (
        <p className="small">
          Result: <strong className={preview > 0 ? 'pos' : preview < 0 ? 'neg' : ''}>{money(preview)}</strong>
        </p>
      )}
      <h4>Optional</h4>
      <div className="form-grid">
        <label>
          <span>Number of tournaments</span>
          <input id="past-count" inputMode="numeric" placeholder="for ABI" value={count} onChange={(e) => { setCount(e.target.value); setErrors([]); }} />
        </label>
        <label>
          <span>Start time</span>
          <input id="past-time" type="time" value={time} onChange={(e) => { setTime(e.target.value); setErrors([]); }} />
        </label>
        <label>
          <span>Hours played</span>
          <input id="past-hours" inputMode="decimal" placeholder="e.g. 4.5" value={hours} onChange={(e) => { setHours(e.target.value); setErrors([]); }} />
        </label>
      </div>
      <label className="full">
        <span>Notes</span>
        <textarea id="past-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <p className="muted small">
        Without the number of tournaments, these buy-ins count in profit and ROI but not in your ABI. Without hours, the session doesn't count in hourly.
      </p>
      {errors.length > 0 && (
        <ul className="form-errors" role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <div className="actions">
        <button type="submit" className="primary">
          {session ? 'Save totals' : 'Add session'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
