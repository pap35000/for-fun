import type { AppDefaults } from './defaults';
import { supabase } from './supabase';

export interface AdminUser {
  id: string;
  username: string | null;
  email: string | null;
  date_of_birth: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  last_saved_at: string | null;
  sessions: number;
  tournaments: number;
  buy_ins: number;
  blocked: boolean;
  is_admin: boolean;
}

export interface ActivityDay {
  day: string;
  signups: number;
  players: number;
}

const need = () => {
  if (!supabase) throw new Error('Accounts are not set up.');
  return supabase;
};

/** Turn database errors into something an admin can act on. */
export function explainAdminError(message: string): string {
  if (/could not find the function|does not exist|schema cache/i.test(message))
    return 'The admin tools are not set up in the database yet. In Supabase open SQL Editor, run grindlog/supabase/admin.sql, then reload.';
  if (/admins only/i.test(message)) return 'This account is not an admin.';
  return message;
}

export async function isAdmin(): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('is_admin');
  return !error && data === true;
}

export async function fetchUsers(): Promise<AdminUser[]> {
  const { data, error } = await need().rpc('admin_users');
  if (error) throw new Error(explainAdminError(error.message));
  return ((data ?? []) as AdminUser[]).map((u) => ({ ...u, buy_ins: Number(u.buy_ins) || 0 }));
}

export async function fetchActivity(days = 30): Promise<ActivityDay[]> {
  const { data, error } = await need().rpc('admin_activity', { days });
  if (error) throw new Error(explainAdminError(error.message));
  return (data ?? []) as ActivityDay[];
}

export async function setBlocked(id: string, value: boolean): Promise<void> {
  const { error } = await need().rpc('admin_set_blocked', { target: id, value });
  if (error) throw new Error(explainAdminError(error.message));
}

export async function deleteUser(id: string): Promise<void> {
  const { error } = await need().rpc('admin_delete_user', { target: id });
  if (error) throw new Error(explainAdminError(error.message));
}

export async function saveDefaults(defaults: AppDefaults): Promise<void> {
  const { error } = await need().from('app_config').update({ default_settings: defaults }).eq('id', 1);
  if (error) throw new Error(explainAdminError(error.message));
}

export async function saveAnnouncement(text: string): Promise<void> {
  const { error } = await need()
    .from('app_config')
    .update({ announcement: text, announcement_updated_at: new Date().toISOString() })
    .eq('id', 1);
  if (error) throw new Error(explainAdminError(error.message));
}

/** Overview numbers from the players list. */
export function overview(users: AdminUser[], now = Date.now()) {
  const within = (iso: string | null, days: number) => !!iso && now - new Date(iso).getTime() <= days * 86_400_000;
  const lastActive = (u: AdminUser) => [u.last_saved_at, u.last_sign_in_at].filter(Boolean).sort().pop() ?? null;
  return {
    players: users.length,
    new7: users.filter((u) => within(u.created_at, 7)).length,
    new30: users.filter((u) => within(u.created_at, 30)).length,
    active7: users.filter((u) => within(lastActive(u), 7)).length,
    active30: users.filter((u) => within(lastActive(u), 30)).length,
    sessions: users.reduce((s, u) => s + u.sessions, 0),
    tournaments: users.reduce((s, u) => s + u.tournaments, 0),
    buyIns: users.reduce((s, u) => s + u.buy_ins, 0),
    blocked: users.filter((u) => u.blocked).length,
  };
}

export const lastActiveOf = (u: AdminUser) => [u.last_saved_at, u.last_sign_in_at].filter(Boolean).sort().pop() ?? null;
