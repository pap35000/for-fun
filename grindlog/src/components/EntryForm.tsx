import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { distinct } from '../lib/calc';
import { useMoney } from '../lib/format';
import { bountyFromName, parseAmount, resolveBuyIn, speedFromName } from '../lib/parse';
import type { BuyInResult } from '../lib/parse';
import { newId, useStore } from '../lib/store';
import { EditFieldsPicker, useEditFields } from './EditFieldsPicker';
import { useRegisterFields } from './RegisterFieldsPicker';
import { tournamentSuggestions, type Suggestion } from '../lib/suggest';
import { BOUNTY_TYPES, FORMATS, SPEEDS, type BountyType, type Entry, type Format, type Speed } from '../types';

const DEFAULT_SITES = ['GGPoker', 'WPT Global', 'CoinPoker', 'PokerStars', 'ACR', '888poker', 'iPoker', 'Winamax'];

type Fields = Record<
  'site' | 'name' | 'buyInRake' | 'reEntries' | 'addOnCost' | 'fieldSize' | 'finish' | 'cashWon' | 'bountiesWon' | 'ticketValue' | 'notes',
  string
> & { format: Format; speed: Speed; bounty: BountyType };

const toFields = (e?: Entry, lastSite?: string): Fields => ({
  site: e?.site ?? lastSite ?? '',
  name: e?.name ?? '',
  format: e?.format ?? 'MTT',
  speed: e?.speed ?? 'Regular',
  bounty: e?.bounty ?? 'None',
  buyInRake: e && e.buyInRake ? String(e.buyInRake) : '',
  reEntries: e ? String(e.reEntries) : '0',
  addOnCost: e ? String(e.addOnCost) : '0',
  fieldSize: e?.fieldSize != null ? String(e.fieldSize) : '',
  finish: e?.finish != null ? String(e.finish) : '',
  cashWon: e ? String(e.cashWon) : '0',
  bountiesWon: e ? String(e.bountiesWon) : '0',
  ticketValue: e ? String(e.ticketValue) : '0',
  notes: e?.notes ?? '',
});

const n = (s: string) => parseAmount(s) ?? 0;

const AUTO_FIELDS = ['speed', 'bounty'] as const;
type AutoField = (typeof AUTO_FIELDS)[number];
const optInt = (s: string) => (s.trim() === '' ? null : Math.max(0, Math.round(n(s))));

interface Props {
  sessionId: string;
  entry?: Entry;
  onDone?: () => void;
}

