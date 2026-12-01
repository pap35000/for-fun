import { useState, type FormEvent } from 'react';
import { entryWinnings } from '../lib/calc';
import { useMoney } from '../lib/format';
import { parseAmount } from '../lib/parse';
import { useStore } from '../lib/store';
import type { Entry, Session } from '../types';

/**
 * Enter results quickly: list only the tournaments you cashed (everything else counts as a bust),
 * or type one total for the whole session.
 */
export function CashesCard({ session, entries }: { session: Session; entries: Entry[] }) {
  const { saveEntry, saveSession } = useStore();
  const money = useMoney();
  const [entryId, setEntryId] = useState('');
  const [cash, setCash] = useState('');
  const [bounties, setBounties] = useState('');
  const [finish, setFinish] = useState('');
  const [error, setError] = useState('');
  const [lumpText, setLumpText] = useState(session.lumpSumWon ? String(session.lumpSumWon) : '');

  const cashed = entries.filter((e) => entryWinnings(e) > 0);
  // Tournaments without a result first, as they're the likely next cash.
  const options = [...entries].sort((a, b) => Number(entryWinnings(a) > 0) - Number(entryWinnings(b) > 0));

  const add = (ev: FormEvent) => {
    ev.preventDefault();
    const e = entries.find((x) => x.id === entryId);
    if (!e) return setError('Choose the tournament you cashed.');
    const c = cash.trim() === '' ? 0 : parseAmount(cash);
    const b = bounties.trim() === '' ? 0 : parseAmount(bounties);
    const f = finish.trim() === '' ? null : parseAmount(finish);
    if (c == null || c < 0) return setError('Cash must be a number, e.g. 210.');
    if (b == null || b < 0) return setError('Bounties must be a number, e.g. 45.');
    if (f !== null && (f < 1 || !Number.isInteger(f))) return setError('Finish must be a position, e.g. 12.');
    if (c === 0 && b === 0) return setError('Enter the cash and/or the bounties won.');
    saveEntry({ ...e, cashWon: c, bountiesWon: b, finish: f ?? e.finish });
    setEntryId('');
    setCash('');
    setBounties('');
    setFinish('');
    setError('');
  };

  const saveLump = () => {
    const v = lumpText.trim() === '' ? 0 : parseAmount(lumpText);
    if (v == null || v < 0) {
      setError('The session total must be a number, e.g. 640.');
      return;
    }
    setError('');
    saveSession({ ...session, lumpSumWon: v || undefined });
  };

  if (!entries.length) return null;

  return (
    <div className="card">
      <h3>Cashes</h3>
      <p className="muted small">Add only the tournaments you cashed. Everything you don't add counts as a bust.</p>

      <form className="cash-form" onSubmit={add}>
        <label className="grow">
          <span>Tournament cashed</span>
          <select id="cash-entry" value={entryId} onChange={(e) => setEntryId(e.target.value)}>
            <option value="">Choose…</option>
            {options.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.site}){entryWinnings(e) > 0 ? ` · ${money(entryWinnings(e))} entered` : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Cash won</span>
          <input id="cash-amount" inputMode="decimal" placeholder="e.g. 210" value={cash} onChange={(e) => setCash(e.target.value)} />
        </label>
        <label>
          <span>Bounties (optional)</span>
          <input id="cash-bounties" inputMode="decimal" placeholder="0" value={bounties} onChange={(e) => setBounties(e.target.value)} />
        </label>
        <label>
          <span>Finish (optional)</span>
          <input id="cash-finish" inputMode="numeric" placeholder="e.g. 12" value={finish} onChange={(e) => setFinish(e.target.value)} />
        </label>
        <button type="submit" className="primary">Add cash</button>
      </form>

      {cashed.length > 0 && (
        <ul className="cash-list">
          {cashed.map((e) => (
            <li key={e.id}>
              <span>
                <strong>{e.name}</strong> <span className="muted small">({e.site}{e.finish ? `, finished ${e.finish}` : ''})</span>
              </span>
              <span className="nowrap">
                <strong className="pos">{money(entryWinnings(e))}</strong>
                {e.bountiesWon > 0 && <span className="muted small"> incl. {money(e.bountiesWon)} bounties</span>}
                <button
                  type="button"
                  className="small-btn"
                  aria-label={`Remove cash for ${e.name}`}
                  onClick={() => saveEntry({ ...e, cashWon: 0, bountiesWon: 0, ticketValue: 0 })}
                >
                  Remove
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <details className="lump" open={!!session.lumpSumWon}>
        <summary>Or enter one total for the whole session</summary>
        <div className="cash-form">
          <label className="grow">
            <span>Total won this session (not entered per tournament)</span>
            <input
              id="cash-lump"
              inputMode="decimal"
              placeholder="e.g. 640"
              value={lumpText}
              onChange={(e) => setLumpText(e.target.value)}
              onBlur={saveLump}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  saveLump();
                }
              }}
            />
          </label>
        </div>
        <p className="muted small">
          Counts in profit, ROI and hourly. ITM%, best results and the breakdowns by site, format, speed and buy-in level can't include it, because
          the app doesn't know which tournaments it came from. Don't enter the same cash both here and in the list above.
        </p>
      </details>

      {error && <p className="form-errors" role="alert">{error}</p>}
    </div>
  );
}
