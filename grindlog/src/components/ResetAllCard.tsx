import { useState, type FormEvent } from 'react';
import { useDefaults } from '../lib/defaults';
import { emptyData, useStore } from '../lib/store';
import { useProfile } from '../pages/ProfileGate';

/**
 * Deletes all of the player's data and settings, after they type their username
 * (or RESET when there are no accounts, e.g. on the test link).
 */
export function ResetAllCard() {
  const { data, replaceAll } = useStore();
  const profile = useProfile();
  const defaults = useDefaults();
  const expected = profile?.username ?? 'RESET';
  const [typed, setTyped] = useState('');
  const [done, setDone] = useState(false);
  const matches = typed === expected;

  const counts = `${data.sessions.length} session${data.sessions.length === 1 ? '' : 's'}, ${data.entries.length} tournament${
    data.entries.length === 1 ? '' : 's'
  }`;

  const reset = (ev: FormEvent) => {
    ev.preventDefault();
    if (!matches) return;
    const fresh = emptyData();
    replaceAll({ ...fresh, settings: { ...fresh.settings, currency: defaults.currency } });
    setTyped('');
    setDone(true);
  };

  return (
    <div className="card danger-zone">
      <h3>Reset all data</h3>
      <p className="small">
        Deletes everything you've entered ({counts}, cashes, rakeback and saved reports) and puts all settings back to their defaults. This can't be
        undone.{profile ? ' Your account and username stay.' : ''}
      </p>
      <form className="cash-form" onSubmit={reset}>
        <label className="grow">
          <span>{profile ? 'Type your username to confirm' : 'Type RESET to confirm'}</span>
          <input
            id="reset-confirm"
            autoComplete="off"
            placeholder={expected}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              setDone(false);
            }}
          />
        </label>
        <button type="submit" className="danger-solid" disabled={!matches}>
          Reset all data
        </button>
      </form>
      {typed && !matches && <p className="hint warn-text">{profile ? "That's not your username." : 'Type RESET in capitals.'}</p>}
      {done && (
        <p className="auth-info" role="status">
          All data has been reset.
        </p>
      )}
    </div>
  );
}
