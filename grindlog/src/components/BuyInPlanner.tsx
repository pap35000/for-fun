import { useState } from 'react';
import { num, useMoney } from '../lib/format';
import { parseAmount } from '../lib/parse';
import { buyInsCovered, maxAbiFor } from '../lib/planner';
import { useStore } from '../lib/store';

/** Bankroll ÷ the ABI the player wants to play = how many buy-ins they have (and the reverse). */
export function BuyInPlanner({ bankroll }: { bankroll: number }) {
  const { data, saveSettings } = useStore();
  const money = useMoney();
  const [abiText, setAbiText] = useState(data.settings.targetAbi ? String(data.settings.targetAbi) : '');
  const [countText, setCountText] = useState(String(data.settings.targetBuyIns ?? 100));
  const abi = parseAmount(abiText);
  const count = parseAmount(countText);
  const covered = buyInsCovered(bankroll, abi);
  const maxAbi = count != null ? maxAbiFor(bankroll, count) : null;

  return (
    <div className="card planner">
      <h3>Buy-in planner</h3>
      <div className="planner-grid">
        <div>
          <label>
            <span>ABI you want to play</span>
            <input
              id="planner-abi"
              inputMode="decimal"
              placeholder="e.g. 1"
              value={abiText}
              onChange={(e) => {
                setAbiText(e.target.value);
                const v = parseAmount(e.target.value);
                saveSettings({ ...data.settings, targetAbi: v != null && v > 0 ? v : undefined });
              }}
            />
          </label>
          <p className="planner-result" aria-live="polite">
            {covered == null ? (
              <span className="muted">Type an ABI to see how many buy-ins your bankroll covers.</span>
            ) : (
              <>
                <strong>{num(covered, covered < 10 ? 1 : 0)}</strong> buy-ins
                <span className="muted small">
                  {' '}
                  ({money(bankroll)} ÷ {money(abi)})
                </span>
              </>
            )}
          </p>
        </div>
        <div>
          <label>
            <span>Buy-ins you want to keep</span>
            <input
              id="planner-count"
              inputMode="numeric"
              value={countText}
              onChange={(e) => {
                setCountText(e.target.value);
                const v = parseAmount(e.target.value);
                saveSettings({ ...data.settings, targetBuyIns: v != null && v > 0 ? Math.round(v) : undefined });
              }}
            />
          </label>
          <p className="planner-result" aria-live="polite">
            {maxAbi == null ? (
              <span className="muted">Type a number of buy-ins.</span>
            ) : (
              <>
                Highest ABI: <strong>{money(maxAbi)}</strong>
              </>
            )}
          </p>
        </div>
      </div>
      <p className="muted small">
        Your bankroll is {money(bankroll)}. Many tournament regs keep 100 or more buy-ins because tournament results swing a lot; choose what fits you.
      </p>
    </div>
  );
}
