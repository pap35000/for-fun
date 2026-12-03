import { Fragment, useState, type FormEvent, type ReactNode } from 'react';
import { buyIn, bullets, entryCost, entryProfit, entryWinnings } from '../lib/calc';
import { tone, useMoney } from '../lib/format';
import { useDefaults } from '../lib/defaults';
import { parseAmount } from '../lib/parse';
import { useStore } from '../lib/store';
import type { Entry } from '../types';
import { ConfirmButton } from './ConfirmButton';
import { EntryForm } from './EntryForm';

type Money = ReturnType<typeof useMoney>;

interface Column {
  key: string;
  label: string;
  right?: boolean;
  cell: (e: Entry, money: Money) => ReactNode;
  className?: (e: Entry) => string;
}

/** Columns of the tournament list (after the tournament name). */
const TABLE_COLUMNS: Column[] = [
  {
    key: 'type',
    label: 'Type',
    cell: (e) => `${e.format} · ${e.speed}${e.bounty !== 'None' ? ` · ${e.bounty}` : ''}`,
    className: () => 'small',
  },
  { key: 'buyIn', label: 'Buy-in', right: true, cell: (e, m) => m(buyIn(e)) },
  { key: 'bullets', label: 'Bullets', right: true, cell: (e) => bullets(e) },
  { key: 'cost', label: 'Cost', right: true, cell: (e, m) => m(entryCost(e)) },
  { key: 'won', label: 'Won', right: true, cell: (e, m) => m(entryWinnings(e)) },
  { key: 'profit', label: 'Profit', right: true, cell: (e, m) => m(entryProfit(e)), className: (e) => tone(entryProfit(e)) },
];

/** Small box on a tournament's row: type a cash, press Enter, and it adds to that tournament's winnings. */
function RowCash({ entry }: { entry: Entry }) {
  const { saveEntry } = useStore();
  const [value, setValue] = useState('');
  const [bad, setBad] = useState(false);
  const add = (ev: FormEvent) => {
    ev.preventDefault();
    const v = parseAmount(value);
    if (v == null || v <= 0) {
      setBad(true);
      return;
    }
    saveEntry({ ...entry, cashWon: entry.cashWon + v });
    setValue('');
    setBad(false);
  };
  return (
    <form className="row-cash" onSubmit={add}>
      <input
        aria-label={`Cash for ${entry.name}`}
        aria-invalid={bad}
        className={bad ? 'invalid' : ''}
        inputMode="decimal"
        placeholder="Cash"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setBad(false);
        }}
      />
      <button type="submit" className="small-btn" aria-label={`Add cash for ${entry.name}`}>
        +
      </button>
    </form>
  );
}

const PAGE_SIZES = [10, 20, 50, 0];

/**
 * `paged`: newest first, split into pages (or one scrolling list for "All"),
 * so a long session doesn't stretch the whole page.
 */
