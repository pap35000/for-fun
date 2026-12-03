import { HashRouter, MemoryRouter, Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './lib/auth';
import { IN_ARTIFACT } from './lib/env';
import { StoreProvider, useStore, type SyncStatus } from './lib/store';
import { ACCOUNTS_ENABLED } from './lib/supabase';
import { useTheme, type ThemeChoice } from './lib/theme';
import { AuthScreen, NewPasswordScreen } from './pages/AuthScreen';
import { ProfileGate, useAdminMode, useProfile } from './pages/ProfileGate';
import { Admin } from './pages/Admin';
import { AppConfigProvider, useAppConfig } from './lib/appConfigContext';
import { Bankroll } from './pages/Bankroll';
import { Home } from './pages/Home';
import { Reports } from './pages/Reports';
import { SessionPage } from './pages/SessionPage';
import { SessionReport } from './pages/SessionReport';
import { Sessions } from './pages/Sessions';
import { AddPastSession } from './pages/AddPastSession';
import { Settings } from './pages/Settings';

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

const SYNC_LABEL: Record<SyncStatus, string> = {
  local: '',
  loading: 'Loading…',
  saving: 'Saving…',
  saved: 'Saved',
  'load-error': "Couldn't load your data",
  'save-error': 'Not saved yet',
};

function AccountMenu() {
  const { session, signOut } = useAuth();
  const { sync, syncError, retrySync } = useStore();
  const profile = useProfile();
  const { isAdmin, adminView, setAdminView } = useAdminMode();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close the menu on a click anywhere outside it, or on Esc.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!session) return null;
  const failed = sync === 'load-error' || sync === 'save-error';
  return (
    <div className="account" ref={menuRef}>
      <span className={`sync ${failed ? 'neg' : 'muted'}`} role="status" title={failed ? syncError : undefined}>
        {SYNC_LABEL[sync]}
        {failed && (
          <button className="link small" onClick={retrySync}>
            Retry
          </button>
        )}
      </span>
      <button className="small-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        {profile?.username ?? session.user.email}
      </button>
      {open && (
        <div className="account-pop card">
          <p className="small muted">
            Signed in as <strong>{profile?.username}</strong>
            <br />
            {session.user.email}
          </p>
          {isAdmin && (
            <button
              onClick={() => {
                // Go straight to the side you switched to.
                setAdminView(!adminView);
                setOpen(false);
                navigate(adminView ? '/' : '/admin');
              }}
            >
              {adminView ? 'Use as player' : 'Use as admin'}
            </button>
          )}
          <button onClick={() => signOut()}>Log out</button>
        </div>
      )}
    </div>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function SyncProblem() {
  const { sync, syncError, retrySync } = useStore();
  if (sync !== 'load-error' && sync !== 'save-error') return null;
  return (
    <div className="card warn import-banner" role="alert">
      <p>
        <strong>{sync === 'load-error' ? "Couldn't load your data, so changes aren't being saved to your account yet." : "Your latest changes aren't saved to your account yet."}</strong>
      </p>
      <p className="small">{syncError}</p>
      <div className="actions">
        <button className="primary" onClick={retrySync}>Retry</button>
      </div>
    </div>
  );
}

/** The admin's message to all players; each player can close it until a new one is published. */
function AnnouncementBanner() {
  const { config } = useAppConfig();
  const text = config?.announcement ?? '';
  const stamp = config?.announcementUpdatedAt ?? '';
  const key = 'grindlog:announcement-closed';
  const [closed, setClosed] = useState(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  });
  if (!text || closed === stamp) return null;
  return (
    <div className="announcement" role="status">
      <span>{text}</span>
      <button
        type="button"
        className="chip-x"
        aria-label="Close message"
        onClick={() => {
          setClosed(stamp);
          try {
            localStorage.setItem(key, stamp);
          } catch {
            // ignore
          }
        }}
      >
        ×
      </button>
    </div>
  );
}

function ImportBanner() {
  const { importOffer, acceptImport, dismissImport } = useStore();
  if (!importOffer) return null;
  return (
    <div className="card warn import-banner">
      <p>
        <strong>Bring your existing data into your account?</strong> This browser has {plural(importOffer.sessions.length, 'session')} and{' '}
        {plural(importOffer.entries.length, 'tournament')} from before you registered.
      </p>
      <div className="actions">
        <button className="primary" onClick={acceptImport}>Import them</button>
        <button onClick={dismissImport}>Start fresh</button>
      </div>
    </div>
  );
}

/**
 * Hides the top bar while scrolling down and brings it back on the first scroll up,
 * so short windows (e.g. beside poker tables) keep as much room as possible for the content.
 */
function useHideOnScroll(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 60) setHidden(false); // always visible near the top
      else if (y > last + 4) setHidden(true); // scrolling down
      else if (y < last - 4) setHidden(false); // scrolling up
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return hidden;
}

function Nav() {
  const { activeSession } = useStore();
  const { adminView } = useAdminMode();
  const hidden = useHideOnScroll();
  return (
    <header className={`topbar ${hidden ? 'topbar-hidden' : ''}`}>
      <NavLink to={adminView ? '/admin' : '/'} className="brand">♠ GrindLog</NavLink>
      <div className="topbar-right">
      <nav>
        {adminView ? (
          <NavLink to="/admin" className="admin-link">Admin</NavLink>
        ) : (
          <>
            <NavLink to="/" end>Home</NavLink>
            {activeSession && <NavLink to={`/session/${activeSession.id}`} className="live-link">● Live</NavLink>}
            <NavLink to="/sessions">Sessions</NavLink>
            <NavLink to="/reports">Reports</NavLink>
            <NavLink to="/bankroll">Bankroll</NavLink>
            <NavLink to="/settings">Settings</NavLink>
          </>
        )}
      </nav>
      <ThemeSwitch />
      {ACCOUNTS_ENABLED && <AccountMenu />}
      </div>
    </header>
  );
}

// The published page keeps only simple URL hashes, so it routes in memory instead.
const Router = IN_ARTIFACT ? MemoryRouter : HashRouter;

function Shell() {
  const { sync } = useStore();
  const { adminView } = useAdminMode();
  if (sync === 'loading') return <div className="center-msg muted">Loading your data…</div>;
  return (
    <Router>
      <Nav />
      <main>
        <AnnouncementBanner />
        <SyncProblem />
        <ImportBanner />

          {adminView ? (
            // In admin mode the account only uses the admin panel.
            <Routes>
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          ) : (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/sessions" element={<Sessions />} />
            <Route path="/add-session" element={<AddPastSession />} />
            <Route path="/session/:id" element={<SessionPage />} />
            <Route path="/session/:id/report" element={<SessionReport />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/bankroll" element={<Bankroll />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          )}
      </main>
    </Router>
  );
}

/** With accounts on: log in first, then load that account's data. Without: the local-only app as before. */
function Gate() {
  const { session, loading, recovery } = useAuth();
  if (!ACCOUNTS_ENABLED)
    return (
      <StoreProvider>
        <Shell />
      </StoreProvider>
    );
  if (loading) return <div className="center-msg muted">Loading…</div>;
  if (recovery) return <NewPasswordScreen />;
  if (!session) return <AuthScreen />;
  return (
    <AppConfigProvider>
      <ProfileGate key={session.user.id} userId={session.user.id}>
        <StoreProvider userId={session.user.id}>
          <Shell />
        </StoreProvider>
      </ProfileGate>
    </AppConfigProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
