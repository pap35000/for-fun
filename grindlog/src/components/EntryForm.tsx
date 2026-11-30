import { useState, type FormEvent } from 'react';
import { distinct } from '../lib/calc';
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
  buyInPrize: e ? String(e.buyInPrize) : '',
  buyInRake: e ? String(e.buyInRake) : '',
  reEntries: e ? String(e.reEntries) : '0',
  addOnCost: e ? String(e.addOnCost) : '0',
  fieldSize: e?.fieldSize != null ? String(e.fieldSize) : '',
  finish: e?.finish != null ? String(e.finish) : '',
  cashWon: e ? String(e.cashWon) : '0',
  bountiesWon: e ? String(e.bountiesWon) : '0',
  ticketValue: e ? String(e.ticketValue) : '0',
  notes: e?.notes ?? '',
});

const n = (s: string) => {
  const v = parseFloat(s.replace(',', '.'));
  return isFinite(v) ? v : 0;
};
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
  const sites = distinct([...DEFAULT_SITES, ...data.entries.map((e) => e.site)]);

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => setF((prev) => ({ ...prev, [k]: v }));

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    if (!f.site.trim() || !f.name.trim()) return;
    saveEntry({
      id: entry?.id ?? newId(),
      sessionId,
      site: f.site.trim(),
      name: f.name.trim(),
      format: f.format,
      speed: f.speed,
      bounty: f.bounty,
      buyInPrize: Math.max(0, n(f.buyInPrize)),
      buyInRake: Math.max(0, n(f.buyInRake)),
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
        {text('name', 'Tournament', { required: true, placeholder: 'Bounty Hunters $54' })}
        {select('format', 'Format', FORMATS)}
        {select('speed', 'Speed', SPEEDS)}
        {select('bounty', 'Bounty', BOUNTY_TYPES)}
        {money('buyInPrize', 'Buy-in (prize part)')}
        {money('buyInRake', 'Rake')}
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
