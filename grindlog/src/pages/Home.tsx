import { Link, useNavigate } from 'react-router-dom';
import { BreakdownTable } from '../components/BreakdownTable';
import { GettingStarted } from '../components/GettingStarted';
import { StatsGrid } from '../components/StatsGrid';
import { bankrollAt, recentAbi } from '../lib/bankroll';
import { computeStats, filterByRange, groupData, sessionHours } from '../lib/calc';
import { dateKey, formatHours, monthRange, weekRange } from '../lib/dates';
import { num, useMoney } from '../lib/format';
import { useStore } from '../lib/store';

export function Home() {
  const { data, activeSession, startSession } = useStore();
  const money = useMoney();
  const navigate = useNavigate();
  const today = dateKey(new Date());
  const week = filterByRange(data, weekRange(today));
  const month = filterByRange(data, monthRange(today));
  // Only periods with something played are shown.
  const showWeek = week.sessions.length > 0;
  const showMonth = month.sessions.length > 0;
  const bankroll = bankrollAt(data, today);
  const abi = recentAbi(data, today);

  return (
    <div className="page">
      <GettingStarted />
      {activeSession ? (
        <div className="card hero live">
          <div>
            <div className="badge">● Live</div>
            <h2>Session in progress</h2>
            <p className="muted">
              Started {new Date(activeSession.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
              {formatHours(sessionHours(activeSession))} ·{' '}
              {data.entries.filter((e) => e.sessionId === activeSession.id).length} tournaments
            </p>
          </div>
          <Link className="button primary" to={`/session/${activeSession.id}`}>
            Open session
          </Link>
        </div>
      ) : (
        <div className="card hero">
          <div>
            <h2>Ready to grind?</h2>
            <p className="muted">Start a session, register tournaments as you play, and get a report when you stop.</p>
          </div>
          <div className="hero-actions">
            <button className="primary big" onClick={() => navigate(`/session/${startSession().id}`)}>
              Start session
            </button>
            <Link className="button" to="/add-session">
              Add past session
            </Link>
          </div>
        </div>
      )}

      <div className="card bankroll-strip">
        <div>
          <div className="stat-label">Bankroll</div>
          <div className="stat-value">{money(bankroll)}</div>
        </div>
        <div>
          <div className="stat-label">ABI (30 days)</div>
          <div className="stat-value">{money(abi)}</div>
        </div>
        <div>
          <div className="stat-label">Bankroll in ABIs</div>
          <div className="stat-value">{abi ? num(bankroll / abi, 0) : '–'}</div>
        </div>
        {data.settings.targetAbi ? (
          <div>
            <div className="stat-label">Buy-ins at {money(data.settings.targetAbi)}</div>
            <div className="stat-value">{num(bankroll / data.settings.targetAbi, 0)}</div>
          </div>
        ) : null}
        <Link to="/bankroll" className="small">
          Edit bankroll →
        </Link>
      </div>

      {/* A period with nothing played isn't shown at all. */}
      {showWeek && (
      <section>
        <div className="section-head">
          <h2>This week</h2>
          <Link to="/reports?tab=weekly">Full weekly report →</Link>
        </div>
        <StatsGrid stats={computeStats(week.entries, week.sessions)} />
        <BreakdownTable title="Day by day" groups={groupData(week, 'day')} showHours />
      </section>
      )}

      {showMonth && (
      <section>
        <div className="section-head">
          <h2>This month</h2>
          <Link to="/reports?tab=monthly">Full monthly report →</Link>
        </div>
        <StatsGrid stats={computeStats(month.entries, month.sessions)} />
        <BreakdownTable title="Week by week" groups={groupData(month, 'week')} showHours />
      </section>
      )}
    </div>
  );
}
