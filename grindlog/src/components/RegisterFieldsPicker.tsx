import { useStore } from '../lib/store';
import { ChipToggle } from './ChipToggle';

/** Optional fields of the "Register a tournament" form, in display order. */
export const REGISTER_FIELDS = [
  { key: 'format', label: 'Format' },
  { key: 'speed', label: 'Speed' },
  { key: 'bounty', label: 'Bounty' },
  { key: 'buyInRake', label: 'Rake' },
  { key: 'fieldSize', label: 'Field size' },
];
export const DEFAULT_REGISTER_FIELDS = ['format'];

export function useRegisterFields(): [string[], (keys: string[]) => void] {
  const { data, saveSettings } = useStore();
  const keys = data.settings.registerFields ?? DEFAULT_REGISTER_FIELDS;
  return [keys, (next) => saveSettings({ ...data.settings, registerFields: next })];
}

/** Buttons to choose the register form's fields (on the form itself and in Settings). */
export function RegisterFieldsPicker() {
  const [keys, setKeys] = useRegisterFields();
  const { data, saveSettings } = useStore();
  return (
    <div className="live-picker">
      <ChipToggle label="Register form fields" items={REGISTER_FIELDS} value={keys} onChange={setKeys} />
      <button
        type="button"
        className="link small"
        disabled={!data.settings.registerFields}
        onClick={() => saveSettings({ ...data.settings, registerFields: undefined })}
      >
        Reset to default
      </button>
    </div>
  );
}
