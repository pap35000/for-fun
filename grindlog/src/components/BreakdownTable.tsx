import type { Group } from '../lib/calc';
import { formatHours } from '../lib/dates';
import { pct, tone, useMoney } from '../lib/format';

export function BreakdownTable({ title, groups, showHours = false }: { title?: string; groups: Group[]; showHours?: boolean }) {
  const money = useMoney();
  if (!groups.length) return null;
  return (
    <div className="card">
      {title && <h3>{title}</h3>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th></th>
              <th className="r">Tourn.</th>
              <th className="r">Buy-ins</th>
              <th className="r">ABI</th>
              <th className="r">Profit</th>
              <th className="r">ROI</th>
              <th className="r">ITM</th>
              {showHours && <th className="r">Hours</th>}
              {showHours && <th className="r">Hourly</th>}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.key}>
                <td>{g.label}</td>
                <td className="r">{g.stats.tournaments}</td>
                <td className="r">{money(g.stats.totalCost)}</td>
                <td className="r">{money(g.stats.abi)}</td>
                <td className={`r ${tone(g.stats.profit)}`}>{money(g.stats.profit)}</td>
                <td className={`r ${tone(g.stats.roi)}`}>{pct(g.stats.roi)}</td>
                <td className="r">{pct(g.stats.itmPct)}</td>
                {showHours && <td className="r">{formatHours(g.stats.hours)}</td>}
                {showHours && <td className={`r ${tone(g.stats.hourly)}`}>{money(g.stats.hourly)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
