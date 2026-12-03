import { useRef, useState, type FormEvent } from 'react';
import { bankrollAt, recentAbi } from '../lib/bankroll';
import { distinct } from '../lib/calc';
import { BuyInPlanner } from '../components/BuyInPlanner';
import { download } from '../lib/csv';
import { IN_ARTIFACT } from '../lib/env';
import { dateKey } from '../lib/dates';
import { num, useMoney } from '../lib/format';
import { emptyData, newId, useStore } from '../lib/store';
import type { AppData } from '../types';

export function Bankroll() {
  const { data, saveSettings, saveRakeback, deleteRakeback, replaceAll } = useStore();
  const money = useMoney();
  const today = dateKey(new Date());
  const bankroll = bankrollAt(data, today);
  const abi = recentAbi(data, today);
  const fileRef = useRef<HTMLInputElement>(null);
  const [rb, setRb] = useState({ date: today, site: '', amount: '', note: '' });

  const addRakeback = (ev: FormEvent) => {
    ev.preventDefault();
    const amount = parseFloat(rb.amount.replace(',', '.'));
    if (!rb.site.trim() || !isFinite(amount)) return;
    saveRakeback({ id: newId(), date: rb.date, site: rb.site.trim(), amount, note: rb.note.trim() });
    setRb({ ...rb, amount: '', note: '' });
  };

  const [pending, setPending] = useState<AppData | null>(null);
  const [importError, setImportError] = useState('');

  const importFile = async (file: File) => {
    setImportError('');
    try {
      const parsed = JSON.parse(await file.text()) as AppData;
      if (!Array.isArray(parsed.sessions) || !Array.isArray(parsed.entries)) throw new Error('bad file');
      setPending({ ...emptyData(), ...parsed });
    } catch {
      setImportError('That file is not a GrindLog backup.');
    }
  };

  return (
    <div className="page">
      <h1>Bankroll & settings</h1>

      <div className="card bankroll-strip">
        <div><div className="stat-label">Current bankroll</div><div className="stat-value">{money(bankroll)}</div></div>
        <div><div className="stat-label">ABI (30 days)</div><div className="stat-value">{money(abi)}</div></div>
        <div><div className="stat-label">Bankroll in ABIs</div><div className="stat-value">{abi ? num(bankroll / abi, 0) : '–'}</div></div>
      </div>

      <BuyInPlanner bankroll={bankroll} />

      <div className="card">
        <h3>Settings</h3>
        <div className="form-grid">
          <label>
            <span>Starting bankroll</span>
            <input
              inputMode="decimal"
              value={data.settings.startingBankroll || ''}
              placeholder="0"
              onChange={(e) => saveSettings({ ...data.settings, startingBankroll: parseFloat(e.target.value) || 0 })}
            />
          </label>
          <label>
            <span>Currency</span>
            <select value={data.settings.currency} onChange={(e) => saveSettings({ ...data.settings, currency: e.target.value })}>
              {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'USDT'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <p className="muted small">Bankroll = starting bankroll + tournament profit + rakeback. All amounts use one currency.</p>
      </div>

      <div className="card">
        <h3>Rakeback & rewards</h3>
        <form className="form-grid" onSubmit={addRakeback}>
          <label><span>Date</span><input type="date" value={rb.date} onChange={(e) => setRb({ ...rb, date: e.target.value })} /></label>
          <label>
            <span>Site</span>
            <input list="rb-sites" value={rb.site} required onChange={(e) => setRb({ ...rb, site: e.target.value })} />
            <datalist id="rb-sites">{distinct(data.entries.map((e) => e.site)).map((s) => <option key={s} value={s} />)}</datalist>
          </label>
          <label><span>Amount</span><input inputMode="decimal" value={rb.amount} required onChange={(e) => setRb({ ...rb, amount: e.target.value })} /></label>
          <label><span>Note</span><input value={rb.note} placeholder="e.g. monthly cashback" onChange={(e) => setRb({ ...rb, note: e.target.value })} /></label>
          <div className="actions"><button className="primary" type="submit">Add</button></div>
        </form>
        {data.rakeback.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Date</th><th>Site</th><th>Note</th><th className="r">Amount</th><th></th></tr></thead>
              <tbody>
                {[...data.rakeback].sort((a, b) => b.date.localeCompare(a.date)).map((r) => (
                  <tr key={r.id}>
                    <td>{r.date}</td><td>{r.site}</td><td className="muted">{r.note}</td>
                    <td className="r pos">{money(r.amount)}</td>
                    <td className="r"><button className="small-btn" onClick={() => deleteRakeback(r.id)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Backup</h3>
        <p className="muted small">
          Your data is saved in this browser only.{' '}
          {IN_ARTIFACT
            ? 'Clearing site data or using a private window starts empty. Cloud saving is coming in a later version.'
            : 'Download a backup now and then, or to move to another device.'}
        </p>
        <div className="actions">
          {!IN_ARTIFACT && (
            <button onClick={() => download(`grindlog-backup-${today}.json`, JSON.stringify(data, null, 2), 'application/json')}>Download backup</button>
          )}
          <button onClick={() => fileRef.current?.click()}>Restore from backup</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              if (e.target.files?.[0]) importFile(e.target.files[0]);
              e.target.value = '';
            }}
          />
        </div>
        {importError && <p className="form-errors">{importError}</p>}
        {pending && (
          <div className="card warn">
            <p>
              Replace all current data with this backup ({pending.sessions.length} sessions, {pending.entries.length} tournaments)?
            </p>
            <div className="actions">
              <button
                className="primary"
                onClick={() => {
                  replaceAll(pending);
                  setPending(null);
                }}
              >
                Replace my data
              </button>
              <button onClick={() => setPending(null)}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
