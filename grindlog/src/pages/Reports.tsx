import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BreakdownTable } from '../components/BreakdownTable';
import { ProfitChart } from '../components/ProfitChart';
import { LumpNote } from '../components/LumpNote';
import { StatsGrid } from '../components/StatsGrid';
import { bankrollAt, rakebackIn } from '../lib/bankroll';
import { computeStats, cumulativeProfit, entryProfit, filterByRange, groupData, maxDownswing, topResults } from '../lib/calc';
import { entriesCsv, download } from '../lib/csv';
import { addDays, addMonths, dateKey, formatRange, monthLabel, monthRange, weekRange, type Range } from '../lib/dates';
import { num, tone, useMoney } from '../lib/format';
import { IN_ARTIFACT } from '../lib/env';
import { useStore } from '../lib/store';
import type { Entry } from '../types';
import { CustomReport } from './CustomReport';

type Tab = 'weekly' | 'monthly' | 'custom';

export function Reports() {
  const [params, setParams] = useSearchParams();
  const tab = (['weekly', 'monthly', 'custom'].includes(params.get('tab') ?? '') ? params.get('tab') : 'weekly') as Tab;

  return (
    <div className="page">
      <h1>Reports</h1>
      <div className="tabs" role="tablist">
        {(['weekly', 'monthly', 'custom'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setParams({ tab: t })}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      {tab === 'custom' ? <CustomReport /> : <PeriodReport kind={tab} key={tab} />}
    </div>
  );
}

function PeriodReport({ kind }: { kind: 'weekly' | 'monthly' }) {
  const { data } = useStore();
  const money = useMoney();
  const [anchor, setAnchor] = useState(() => dateKey(new Date()));

  const rangeOf = (key: string): Range => (kind === 'weekly' ? weekRange(key) : monthRange(key));
  const shift = (key: string, dir: number) => (kind === 'weekly' ? addDays(key, 7 * dir) : addMonths(key, dir));
  const range = rangeOf(anchor);
  const prevRange = rangeOf(shift(anchor, -1));

  const cur = filterByRange(data, range);
  const prev = filterByRange(data, prevRange);
  const stats = computeStats(cur.entries, cur.sessions);
  const prevStats = computeStats(prev.entries, prev.sessions);
  const points = cumulativeProfit(cur);
  const rb = rakebackIn(data, range.from, range.to);
  const bankrollEnd = bankrollAt(data, range.to);
  const { best, worst } = topResults(cur.entries, 5);
  const isCurrent = range.to >= dateKey(new Date());
  const title = kind === 'weekly' ? formatRange(range) : monthLabel(range.from);

  return (
    <>
      <div className="period-nav">
        <button onClick={() => setAnchor(shift(anchor, -1))}>← Previous</button>
        <h2>{title}</h2>
        <button onClick={() => setAnchor(shift(anchor, 1))} disabled={isCurrent}>Next →</button>
      </div>

      {!cur.entries.length && !cur.sessions.length ? (
        <p className="muted">No tournaments in this {kind === 'weekly' ? 'week' : 'month'}.</p>
      ) : (
        <>
          <p className="muted small">Changes are compared with the previous {kind === 'weekly' ? 'week' : 'month'}.</p>
          <StatsGrid stats={stats} compare={prevStats} extended />
          <LumpNote stats={stats} />

          <div className="card bankroll-strip">
            <div><div className="stat-label">Profit</div><div className={`stat-value ${tone(stats.profit)}`}>{money(stats.profit)}</div></div>
            <div><div className="stat-label">Rakeback</div><div className="stat-value">{money(rb)}</div></div>
            <div><div className="stat-label">Net incl. rakeback</div><div className={`stat-value ${tone(stats.profit + rb)}`}>{money(stats.profit + rb)}</div></div>
            <div><div className="stat-label">Biggest downswing</div><div className="stat-value">{money(maxDownswing(points))}</div></div>
            <div><div className="stat-label">Bankroll at end</div><div className="stat-value">{money(bankrollEnd)}</div></div>
            <div><div className="stat-label">Bankroll in ABIs</div><div className="stat-value">{stats.abi ? num(bankrollEnd / stats.abi, 0) : '–'}</div></div>
          </div>

          <ProfitChart points={points} />

          <div className="two-col">
            <BreakdownTable title="By site" groups={groupData(cur, 'site')} />
            <BreakdownTable title="By format" groups={groupData(cur, 'format')} />
            <BreakdownTable title="By speed" groups={groupData(cur, 'speed')} />
            <BreakdownTable title="By buy-in level" groups={groupData(cur, 'tier')} />
          </div>
          <BreakdownTable title={kind === 'weekly' ? 'By day' : 'By week'} groups={groupData(cur, kind === 'weekly' ? 'day' : 'week')} showHours />

          <div className="two-col">
            <ResultList title="Top 5 results" entries={best} />
            <ResultList title="Worst 5 results" entries={worst} />
          </div>

          {!IN_ARTIFACT && (
            <div className="actions">
              <button onClick={() => download(`grindlog-${kind}-${range.from}.csv`, entriesCsv(cur.entries, cur.sessions))}>
                Export tournaments (CSV)
              </button>
              <button onClick={() => window.print()}>Print / save as PDF</button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function ResultList({ title, entries }: { title: string; entries: Entry[] }) {
  const money = useMoney();
  return (
    <div className="card">
      <h3>{title}</h3>
      {!entries.length ? (
        <p className="muted small">None.</p>
      ) : (
        <ol className="result-list">
          {entries.map((e) => (
            <li key={e.id}>
              <span>
                {e.name} <span className="muted small">({e.site}{e.finish ? `, ${e.finish}${e.fieldSize ? `/${e.fieldSize}` : ''}` : ''})</span>
              </span>
              <strong className={tone(entryProfit(e))}>{money(entryProfit(e))}</strong>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
