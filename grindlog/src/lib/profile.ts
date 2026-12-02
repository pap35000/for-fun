import { supabase } from './supabase';

export const MIN_AGE = 18;
export const USERNAME_RULE = '3–20 letters, numbers or underscores';
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

export interface Profile {
  id: string;
  username: string;
  date_of_birth: string;
  /** Set by an admin (see supabase/admin.sql). */
  blocked?: boolean;
}

/** Returns an error message, or '' when the username is valid. */
export function usernameProblem(name: string): string {
  if (!name) return 'Choose a username.';
  if (name.length < 3) return 'Username is too short (at least 3 characters).';
  if (name.length > 20) return 'Username is too long (at most 20 characters).';
  if (!USERNAME_RE.test(name)) return 'Use only letters, numbers and underscores.';
  return '';
}

/** Full years between a yyyy-mm-dd birth date and `today`. */
export function ageOn(dob: string, today: Date = new Date()): number {
  const [y, m, d] = dob.split('-').map(Number);
  let age = today.getFullYear() - y;
  const month = today.getMonth() + 1;
  if (month < m || (month === m && today.getDate() < d)) age--;
  return age;
}

/** Returns an error message, or '' when the date of birth is valid. */
export function dobProblem(dob: string, today: Date = new Date()): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return 'Enter your date of birth.';
  const [y, m, d] = dob.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return 'That date does not exist.';
  if (date > today) return 'Date of birth is in the future.';
  if (y < 1900) return 'Check the year of birth.';
  if (ageOn(dob, today) < MIN_AGE) return `You must be at least ${MIN_AGE} years old to use GrindLog.`;
  return '';
}

/** Latest allowed birth date (yyyy-mm-dd) for the date picker. */
export function maxDob(today: Date = new Date()): string {
  const d = new Date(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate());
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** true / false, or null if it couldn't be checked (e.g. offline or the database isn't set up). */
export async function isUsernameAvailable(name: string): Promise<boolean | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('username_available', { name });
  return error ? null : Boolean(data);
}

export async function fetchProfile(userId: string): Promise<{ profile: Profile | null; error: string }> {
  if (!supabase) return { profile: null, error: '' };
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  return { profile: (data as Profile | null) ?? null, error: error ? error.message : '' };
}

/**
 * Keep the account's display name (shown in Supabase's list of users) equal to the username.
 * Best effort: a failure here never blocks the player.
 */
export async function syncDisplayName(username: string, current: unknown): Promise<void> {
  if (!supabase || current === username) return;
  await supabase.auth.updateUser({ data: { display_name: username } }).catch(() => undefined);
}

export async function createProfile(profile: Profile): Promise<string> {
  if (!supabase) return 'Accounts are not set up.';
  const { error } = await supabase.from('profiles').insert(profile);
  if (!error) return '';
  if (error.code === '23505') return 'That username was just taken. Try another one.';
  return error.message;
}
