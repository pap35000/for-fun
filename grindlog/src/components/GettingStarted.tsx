import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useTips } from './Tip';

/** Shown on the home screen until the player has played a session (or closes it). */
export function GettingStarted() {
  const { data, startSession } = useStore();
  const tips = useTips();
  const navigate = useNavigate();
  if (data.sessions.length > 0 || !tips.isOpen('welcome')) return null;
  return (
    <div className="card getting-started">
      <div className="section-head">
        <h2>Getting started</h2>
        <button type="button" className="small-btn" onClick={() => tips.close('welcome')}>
          Close
        </button>
      </div>
      <ol className="steps">
        <li>
          <strong>Start a session</strong> when you sit down to play. The timer starts and the live bar shows your numbers.
        </li>
        <li>
          <strong>Register each tournament</strong> by its name with the buy-in in it, e.g. <em>Bounty Hunters $54</em>. GrindLog reads the buy-in from
          the name.
        </li>
        <li>
          <strong>Add your cashes</strong> in the Cashes box as they happen. Everything you don't add counts as a bust.
        </li>
        <li>
          <strong>End the session</strong> to see your report. Your week and month then appear on this screen.
        </li>
      </ol>
      <p className="muted small">
        Played already today? Use <Link to="/add-session">Add past session</Link>. Choose which stats you see in <Link to="/settings">Settings</Link>.
      </p>
      <div className="actions">
        <button className="primary" onClick={() => navigate(`/session/${startSession().id}`)}>
          Start my first session
        </button>
      </div>
    </div>
  );
}
