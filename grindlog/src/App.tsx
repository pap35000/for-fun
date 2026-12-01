import { HashRouter, MemoryRouter, NavLink, Route, Routes } from 'react-router-dom';
import { IN_ARTIFACT } from './lib/env';
import { StoreProvider, useStore } from './lib/store';
import { useTheme, type ThemeChoice } from './lib/theme';
import { Bankroll } from './pages/Bankroll';
import { Home } from './pages/Home';
import { Reports } from './pages/Reports';
import { SessionPage } from './pages/SessionPage';
import { SessionReport } from './pages/SessionReport';
import { Sessions } from './pages/Sessions';

const THEMES: [ThemeChoice, string][] = [
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['auto', 'Auto'],
];

function ThemeSwitch() {
  const [theme, setTheme] = useTheme();
  return (
    <div className="theme-switch" role="group" aria-label="Colour theme">
      {THEMES.map(([value, label]) => (
        <button key={value} type="button" className={theme === value ? 'on' : ''} aria-pressed={theme === value} onClick={() => setTheme(value)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function Nav() {
  const { activeSession } = useStore();
  return (
    <header className="topbar">
      <NavLink to="/" className="brand">♠ GrindLog</NavLink>
      <div className="topbar-right">
      <nav>
        <NavLink to="/" end>Home</NavLink>
        {activeSession && <NavLink to={`/session/${activeSession.id}`} className="live-link">● Live</NavLink>}
        <NavLink to="/sessions">Sessions</NavLink>
        <NavLink to="/reports">Reports</NavLink>
        <NavLink to="/bankroll">Bankroll</NavLink>
      </nav>
      <ThemeSwitch />
      </div>
    </header>
  );
}

// The published page keeps only simple URL hashes, so it routes in memory instead.
const Router = IN_ARTIFACT ? MemoryRouter : HashRouter;

export default function App() {
  return (
    <StoreProvider>
      <Router>
        <Nav />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/sessions" element={<Sessions />} />
            <Route path="/session/:id" element={<SessionPage />} />
            <Route path="/session/:id/report" element={<SessionReport />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/bankroll" element={<Bankroll />} />
          </Routes>
        </main>
      </Router>
    </StoreProvider>
  );
}
