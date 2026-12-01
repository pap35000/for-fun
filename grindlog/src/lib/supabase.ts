import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { IN_ARTIFACT } from './env';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Null when the Supabase keys aren't set, and always in the published claude.ai page:
 * the app then runs in local-only mode, as before.
 */
export const supabase: SupabaseClient | null = !IN_ARTIFACT && url && key
    // PKCE puts the email-link code in ?code=, which doesn't clash with the app's #/ routes.
    ? createClient(url, key, { auth: { flowType: 'pkce' } })
    : null;

export const ACCOUNTS_ENABLED = supabase !== null;

/** Table holding one JSON document of app data per user (see supabase/schema.sql). */
export const DATA_TABLE = 'user_data';

/** Query flag added to password-reset links so the app knows to ask for a new password. */
export const RESET_FLAG = 'reset';
