import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { fetchAppConfig, type AppConfig } from './appConfig';
import { BUILT_IN_DEFAULTS, DefaultsProvider } from './defaults';

interface ConfigState {
  config: AppConfig | null;
  reload: () => Promise<void>;
}

const ConfigContext = createContext<ConfigState>({ config: null, reload: async () => {} });

/**
 * Loads the admin's app-wide settings (default settings, announcement) once,
 * and passes the defaults to the rest of the app.
 */
export function AppConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    setConfig(await fetchAppConfig());
    setLoaded(true);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  if (!loaded) return <div className="center-msg muted">Loading…</div>;
  return (
    <ConfigContext.Provider value={{ config, reload }}>
      <DefaultsProvider value={config?.defaults ?? BUILT_IN_DEFAULTS}>{children}</DefaultsProvider>
    </ConfigContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAppConfig = () => useContext(ConfigContext);
