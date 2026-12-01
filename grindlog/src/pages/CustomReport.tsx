import { useState } from 'react';
import { BreakdownTable } from '../components/BreakdownTable';
import { ProfitChart } from '../components/ProfitChart';
import { ConfirmButton } from '../components/ConfirmButton';
import { LumpNote } from '../components/LumpNote';
import { StatsGrid } from '../components/StatsGrid';
import { IN_ARTIFACT } from '../lib/env';
import { applyFilters, computeStats, cumulativeProfit, distinct, groupData } from '../lib/calc';
import { download, entriesCsv, groupsCsv } from '../lib/csv';
import { addDays, dateKey, monthRange, weekRange } from '../lib/dates';
import { newId, useStore } from '../lib/store';
import { BOUNTY_TYPES, FORMATS, GROUP_BYS, SPEEDS, type GroupBy, type ReportFilters } from '../types';

const GROUP_LABELS: Record<GroupBy, string> = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
  site: 'Site',
  format: 'Format',
  speed: 'Speed',
  tier: 'Buy-in level',
  name: 'Tournament',
};

const today = () => dateKey(new Date());

const PRESETS: { label: string; range: () => { from: string; to: string } }[] = [
  { label: 'Today', range: () => ({ from: today(), to: today() }) },
  { label: 'Last 7 days', range: () => ({ from: addDays(today(), -6), to: today() }) },
  { label: 'Last 30 days', range: () => ({ from: addDays(today(), -29), to: today() }) },
  { label: 'This week', range: () => weekRange(today()) },
  { label: 'This month', range: () => monthRange(today()) },
  { label: 'This year', range: () => ({ from: today().slice(0, 4) + '-01-01', to: today().slice(0, 4) + '-12-31' }) },
  { label: 'All time', range: () => ({ from: '2000-01-01', to: '2099-12-31' }) },
];

const defaultFilters = (): ReportFilters => ({
  ...PRESETS[2].range(),
  sites: [],
  formats: [],
  speeds: [],
  bounties: [],
  minBuyIn: null,
  maxBuyIn: null,
  tags: [],
});

function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T[]; onChange: (v: T[]) => void }) {
  if (!options.length) return null;
  return (
    <div className="chips">
      <span className="chips-label">{label}</span>
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button key={o} type="button" className={on ? 'chip on' : 'chip'} aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== o) : [...value, o])}>
            {o}
          </button>
        );
      })}
    </div>
  );
}

