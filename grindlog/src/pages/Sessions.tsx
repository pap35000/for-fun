import { Link } from 'react-router-dom';
import { computeStats, distinct, sessionHours } from '../lib/calc';
import { formatHours } from '../lib/dates';
import { pct, tone, useMoney } from '../lib/format';
import { useStore } from '../lib/store';

export function Sessions() {
  const { data } = useStore();
  const money = useMoney();
  const sessions = [...data.sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  return (
    <div className="page">
      <div className="section-head">
        <h1>Sessions</h1>
        <Link className="button" to="/add-session">
          Add past session
        </Link>
      </div>
      {!sessions.length && <p className="muted">No sessions yet. Start one from the home screen.</p>}
      {sessions.length > 0 && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Sites</th>
                  <th className="r">Length</th>
                  <th className="r">Tourn.</th>
                  <th className="r">ABI</th>
                  <th className="r">Profit</th>
                  <th className="r">ROI</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => {
                  const entries = data.entries.filter((e) => e.sessionId === s.id);
                  const st = computeStats(entries, [s]);
                  return (
                    <tr key={s.id}>
                      <td>
                        <Link to={s.endedAt ? `/session/${s.id}/report` : `/session/${s.id}`}>
                          {new Date(s.startedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                        </Link>
                        {!s.endedAt && <span className="badge inline">Live</span>}
                        {s.tilt && <span className="tag">tilt</span>}
                      </td>
                      <td className="small">{distinct(entries.map((e) => e.site)).join(', ')}</td>
                      <td className="r">{formatHours(sessionHours(s))}</td>
                      <td className="r">{st.tournaments}</td>
                      <td className="r">{money(st.abi)}</td>
                      <td className={`r ${tone(st.profit)}`}>{money(st.profit)}</td>
                      <td className={`r ${tone(st.roi)}`}>{pct(st.roi)}</td>
                      <td className="r">
                        <Link to={`/session/${s.id}`} className="small">Edit</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
