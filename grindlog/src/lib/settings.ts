import { DEFAULT_HIDDEN_STATS } from '../types';
import { useStore } from './store';

/** The stats this player has chosen to hide (defaults to DEFAULT_HIDDEN_STATS). */
export function useHiddenStats(): Set<string> {
  const { data } = useStore();
  return new Set(data.settings.hiddenStats ?? DEFAULT_HIDDEN_STATS);
}