export function EntryForm({ sessionId, entry, onDone }: Props) {
  const { data, saveEntry } = useStore();
  const money = useMoney();
  const lastSite = data.entries.length ? data.entries[data.entries.length - 1].site : undefined;
  const [f, setF] = useState<Fields>(() => toFields(entry, lastSite));
  const [showResults, setShowResults] = useState(!!entry);
  const [errors, setErrors] = useState<string[]>([]);
  // Which optional fields to show; hidden fields keep their saved values.
  const [shownFields] = useEditFields();
  const shows = (k: string) => shownFields.includes(k);
  const [registerFields] = useRegisterFields();
  const registerShows = (k: string) => registerFields.includes(k);
  const [customizing, setCustomizing] = useState(false);
  const resultKeys = ['reEntries', 'addOnCost', 'finish', 'cashWon', 'bountiesWon', 'ticketValue', 'notes'];
  const sites = distinct([...DEFAULT_SITES, ...data.entries.map((e) => e.site)]);

  // Fields the user hasn't typed into yet get filled from the tournament name.
  const [auto, setAuto] = useState<Set<AutoField>>(() => new Set(entry ? [] : AUTO_FIELDS));

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => {
    if ((AUTO_FIELDS as readonly string[]).includes(k)) {
      // Choosing a value yourself stops auto-fill for that field.
      setAuto((prev) => {
        const next = new Set(prev);
        next.delete(k as AutoField);
        return next;
      });
    }
    setF((prev) => ({ ...prev, [k]: v }));
  };

  // Suggestions from this player's own past tournaments (new registrations only).
  const [sugOpen, setSugOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = entry ? [] : tournamentSuggestions(data.entries, f.name, f.site);
  const showSug = sugOpen && suggestions.length > 0 && !(suggestions.length === 1 && suggestions[0].name === f.name);

  const pick = (sug: Suggestion) => {
    setF((prev) => ({
      ...prev,
      site: sug.site,
      name: sug.name,
      format: sug.format,
      speed: sug.speed,
      bounty: sug.bounty,
      buyInRake: sug.buyInRake > 0 ? String(sug.buyInRake) : '',
    }));
    // Keep what the suggestion filled in, instead of re-guessing speed and bounty from the name.
    setAuto(new Set());
    setSugOpen(false);
    setActive(-1);
  };

  const onNameKey = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (!showSug) return;
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (ev.key === 'Enter' && active >= 0) {
      ev.preventDefault();
      pick(suggestions[active]);
    } else if (ev.key === 'Escape') {
      setSugOpen(false);
    }
  };

  const setName = (name: string) => {
    setSugOpen(true);
    setActive(-1);
    setF((prev) => {
      const next = { ...prev, name };
      if (auto.has('speed')) next.speed = speedFromName(name) ?? 'Regular';
      if (auto.has('bounty')) next.bounty = bountyFromName(name) ?? 'None';
      return next;
    });
  };
  // The buy-in comes from the name. When editing an old tournament whose name has no amount, keep its saved buy-in.
  const fromName = resolveBuyIn(f.name, f.buyInRake);
  const buyIn: BuyInResult =
    'error' in fromName && entry && f.name === entry.name ? { prize: entry.buyInPrize, rake: entry.buyInRake } : fromName;

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!f.site.trim() || !f.name.trim()) return;

    // Validate amounts instead of silently saving 0.
    const problems: string[] = [];
    if ('error' in buyIn) problems.push(buyIn.error);
    const amounts: [string, keyof Fields][] = [
      ['Re-entries', 'reEntries'],
      ['Add-ons / rebuys cost', 'addOnCost'],
      ['Field size', 'fieldSize'],
      ['Finish position', 'finish'],
      ['Cash won', 'cashWon'],
      ['Bounties won', 'bountiesWon'],
      ['Ticket value won', 'ticketValue'],
    ];
    for (const [label, k] of amounts) {
      const v = f[k] as string;
      if (v.trim() !== '' && parseAmount(v) == null) problems.push(`${label} must be a number.`);
    }
    setErrors(problems);
    if (problems.length || 'error' in buyIn) return;

    saveEntry({
      id: entry?.id ?? newId(),
      sessionId,
      site: f.site.trim(),
      name: f.name.trim(),
      format: f.format,
      speed: f.speed,
      bounty: f.bounty,
      buyInPrize: Math.max(0, buyIn.prize),
      buyInRake: Math.max(0, buyIn.rake),
      reEntries: Math.max(0, Math.round(n(f.reEntries))),
      addOnCost: Math.max(0, n(f.addOnCost)),
      fieldSize: optInt(f.fieldSize),
      finish: optInt(f.finish),
      cashWon: Math.max(0, n(f.cashWon)),
      bountiesWon: Math.max(0, n(f.bountiesWon)),
      ticketValue: Math.max(0, n(f.ticketValue)),
      notes: f.notes.trim(),
      createdAt: entry?.createdAt ?? new Date().toISOString(),
    });
    if (entry) onDone?.();
    else {
      setF(toFields(undefined, f.site));
      setAuto(new Set(AUTO_FIELDS));
      setShowResults(false);
      onDone?.();
    }
  };

  const text = (k: keyof Fields, label: string, props: Record<string, unknown> = {}) => (
    <label>
      <span>{label}</span>
      <input value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} {...props} />
    </label>
  );
  const moneyField = (k: keyof Fields, label: string) => text(k, label, { inputMode: 'decimal', placeholder: '0' });
  const select = <K extends 'format' | 'speed' | 'bounty'>(k: K, label: string, options: readonly Fields[K][]) => (
    <label>
      <span>{label}</span>
      <select value={f[k]} onChange={(e) => set(k, e.target.value as Fields[K])}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );

  return (
    <form className="entry-form" onSubmit={submit}>
      {entry && (
        <div className="form-tools">
          <span className="muted small">{customizing ? 'Choose which fields to show when editing:' : ''}</span>
          <button type="button" className="small-btn" aria-expanded={customizing} onClick={() => setCustomizing(!customizing)}>
            {customizing ? 'Done' : 'Customize fields'}
          </button>
        </div>
      )}
      {entry && customizing && <EditFieldsPicker />}
      <div className="form-grid">
        {text('site', 'Site', { list: 'site-list', required: true, placeholder: 'GGPoker' })}
        <datalist id="site-list">
          {sites.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <label>
          <span>Tournament</span>
          <div className="combo">
            <input
              value={f.name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={onNameKey}
              onFocus={() => setSugOpen(true)}
              onBlur={() => setSugOpen(false)}
              required
              placeholder="Bounty Hunters $54"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showSug}
              aria-controls={`sug-${sessionId}`}
              aria-activedescendant={showSug && active >= 0 ? `sug-${sessionId}-${active}` : undefined}
              autoComplete="off"
            />
            {showSug && (
              <ul className="suggestions" role="listbox" id={`sug-${sessionId}`}>
                {suggestions.map((sug, i) => (
                  <li
                    key={`${sug.site}|${sug.name}`}
                    id={`sug-${sessionId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={i === active ? 'active' : ''}
                    // mousedown, not click, so it fires before the input loses focus
                    onMouseDown={(ev) => {
                      ev.preventDefault();
                      pick(sug);
                    }}
                    onMouseEnter={() => setActive(i)}
                  >
                    <span className="sug-name">{sug.name}</span>
                    <span className="sug-meta">
                      {sug.site} · {sug.speed}
                      {sug.bounty !== 'None' && ` · ${sug.bounty}`} · played {sug.timesPlayed}×
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {f.name.trim() !== '' &&
            ('error' in buyIn ? (
              <small className="hint warn-text">No buy-in found. Add it to the name, e.g. $22.</small>
            ) : (
              <small className="hint">
                Buy-in {money(buyIn.prize + buyIn.rake)}
                {buyIn.rake > 0 && ` (${money(buyIn.prize)} + ${money(buyIn.rake)} rake)`}
              </small>
            ))}
        </label>
        {/* Which extra fields show: the player's choice for registering, and for editing.
            Speed and bounty type are still filled in from the name when their fields are hidden. */}
        {(entry || registerShows('format')) && select('format', 'Format', FORMATS)}
        {(entry ? shows('speed') : registerShows('speed')) && select('speed', 'Speed', SPEEDS)}
        {(entry ? shows('bounty') : registerShows('bounty')) && select('bounty', 'Bounty', BOUNTY_TYPES)}
        {(entry ? shows('buyInRake') : registerShows('buyInRake')) && text('buyInRake', 'Rake (optional)', { inputMode: 'decimal', placeholder: 'e.g. 4' })}
        {(entry ? shows('fieldSize') : registerShows('fieldSize')) && text('fieldSize', 'Field size', { inputMode: 'numeric', placeholder: 'optional' })}
      </div>

      {showResults ? (
        resultKeys.some(shows) && (
          <>
            <h4>Result</h4>
            <div className="form-grid">
              {shows('reEntries') && text('reEntries', 'Re-entries', { inputMode: 'numeric' })}
              {shows('addOnCost') && moneyField('addOnCost', 'Add-ons / rebuys cost')}
              {shows('finish') && text('finish', 'Finish position', { inputMode: 'numeric', placeholder: 'e.g. 37' })}
              {shows('cashWon') && moneyField('cashWon', 'Cash won')}
              {shows('bountiesWon') && moneyField('bountiesWon', 'Bounties won')}
              {shows('ticketValue') && moneyField('ticketValue', 'Ticket value won')}
            </div>
            {shows('notes') && (
              <label className="full">
                <span>Notes / key hands</span>
                <textarea rows={2} value={f.notes} onChange={(e) => set('notes', e.target.value)} />
              </label>
            )}
          </>
        )
      ) : (
        <button type="button" className="link" onClick={() => setShowResults(true)}>
          + Add result now (you can also fill it in later)
        </button>
      )}

      {errors.length > 0 && (
        <ul className="form-errors" role="alert">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}

      <div className="actions">
        <button type="submit" className="primary">
          {entry ? 'Save' : 'Register tournament'}
        </button>
        {entry && (
          <button type="button" onClick={onDone}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
