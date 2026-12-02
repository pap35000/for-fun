import { Fragment, useState, type FormEvent, type ReactNode } from 'react';
import { buyIn, bullets, entryCost, entryProfit, entryWinnings } from '../lib/calc';
import { tone, useMoney } from '../lib/format';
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
  {
    key: 'finish',
    label: 'Finish',
    right: true,
    cell: (e) => (
      <>
        {e.finish ?? '–'}
        {e.fieldSize ? <span className="muted"> / {e.fieldSize}</span> : null}
      </>
    ),
  },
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

export function EntryTable({ entries, editable = false }: { entries: Entry[]; editable?: boolean }) {
  const money = useMoney();
  const { saveEntry, deleteEntry } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const columns = TABLE_COLUMNS;

  if (!entries.length) return <p className="muted">No tournaments yet.</p>;
  const span = 1 + columns.length + (editable ? 2 : 0);

  return (
    <>
      <div className="table-wrap">
        <table>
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
            {entries.map((e) => (
              <Fragment key={e.id}>
                <tr>
                  <td>
                    <strong>{e.name}</strong>
                    <div className="muted small">{e.site}</div>
                  </td>
                  {columns.map((c) => (
                    <td key={c.key} className={`${c.right ? 'r' : ''} ${c.className?.(e) ?? ''}`}>
                      {c.cell(e, money)}
                    </td>
                  ))}
                  {editable && (
                    <td>
                      <RowCash entry={e} />
                    </td>
                  )}
                  {editable && (
                    <td className="r nowrap">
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
    </>
  );
}