export function CustomReport() {
  const { data, saveReport, deleteReport } = useStore();
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);
  const [groupBy, setGroupBy] = useState<GroupBy>('site');
  const [reportName, setReportName] = useState('');
  const [compareOn, setCompareOn] = useState(false);
  const [compare, setCompare] = useState(() => {
    const r = PRESETS[2].range();
    return { from: addDays(r.from, -30), to: addDays(r.to, -30) };
  });

  const set = (patch: Partial<ReportFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const sites = distinct(data.entries.map((e) => e.site));
  const tags = distinct(data.sessions.flatMap((s) => s.tags));

  const result = applyFilters(data, filters);
  const stats = computeStats(result.entries, result.sessions);
  const compareResult = compareOn ? applyFilters(data, { ...filters, ...compare }) : null;
  const compareStats = compareResult ? computeStats(compareResult.entries, compareResult.sessions) : undefined;
  const groups = groupData(result, groupBy);

  const numOrNull = (s: string) => (s.trim() === '' || !isFinite(parseFloat(s)) ? null : parseFloat(s));

  return (
    <>
      <div className="card">
        <h3>Build your report</h3>

        {data.savedReports.length > 0 && (
          <div className="chips">
            <span className="chips-label">Saved</span>
            {data.savedReports.map((r) => (
              <span key={r.id} className="saved">
                <button type="button" className="chip" onClick={() => { setFilters(r.filters); setGroupBy(r.groupBy); }}>
                  {r.name}
                </button>
                <ConfirmButton className="chip-x" ariaLabel={`Delete ${r.name}`} confirmText="Delete?" onConfirm={() => deleteReport(r.id)}>×</ConfirmButton>
              </span>
            ))}
          </div>
        )}

        <div className="chips">
          <span className="chips-label">Period</span>
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className="chip" onClick={() => set(p.range())}>{p.label}</button>
          ))}
        </div>
        <div className="form-grid">
          <label><span>From</span><input type="date" value={filters.from} onChange={(e) => e.target.value && set({ from: e.target.value })} /></label>
          <label><span>To</span><input type="date" value={filters.to} onChange={(e) => e.target.value && set({ to: e.target.value })} /></label>
          <label><span>Min buy-in</span><input inputMode="decimal" value={filters.minBuyIn ?? ''} placeholder="any" onChange={(e) => set({ minBuyIn: numOrNull(e.target.value) })} /></label>
          <label><span>Max buy-in</span><input inputMode="decimal" value={filters.maxBuyIn ?? ''} placeholder="any" onChange={(e) => set({ maxBuyIn: numOrNull(e.target.value) })} /></label>
          <label>
            <span>Group by</span>
            <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)}>
              {GROUP_BYS.map((g) => <option key={g} value={g}>{GROUP_LABELS[g]}</option>)}
            </select>
          </label>
        </div>

        <Chips label="Sites" options={sites} value={filters.sites} onChange={(v) => set({ sites: v })} />
        <Chips label="Format" options={FORMATS} value={filters.formats} onChange={(v) => set({ formats: v })} />
        <Chips label="Speed" options={SPEEDS} value={filters.speeds} onChange={(v) => set({ speeds: v })} />
        <Chips label="Bounty" options={BOUNTY_TYPES} value={filters.bounties} onChange={(v) => set({ bounties: v })} />
        <Chips label="Tags" options={tags} value={filters.tags} onChange={(v) => set({ tags: v })} />
        <p className="muted small">No chips selected in a row means "all".</p>

        <label className="check">
          <input type="checkbox" checked={compareOn} onChange={(e) => setCompareOn(e.target.checked)} /> Compare with another period
        </label>
        {compareOn && (
          <div className="form-grid">
            <label><span>Compare from</span><input type="date" value={compare.from} onChange={(e) => e.target.value && setCompare((c) => ({ ...c, from: e.target.value }))} /></label>
            <label><span>Compare to</span><input type="date" value={compare.to} onChange={(e) => e.target.value && setCompare((c) => ({ ...c, to: e.target.value }))} /></label>
          </div>
        )}

        <div className="actions">
          <input
            id="report-name"
            className="report-name"
            aria-label="Report name"
            placeholder="Report name, e.g. Sunday PKOs"
            value={reportName}
            onChange={(e) => setReportName(e.target.value)}
          />
          <button
            className="primary"
            disabled={!reportName.trim()}
            onClick={() => {
              saveReport({ id: newId(), name: reportName.trim(), filters, groupBy });
              setReportName('');
            }}
          >
            Save report
          </button>
          <button onClick={() => setFilters(defaultFilters())}>Reset</button>
          {!IN_ARTIFACT && (
            <>
              <button disabled={!result.entries.length} onClick={() => download(`grindlog-report-${filters.from}-${filters.to}.csv`, groupsCsv(groups))}>
                Export summary (CSV)
              </button>
              <button disabled={!result.entries.length} onClick={() => download(`grindlog-tournaments-${filters.from}-${filters.to}.csv`, entriesCsv(result.entries, result.sessions))}>
                Export tournaments (CSV)
              </button>
            </>
          )}
        </div>
      </div>

      {!result.entries.length ? (
        <p className="muted">No tournaments match these filters.</p>
      ) : (
        <>
          {compareOn && <p className="muted small">Changes are compared with {compare.from} – {compare.to}.</p>}
          <StatsGrid stats={stats} compare={compareStats} extended />
          <LumpNote stats={stats} />
          <ProfitChart points={cumulativeProfit(result)} />
          <BreakdownTable title={`By ${GROUP_LABELS[groupBy].toLowerCase()}`} groups={groups} showHours={['day', 'week', 'month'].includes(groupBy)} />
        </>
      )}
    </>
  );
}
