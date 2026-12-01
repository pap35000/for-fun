import { createContext, useCallback, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useAuth } from '../lib/auth';
import { createProfile, dobProblem, fetchProfile, syncDisplayName, usernameProblem, type Profile } from '../lib/profile';
import { DobField, UsernameField } from './AuthScreen';

const ProfileContext = createContext<Profile | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useProfile = () => useContext(ProfileContext);

/**
 * After log in: load the account's profile (username, date of birth).
 * Accounts made before usernames existed get a one-time "complete your profile" step.
 */
export function ProfileGate({ userId, children }: { userId: string; children: ReactNode }) {
  const { session } = useAuth();
  const currentDisplayName = session?.user.user_metadata?.display_name;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setState('loading');
    const r = await fetchProfile(userId);
    if (r.error) {
      setError(r.error);
      setState('error');
    } else if (r.profile) {
      setProfile(r.profile);
      setState('ready');
      // Accounts made before display names were set get theirs filled in now.
      syncDisplayName(r.profile.username, currentDisplayName);
    } else setState('missing');
    // Only re-run for a different account, not on every token refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  if (state === 'loading') return <div className="center-msg muted">Loading your profile…</div>;
  if (state === 'error') {
    const tableMissing = /could not find the table|does not exist|schema cache/i.test(error);
    return (
      <div className="auth-wrap">
        <div className="card auth-card" role="alert">
          <h2>Couldn't load your profile</h2>
          <p>
            {tableMissing
              ? 'The profiles table is missing. In Supabase open SQL Editor, run the file grindlog/supabase/profiles.sql, then click Retry.'
              : error}
          </p>
          <button className="primary" onClick={load}>
            Retry
          </button>
        </div>
      </div>
    );
  }
  if (state === 'missing')
    return (
      <CompleteProfile
        userId={userId}
        onDone={(p) => {
          syncDisplayName(p.username, currentDisplayName);
          setProfile(p);
          setState('ready');
        }}
      />
    );
  return <ProfileContext.Provider value={profile}>{children}</ProfileContext.Provider>;
}

function CompleteProfile({ userId, onDone }: { userId: string; onDone: (p: Profile) => void }) {
  const { signOut } = useAuth();
  const [username, setUsername] = useState('');
  const [availability, setAvailability] = useState('idle');
  const [dob, setDob] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const problems = [usernameProblem(username), availability === 'taken' ? `The username "${username}" is already taken.` : '', dobProblem(dob)].filter(Boolean);
    if (problems.length) {
      setError(problems.join(' '));
      return;
    }
    setBusy(true);
    const p = { id: userId, username, date_of_birth: dob };
    const err = await createProfile(p);
    setBusy(false);
    if (err) setError(err);
    else onDone(p);
  };

  return (
    <div className="auth-wrap">
      <form className="card auth-card auth-form" onSubmit={submit} noValidate>
        <div className="brand big-brand">♠ GrindLog</div>
        <h2>Complete your profile</h2>
        <p className="muted">Choose a username and add your date of birth to continue.</p>
        <UsernameField value={username} onChange={setUsername} onAvailability={setAvailability} />
        <DobField value={dob} onChange={setDob} />
        {error && <p className="form-errors" role="alert">{error}</p>}
        <button type="submit" className="primary big" disabled={busy}>
          {busy ? 'Saving…' : 'Continue'}
        </button>
        <button type="button" className="link" onClick={() => signOut()}>
          Log out
        </button>
      </form>
    </div>
  );
}
