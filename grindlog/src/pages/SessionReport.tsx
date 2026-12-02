import { Link, useParams } from 'react-router-dom';
import { EntryTable } from '../components/EntryTable';
import { LumpNote } from '../components/LumpNote';
import { StatsGrid } from '../components/StatsGrid';
import { buyIn, computeStats, distinct, filterByRange, sessionDay, sessionHours } from '../lib/calc';
import { addDays, formatHours, monthRange, weekRange } from '../lib/dates';
import { pct, tone, useMoney } from '../lib/format';
import { useHiddenStats } from '../lib/settings';
import { useStore } from '../lib/store';

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function SessionReport() {
  const { id } = useParams();
  const { data } = useStore();
  const money = useMoney();
  const hidden = useHiddenStats();
  const session = data.sessions.find((s) => s.id === id);
  if (!session) return <div className="page"><p>Session not found. <Link to="/">Go home</Link></p></div>;

  const entries = data.entries.filter((e) => e.sessionId === session.id);
  const stats = computeStats(entries, [session]);
  const freeEntries = entries.filter((e) => buyIn(e) === 0);
  const day = sessionDay(session);

  // Previous 30 days, excluding this session, as the "usual" baseline.
  const before = filterByRange(
    { sessions: data.sessions.filter((s) => s.id !== session.id && s.endedAt), entries: data.entries },
    { from: addDays(day, -30), to: day },
  );
  const usual = computeStats(before.entries, before.sessions);
  const perSession = (v: number) => (usual.sessions ? v / usual.sessions : null);

  const week = filterByRange(data, { from: weekRange(day).from, to: day });
  const month = filterByRange(data, { from: monthRange(day).from, to: day });
  const weekStats = computeStats(week.entries, week.sessions);
  const monthStats = computeStats(month.entries, month.sessions);

  const insights: string[] = [];
  if (stats.abi != null && usual.abi != null) {
    const diff = (stats.abi - usual.abi) / usual.abi;
    if (Math.abs(diff) >= 0.2)
      insights.push(
        `Your ABI today was ${money(stats.abi)} vs your usual ${money(usual.abi)}: you played ${diff > 0 ? 'above' : 'below'} your normal level.`,
      );
  }
  const usualTourn = perSession(usual.tournaments);
  if (usualTourn && stats.tournaments > usualTourn * 1.3)
    insights.push(`You played ${stats.tournaments} tournaments vs about ${Math.round(usualTourn)} in a usual session.`);
  if (stats.reEntryRate > 0.5 && stats.reEntryRate > usual.reEntryRate + 0.15)
    insights.push(`Re-entry rate was ${pct(stats.reEntryRate)} (usually ${pct(usual.reEntryRate)}).`);
  if (session.tilt) insights.push('You marked this session as tilted. Worth a short review before the next one.');
  if (session.mentalAfter != null && session.mentalBefore != null && session.mentalAfter < session.mentalBefore - 1)
    insights.push('Your mental state dropped a lot during this session.');

  return (
    <div className="page">
      <div className="section-head">
        <div>
          <h1>Session report</h1>
          <p className="muted">
            {new Date(session.startedAt).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })} ·{' '}
            {formatHours(sessionHours(session))}
            {session.breakMinutes ? ` (incl. ${session.breakMinutes} min break)` : ''} ·{' '}
            {distinct(entries.map((e) => e.site)).join(', ') || (session.lumpBuyIns != null ? 'added as totals' : 'no sites')}
          </p>
        </div>
        <div className="actions">
          <Link className="button" to={`/session/${session.id}`}>Edit</Link>
          <Link className="button primary" to="/">Done</Link>
        </div>
      </div>

      <div className={`card result-banner ${tone(stats.profit)}`}>
        <div className="stat-label">Session result</div>
        <div className="big-number">{money(stats.profit)}</div>
        <div className="muted">
          {plural(stats.tournaments, 'tournament')} · {plural(stats.bullets, 'bullet')} · {money(stats.totalCost)} invested · ROI {pct(stats.roi)}
          {!hidden.has('rake') && ` · rake paid ${money(stats.rake)}`}
        </div>
      </div>

      {freeEntries.length > 0 && (
        <div className="card warn">
          <strong>{plural(freeEntries.length, 'tournament')} saved with a 0 buy-in</strong>
          <p className="small">
            {freeEntries.map((e) => e.name).join(', ')}. If these weren't freerolls, open <Link to={`/session/${session.id}`}>Edit</Link> and fix the buy-in, otherwise ROI and ABI will be wrong.
          </p>
        </div>
      )}

      <StatsGrid stats={stats} extended />
      <LumpNote stats={stats} />

      {insights.length > 0 && (
        <div className="card">
          <h3>Compared with your last 30 days</h3>
          <ul className="insights">
            {insights.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      )}

      <div className="card">
        <h3>Running totals</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th></th><th className="r">Tourn.</th><th className="r">ABI</th><th className="r">Profit</th><th className="r">ROI</th><th className="r">Hours</th></tr>
            </thead>
            <tbody>
              {([['This week so far', weekStats], ['This month so far', monthStats]] as const).map(([label, s]) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td className="r">{s.tournaments}</td>
                  <td className="r">{money(s.abi)}</td>
                  <td className={`r ${tone(s.profit)}`}>{money(s.profit)}</td>
                  <td className="r">{pct(s.roi)}</td>
                  <td className="r">{formatHours(s.hours)}</td>
                </tr>
              ))}
              <tr>
                <td>Usual session (last 30 days)</td>
                <td className="r">{usualTourn ? usualTourn.toFixed(1) : '–'}</td>
                <td className="r">{money(usual.abi)}</td>
                <td className={`r ${tone(perSession(usual.profit))}`}>{money(perSession(usual.profit))}</td>
                <td className="r">{pct(usual.roi)}</td>
                <td className="r">{usual.sessions ? formatHours(usual.hours / usual.sessions) : '–'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {(session.notes || session.mentalBefore || session.mentalAfter || session.tags.length > 0) && (
        <div className="card">
          <h3>Notes</h3>
          {(session.mentalBefore || session.mentalAfter) && (
            <p>Mental state: {session.mentalBefore ?? '–'} → {session.mentalAfter ?? '–'} (out of 5){session.tilt ? ' · tilted' : ''}</p>
          )}
          {session.tags.length > 0 && <p>{session.tags.map((t) => <span className="tag" key={t}>#{t}</span>)}</p>}
          {session.notes && <p className="pre">{session.notes}</p>}
        </div>
      )}

      <div className="card">
        <h3>Tournaments</h3>
        <EntryTable entries={entries} />
      </div>
    </div>
  );
}
