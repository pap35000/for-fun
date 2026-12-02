import { mergeDefaults, type AppDefaults } from './defaults';
import { supabase } from './supabase';

export interface AppConfig {
  defaults: AppDefaults;
  announcement: string;
  announcementUpdatedAt: string;
}

/** App-wide settings set by an admin. Null when accounts are off or the table isn't set up yet. */
export async function fetchAppConfig(): Promise<AppConfig | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('app_config')
    .select('default_settings, announcement, announcement_updated_at')
    .eq('id', 1)
    .maybeSingle();
  if (error || !data) return null;
  return {
    defaults: mergeDefaults(data.default_settings),
    announcement: data.announcement ?? '',
    announcementUpdatedAt: data.announcement_updated_at ?? '',
  };
}
