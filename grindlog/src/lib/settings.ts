import { useDefaults } from './defaults';
import { useStore } from './store';

/** The stats this player has chosen to hide (or the app's default hidden stats). */
export function useHiddenStats(): Set<string> {
  const { data } = useStore();
  const defaults = useDefaults();
  return new Set(data.settings.hiddenStats ?? defaults.hiddenStats);
}
