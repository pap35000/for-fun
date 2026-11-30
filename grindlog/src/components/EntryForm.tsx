import { useState, type FormEvent } from 'react';
import { distinct } from '../lib/calc';
import { bountyFromName, buyInFromName, parseAmount, parseBuyIn, speedFromName } from '../lib/parse';
import { newId, useStore } from '../lib/store';
import { BOUNTY_TYPES, FORMATS, SPEEDS, type BountyType, type Entry, type Format, type Speed } from '../types';

const DEFAULT_SITES = ['GGPoker', 'WPT Global', 'CoinPoker', 'PokerStars', 'ACR', '888poker', 'iPoker', 'Winamax'];

type Fields = Record<
  'site' | 'name' | 'buyInPrize' | 'buyInRake' | 'reEntries' | 'addOnCost' | 'fieldSize' | 'finish' | 'cashWon' | 'bountiesWon' | 'ticketValue' | 'notes',
  string
> & { format: Format; speed: Speed; bounty: BountyType };

const toFields = (e?: Entry, lastSite?: string): Fields => ({
  site: e?.site ?? lastSite ?? '',
  name: e?.name ?? '',
  format: e?.format ?? 'MTT',
  speed: e?.speed ?? 'Regular',
  bounty: e?.bounty ?? 'None',
  buyInPrize: e ? (e.buyInRake ? `${e.buyInPrize}+${e.buyInRake}` : String(e.buyInPrize)) : '',
  buyInRake: '',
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

const AUTO_FIELDS = ['buyInPrize', 'speed', 'bounty'] as const;
type AutoField = (typeof AUTO_FIELDS)[number];
const optInt = (s: string) => (s.trim() === '' ? null : Math.max(0, Math.round(n(s))));

interface Props {
  sessionId: string;
  entry?: Entry;
  onDone?: () => void;
}

export function EntryForm({ sessionId, entry, onDone }: Props) {
  const { data, saveEntry } = useStore();
  const lastSite = data.entries.length ? data.entries[data.entries.length - 1].site : undefined;
  const [f, setF] = useState<Fields>(() => toFields(entry, lastSite));
  const [showResults, setShowResults] = useState(!!entry);
  const [errors, setErrors] = useState<string[]>([]);
  const sites = distinct([...DEFAULT_SITES, ...data.entries.map((e) => e.site)]);

  // Fields the user hasn't typed into yet get filled from the tournament name.
  const [auto, setAuto] = useState<Set<AutoField>>(() => new Set(entry ? [] : AUTO_FIELDS));

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => {
    if ((AUTO_FIELDS as readonly string[]).includes(k)) {
      // Typing in a field stops auto-fill for it; clearing the buy-in turns it back on.
      setAuto((prev) => {
        const next = new Set(prev);
        if (k === 'buyInPrize' && v === '') next.add('buyInPrize');
        else next.delete(k as AutoField);
        return next;
      });
    }
    setF((prev) => ({ ...prev, [k]: v }));
  };

  const setName = (name: string) => {
    setF((prev) => {
      const next = { ...prev, name };
      if (auto.has('buyInPrize')) next.buyInPrize = buyInFromName(name) ?? '';
      if (auto.has('speed')) next.speed = speedFromName(name) ?? 'Regular';
      if (auto.has('bounty')) next.bounty = bountyFromName(name) ?? 'None';
      return next;
    });
  };
  const filledFromName = auto.has('buyInPrize') && f.buyInPrize !== '';

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!f.site.trim() || !f.name.trim()) return;

    // Validate amounts instead of silently saving 0.
    const problems: string[] = [];
    const buy = parseBuyIn(f.buyInPrize);
    if (!buy) problems.push('Enter the buy-in, e.g. 50, 54 or 50+4 (use 0 for a freeroll).');
    let rake = buy?.rake ?? null;
    if (rake == null) {
      rake = f.buyInRake.trim() === '' ? 0 : parseAmount(f.buyInRake);
      if (rake == null) problems.push('Rake must be a number, e.g. 4.');
    }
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
    if (problems.length || !buy || rake == null) return;

    saveEntry({
      id: entry?.id ?? newId(),
      sessionId,
      site: f.site.trim(),
      name: f.name.trim(),
      format: f.format,
      speed: f.speed,
      bounty: f.bounty,
      buyInPrize: Math.max(0, buy.prize),
      buyInRake: Math.max(0, rake),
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
  const money = (k: keyof Fields, label: string) => text(k, label, { inputMode: 'decimal', placeholder: '0' });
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
      <div className="form-grid">
        {text('site', 'Site', { list: 'site-list', required: true, placeholder: 'GGPoker' })}
        <datalist id="site-list">
          {sites.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <label>
          <span>Tournament</span>
          <input value={f.name} onChange={(e) => setName(e.target.value)} required placeholder="Bounty Hunters $54" />
        </label>
        {select('format', 'Format', FORMATS)}
        {select('speed', 'Speed', SPEEDS)}
        {select('bounty', 'Bounty', BOUNTY_TYPES)}
        <label>
          <span>Buy-in (e.g. 54 or 50+4)</span>
          <input value={f.buyInPrize} onChange={(e) => set('buyInPrize', e.target.value)} inputMode="decimal" placeholder="50+4" required />
          {filledFromName && <small className="hint">Taken from the name. You can change it.</small>}
        </label>
        {text('buyInRake', 'Rake (if not typed above)', { inputMode: 'decimal', placeholder: '0' })}
        {text('fieldSize', 'Field size', { inputMode: 'numeric', placeholder: 'optional' })}
      </div>

      {showResults ? (
        <>
          <h4>Result</h4>
          <div className="form-grid">
            {text('reEntries', 'Re-entries', { inputMode: 'numeric' })}
            {money('addOnCost', 'Add-ons / rebuys cost')}
            {text('finish', 'Finish position', { inputMode: 'numeric', placeholder: 'e.g. 37' })}
            {money('cashWon', 'Cash won')}
            {money('bountiesWon', 'Bounties won')}
            {money('ticketValue', 'Ticket value won')}
          </div>
          <label className="full">
            <span>Notes / key hands</span>
            <textarea rows={2} value={f.notes} onChange={(e) => set('notes', e.target.value)} />
          </label>
        </>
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
