import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { RESET_FLAG, supabase } from './supabase';

const openedFromResetLink = () => new URLSearchParams(window.location.search).has(RESET_FLAG);

/** Remove ?code=... and ?reset from the address bar once handled. */
function cleanUrl() {
  if (window.location.search) window.history.replaceState(null, '', window.location.pathname + window.location.hash);
}

interface Auth {
  session: Session | null;
  loading: boolean;
  /** True after the user opened a password-reset link: they must choose a new password. */
  recovery: boolean;
  finishRecovery: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!!supabase);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const fromReset = openedFromResetLink();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session && fromReset) setRecovery(true);
      setLoading(false);
      cleanUrl();
    });
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && fromReset)) setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value: Auth = {
    session,
    loading,
    recovery,
    finishRecovery: () => setRecovery(false),
    signOut: async () => {
      await supabase?.auth.signOut();
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): Auth {
  const a = useContext(AuthContext);
  if (!a) throw new Error('useAuth must be used inside AuthProvider');
  return a;
}
