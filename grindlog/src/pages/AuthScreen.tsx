import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { RESET_FLAG, supabase } from '../lib/supabase';

type Mode = 'login' | 'register' | 'forgot';

const MIN_PASSWORD = 8;

/** Friendlier wording for the most common Supabase auth errors. */
function explain(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email first: open the link we sent you.';
  if (/already registered/i.test(message)) return 'There is already an account with this email. Log in instead.';
  if (/invalid api key|no api key/i.test(message))
    return 'The app is not connected to Supabase correctly: check VITE_SUPABASE_ANON_KEY in .env.local (the full Publishable key, copied with its copy button), then restart npm run dev.';
  if (/failed to fetch|network/i.test(message)) return "Can't reach the server. Check your internet connection and try again.";
  return message;
}

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const switchTo = (m: Mode) => {
    setMode(m);
    setError('');
    setInfo('');
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!supabase) return;
    setError('');
    setInfo('');
    if (mode !== 'forgot' && password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setError(explain(error.message));
      } else if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + window.location.pathname },
        });
        if (error) setError(explain(error.message));
        else if (!data.session) setInfo('Account created. Check your email and click the link to confirm it, then log in.');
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

        <form className="auth-form" onSubmit={submit}>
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
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!supabase) return;
    if (password.length < MIN_PASSWORD) {
      setError(`Password must be at least ${MIN_PASSWORD} characters.`);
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
        {error && <p className="form-errors" role="alert">{error}</p>}
        <button type="submit" className="primary big" disabled={busy}>
          {busy ? 'Saving…' : 'Save new password'}
        </button>
      </form>
    </div>
  );
}