export function EntryTable({ entries, editable = false, paged = false }: { entries: Entry[]; editable?: boolean; paged?: boolean }) {
  const money = useMoney();
  const { data, saveEntry, deleteEntry, saveSettings } = useStore();
  const defaults = useDefaults();
  const [editing, setEditing] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  // A newly registered tournament goes to the top of the list, so jump back to page 1
  // (done while rendering, so the old page never flashes).
  const [seenCount, setSeenCount] = useState(entries.length);
  if (seenCount !== entries.length) {
    setSeenCount(entries.length);
    setPage(0);
  }
  const columns = TABLE_COLUMNS;

  if (!entries.length) return <p className="muted">No tournaments yet.</p>;
  const span = 1 + columns.length + (editable ? 2 : 0);

  const pageSize = paged ? (data.settings.tablePageSize ?? defaults.tablePageSize) : 0;
  // Starred tournaments first, then newest first.
  const ordered = paged
    ? [...entries].sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite) || b.createdAt.localeCompare(a.createdAt))
    : entries;
  const pages = pageSize ? Math.max(1, Math.ceil(ordered.length / pageSize)) : 1;
  const current = Math.min(page, pages - 1);
  const shown = pageSize ? ordered.slice(current * pageSize, current * pageSize + pageSize) : ordered;
  const scrolls = paged && pageSize === 0;

  return (
    <>
      {paged && (
        <div className="table-tools">
          <label className="inline-select">
            <span>Show</span>
            <select
              id="table-page-size"
              value={pageSize}
              onChange={(e) => {
                saveSettings({ ...data.settings, tablePageSize: Number(e.target.value) });
                setPage(0);
              }}
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n ? `${n} per page` : 'All (scroll)'}
                </option>
              ))}
            </select>
          </label>
          <span className="muted small">
            {ordered.length} tournament{ordered.length === 1 ? '' : 's'} · favourites first, then newest
          </span>
        </div>
      )}
      <div className={`table-wrap ${scrolls ? 'table-scroll' : ''}`}>
        <table className={editable ? 'entries' : undefined}>
          <thead>
            <tr>
              <th>Tournament</th>
              {columns.map((c) => (
                <th key={c.key} className={c.right ? 'r' : ''}>
                  {c.label}
                </th>
              ))}
              {editable && <th>Add cash</th>}
              {editable && <th></th>}
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <Fragment key={e.id}>
                <tr>
                  <td className="c-name">
                    <div className="name-cell">
                      {editable && (
                        <button
                          type="button"
                          className={`star ${e.favorite ? 'on' : ''}`}
                          aria-pressed={!!e.favorite}
                          aria-label={e.favorite ? `Remove ${e.name} from favourites` : `Add ${e.name} to favourites`}
                          title={e.favorite ? 'Favourite: shown at the top' : 'Add to favourites'}
                          onClick={() => saveEntry({ ...e, favorite: !e.favorite })}
                        >
                          {e.favorite ? '★' : '☆'}
                        </button>
                      )}
                      <div>
                        <strong>{e.name}</strong>
                        <div className="muted small">{e.site}</div>
                        {/* Shown instead of the separate columns in narrow windows. */}
                        <div className="muted small compact-meta">
                          Cost {money(entryCost(e))} · Won {money(entryWinnings(e))}
                          {bullets(e) > 1 ? ` · ${bullets(e)} bullets` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  {columns.map((c) => (
                    <td key={c.key} className={`c-${c.key} ${c.right ? 'r' : ''} ${c.className?.(e) ?? ''}`}>
                      {c.cell(e, money)}
                    </td>
                  ))}
                  {editable && (
                    <td className="c-cash">
                      <RowCash entry={e} />
                    </td>
                  )}
                  {editable && (
                    <td className="c-actions r nowrap">
                      <button className="small-btn" title="Add a re-entry" onClick={() => saveEntry({ ...e, reEntries: e.reEntries + 1 })}>
                        +1 bullet
                      </button>
                      <button className="small-btn" onClick={() => setEditing(editing === e.id ? null : e.id)}>
                        {editing === e.id ? 'Close' : 'Edit / result'}
                      </button>
                    </td>
                  )}
                </tr>
                {editing === e.id && (
                  <tr className="edit-row">
                    <td colSpan={span}>
                      <EntryForm sessionId={e.sessionId} entry={e} onDone={() => setEditing(null)} />
                      <ConfirmButton className="danger small-btn" confirmText="Click again to delete" onConfirm={() => deleteEntry(e.id)}>
                        Delete tournament
                      </ConfirmButton>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="pager" aria-label="Tournament pages">
          <button type="button" className="small-btn" disabled={current === 0} onClick={() => setPage(current - 1)}>
            ← Previous
          </button>
          <span className="small">
            Page {current + 1} of {pages}
          </span>
          <button type="button" className="small-btn" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
            Next →
          </button>
        </nav>
      )}
    </>
  );
}
