import { useStore } from '../lib/store';
import { useDefaults } from '../lib/defaults';
import { EDIT_FIELD_KEYS } from '../types';

export const EDIT_FIELD_LABELS: Record<string, string> = {
  speed: 'Speed',
  bounty: 'Bounty',
  buyInRake: 'Rake',
  fieldSize: 'Field size',
  reEntries: 'Re-entries',
  addOnCost: 'Add-ons / rebuys',
  finish: 'Finish position',
  cashWon: 'Cash won',
  bountiesWon: 'Bounties won',
  ticketValue: 'Ticket value won',
  notes: 'Notes',
};

export function useEditFields(): [string[], (keys: string[]) => void] {
  const { data, saveSettings } = useStore();
  const defaults = useDefaults();
  const keys = data.settings.editFields ?? defaults.editFields;
  return [keys, (next) => saveSettings({ ...data.settings, editFields: next })];
}

/** Buttons to choose which fields the Edit / result form shows (in the form itself and on the Settings page). */
export function EditFieldsPicker() {
  const [keys, setKeys] = useEditFields();
  const { data, saveSettings } = useStore();
  const toggle = (key: string, on: boolean) => setKeys(EDIT_FIELD_KEYS.filter((k) => (k === key ? on : keys.includes(k))));
  return (
    <div className="live-picker">
      <div className="chips">
        {EDIT_FIELD_KEYS.map((k) => {
          const on = keys.includes(k);
          return (
            <button key={k} type="button" className={on ? 'chip on' : 'chip'} aria-pressed={on} onClick={() => toggle(k, !on)}>
              {EDIT_FIELD_LABELS[k]}
            </button>
          );
        })}
      </div>
      <button type="button" className="link small" disabled={!data.settings.editFields} onClick={() => saveSettings({ ...data.settings, editFields: undefined })}>
        Reset to default
      </button>
    </div>
  );
}
