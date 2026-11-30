import { Fragment, useState } from 'react';
import { buyIn, bullets, entryCost, entryProfit, entryWinnings } from '../lib/calc';
import { tone, useMoney } from '../lib/format';
import { useStore } from '../lib/store';
import type { Entry } from '../types';
import { EntryForm } from './EntryForm';

export function EntryTable({ entries, editable = false }: { entries: Entry[]; editable?: boolean }) {
  const money = useMoney();
  const { saveEntry, deleteEntry } = useStore();
  const [editing, setEditing] = useState<string | null>(null);

  if (!entries.length) return <p className="muted">No tournaments yet.</p>;
  const cols = editable ? 9 : 8;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Tournament</th>
            <th>Type</th>
            <th className="r">Buy-in</th>
            <th className="r">Bullets</th>
            <th className="r">Cost</th>
            <th className="r">Finish</th>
            <th className="r">Won</th>
            <th className="r">Profit</th>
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
                <td className="small">
                  {e.format} · {e.speed}
                  {e.bounty !== 'None' && ` · ${e.bounty}`}
                </td>
                <td className="r">{money(buyIn(e))}</td>
                <td className="r">{bullets(e)}</td>
                <td className="r">{money(entryCost(e))}</td>
                <td className="r">
                  {e.finish ?? '–'}
                  {e.fieldSize ? <span className="muted"> / {e.fieldSize}</span> : null}
                </td>
                <td className="r">{money(entryWinnings(e))}</td>
                <td className={`r ${tone(entryProfit(e))}`}>{money(entryProfit(e))}</td>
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
                  <td colSpan={cols}>
                    <EntryForm sessionId={e.sessionId} entry={e} onDone={() => setEditing(null)} />
                    <button
                      className="danger small-btn"
                      onClick={() => {
                        if (confirm(`Delete "${e.name}"?`)) deleteEntry(e.id);
                      }}
                    >
                      Delete tournament
                    </button>
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
