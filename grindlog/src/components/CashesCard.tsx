import { useState, type FormEvent } from 'react';
import { entryWinnings, sessionCashes, sessionLump } from '../lib/calc';
import { useMoney } from '../lib/format';
import { parseAmount } from '../lib/parse';
import { useStore } from '../lib/store';
import { Tip } from './Tip';
import type { Entry, Session } from '../types';

/**
 * One box for the session's cashes: type an amount, press Enter, and it adds to the session total.
 * 5, then 10 -> 15, then 8 -> 23. Each amount stays listed so a typo can be removed.
 */
export function CashesCard({ session, entries }: { session: Session; entries: Entry[] }) {
  const { saveSession } = useStore();
  const money = useMoney();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const cashes = session.cashes ?? [];
  // Everything won this session: amounts added here plus cashes added on individual tournaments.
  const tournamentCashed = entries.filter((e) => entryWinnings(e) > 0);
  const fromTournaments = tournamentCashed.reduce((sum, e) => sum + entryWinnings(e), 0);
  const total = sessionLump(session) + fromTournaments;
  const count = sessionCashes(session).length + tournamentCashed.length;

  const add = (ev: FormEvent) => {
    ev.preventDefault();
    const v = parseAmount(amount);
    if (v == null || v <= 0) {
      setError('Type the amount you cashed, e.g. 15.');
      return;
    }
    setError('');
    saveSession({ ...session, cashes: [...cashes, v] });
    setAmount('');
  };

  const remove = (index: number) => saveSession({ ...session, cashes: cashes.filter((_, i) => i !== index) });

  return (
    <div className="card cashes">
      <div className="cashes-head">
        <div>
          <h3>Cashes</h3>
          <p className="muted small">Cashed a tournament? Type the amount and press Enter. It adds to the session total.</p>
        </div>
        <div className="cashes-total">
          <span className="stat-label">Total cashes</span>
          <strong className={total > 0 ? 'pos' : ''}>{money(total)}</strong>
          <span className="muted small">{count} cashed</span>
          {fromTournaments > 0 && <span className="muted small">incl. {money(fromTournaments)} on tournaments</span>}
        </div>
      </div>

      <Tip id="cashes">
        Cashed? Type the amount here and press <strong>Enter</strong>: it adds to the session total. You can also type a cash on a tournament's own
        row below.
      </Tip>
      <form className="cash-form" onSubmit={add}>
        <label className="grow">
          <span>Amount cashed</span>
          <input id="cash-amount" inputMode="decimal" placeholder="e.g. 15" value={amount} onChange={(e) => setAmount(e.target.value)} autoComplete="off" />
        </label>
        <button type="submit" className="primary">Add</button>
      </form>
      {error && <p className="form-errors" role="alert">{error}</p>}

      {cashes.length > 0 && (
        <div className="cash-chips" aria-label="Cashes added">
          {cashes.map((c, i) => (
            <span className="cash-chip" key={i}>
              {money(c)}
              <button type="button" className="chip-x" aria-label={`Remove ${money(c)}`} onClick={() => remove(i)}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
