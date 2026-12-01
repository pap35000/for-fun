import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { dobProblem, isUsernameAvailable, maxDob, MIN_AGE, USERNAME_RULE, usernameProblem } from '../lib/profile';
import { RESET_FLAG, supabase } from '../lib/supabase';

type Mode = 'login' | 'register' | 'forgot';

export const MIN_PASSWORD = 8;

/** Friendlier wording for the most common Supabase auth errors. */
export function explain(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email first: open the link we sent you.';
  if (/already registered/i.test(message)) return 'There is already an account with this email. Log in instead.';
  if (/database error saving new user/i.test(message))
    return "Couldn't create the account. The username may have just been taken: try another one.";
  if (/invalid api key|no api key/i.test(message))
    return 'The app is not connected to Supabase correctly: check VITE_SUPABASE_ANON_KEY in .env.local (the full Publishable key, copied with its copy button), then restart npm run dev.';
  if (/failed to fetch|network/i.test(message)) return "Can't reach the server. Check your internet connection and try again.";
  return message;
}

type Availability = 'idle' | 'checking' | 'free' | 'taken' | 'unknown';

/** Username input that checks the rules and whether the name is free, while typing. */
export function UsernameField({
  value,
  onChange,
  onAvailability,
}: {
  value: string;
  onChange: (v: string) => void;
  onAvailability: (a: Availability) => void;
}) {
  const [status, setStatus] = useState<Availability>('idle');
  const problem = value ? usernameProblem(value) : '';

  useEffect(() => {
    if (!value || usernameProblem(value)) {
      setStatus('idle');
      onAvailability('idle');
      return;
    }
    setStatus('checking');
    onAvailability('checking');
    let cancelled = false;
    const t = setTimeout(async () => {
      const free = await isUsernameAvailable(value);
      if (cancelled) return;
      const s: Availability = free === null ? 'unknown' : free ? 'free' : 'taken';
      setStatus(s);
      onAvailability(s);
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // onAvailability is a setter from the parent; re-running on value changes is enough.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <label>
      <span>Username</span>
      <input
        id="auth-username"
        autoComplete="username"
        required
        maxLength={20}
        value={value}
        onChange={(e) => onChange(e.target.value.trim())}
        aria-describedby="username-hint"
      />
      <small id="username-hint" className={`hint ${problem || status === 'taken' ? 'warn-text' : ''}`}>
        {problem ||
          (status === 'checking' && 'Checking…') ||
          (status === 'free' && `"${value}" is available`) ||
          (status === 'taken' && `"${value}" is already taken`) ||
          (status === 'unknown' && "Couldn't check right now; we'll check when you register.") ||
          USERNAME_RULE}
      </small>
    </label>
  );
}

export function DobField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label>
      <span>Date of birth</span>
      <input id="auth-dob" type="date" required min="1900-01-01" max={maxDob()} value={value} onChange={(e) => onChange(e.target.value)} />
      <small className="hint">You must be {MIN_AGE} or older.</small>
    </label>
  );
}

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [availability, setAvailability] = useState<Availability>('idle');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [dob, setDob] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const switchTo = (m: Mode) => {
    setMode(m);
    setError('');
    setInfo('');
  };

  const registerProblems = (): string[] => {
    const p: string[] = [];
    const u = usernameProblem(username);
    if (u) p.push(u);
    else if (availability === 'taken') p.push(`The username "${username}" is already taken.`);
    if (password.length < MIN_PASSWORD) p.push(`Password must be at least ${MIN_PASSWORD} characters.`);
    else if (password !== confirm) p.push("The two passwords don't match.");
    const d = dobProblem(dob);
    if (d) p.push(d);
    return p;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!supabase) return;
    setError('');
    setInfo('');
    if (mode === 'register') {
      const p = registerProblems();
      if (p.length) {
        setError(p.join(' '));
        return;
      }
    } else if (mode === 'login' && password.length < MIN_PASSWORD) {
      setError('Wrong email or password.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setError(explain(error.message));
      } else if (mode === 'register') {
        // Last-moment check, in case someone took the name while the form was open.
        if ((await isUsernameAvailable(username)) === false) {
          setAvailability('taken');
          setError(`The username "${username}" is already taken.`);
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + window.location.pathname,
            // Saved by the database into the profiles table (see supabase/profiles.sql).
            // display_name also fills the Display name column in Supabase's list of users.
            data: { username, date_of_birth: dob, display_name: username },
          },
        });
        if (error) setError(explain(error.message));
        else if (!data.session) {
          setInfo('Account created. Check your email and click the link to confirm it, then log in.');
          setPassword('');
          setConfirm('');
          setMode('login');
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}${window.location.pathname}?${RESET_FLAG}=1`,
        });
        if (error) setError(explain(error.message));
        else setInfo('If an account exists for this email, we sent a link to reset the password.');
      }
    } catch (e) {
      setError(explain(e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  };

  const mismatch = mode === 'register' && confirm !== '' && confirm !== password;

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <div className="brand big-brand">♠ GrindLog</div>
        <p className="muted">Track every tournament session. Your data is saved to your account, so it's the same on every PC.</p>

        {mode !== 'forgot' && (
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => switchTo('login')}>
              Log in
            </button>
            <button role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => switchTo('register')}>
              Register
            </button>
          </div>
        )}
        {mode === 'forgot' && <h2>Reset your password</h2>}

        <form className="auth-form" onSubmit={submit} noValidate={mode === 'register'}>
          {mode === 'register' && <UsernameField value={username} onChange={setUsername} onAvailability={setAvailability} />}
          <label>
            <span>Email</span>
            <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          {mode !== 'forgot' && (
            <label>
              <span>Password{mode === 'register' ? ` (at least ${MIN_PASSWORD} characters)` : ''}</span>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
          )}
          {mode === 'register' && (
            <label>
              <span>Confirm password</span>
              <input
                id="auth-confirm"
                type="password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                aria-invalid={mismatch}
              />
              {mismatch && <small className="hint warn-text">The passwords don't match yet.</small>}
            </label>
          )}
          {mode === 'register' && <DobField value={dob} onChange={setDob} />}

          {error && <p className="form-errors" role="alert">{error}</p>}
          {info && <p className="auth-info" role="status">{info}</p>}

          <button type="submit" className="primary big" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : mode === 'register' ? 'Create account' : 'Send reset link'}
          </button>
        </form>

        {mode === 'login' && (
          <button className="link" onClick={() => switchTo('forgot')}>
            Forgot your password?
          </button>
        )}
        {mode === 'forgot' && (
          <button className="link" onClick={() => switchTo('login')}>
            ← Back to log in
          </button>
        )}
      </div>
    </div>
  );
}

/** Shown after the user opens a password-reset link from their email. */
export function NewPasswordScreen() {
  const { finishRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!supabase) return;
    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(explain(error.message));
    else finishRecovery();
  };

  return (
    <div className="auth-wrap">
      <form className="card auth-card auth-form" onSubmit={submit}>
        <h2>Choose a new password</h2>
        <label>
          <span>New password (at least {MIN_PASSWORD} characters)</span>
          <input id="new-password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <label>
          <span>Confirm new password</span>
          <input id="new-password-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        {error && <p className="form-errors" role="alert">{error}</p>}
        <button type="submit" className="primary big" disabled={busy}>
          {busy ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </div>
  );
}
