import type { ReactNode } from 'react';
import { useStore } from '../lib/store';

/** Whether a first-time tip should still show, plus a way to close it (or all tips). */
export function useTips() {
  const { data, saveSettings } = useStore();
  const seen = data.settings.seenTips ?? [];
  const allOff = seen.includes('all');
  return {
    isOpen: (id: string) => !allOff && !seen.includes(id),
    close: (id: string) => saveSettings({ ...data.settings, seenTips: [...new Set([...seen, id])] }),
    hideAll: () => saveSettings({ ...data.settings, seenTips: [...new Set([...seen, 'all'])] }),
    reset: () => saveSettings({ ...data.settings, seenTips: [] }),
    anyClosed: seen.length > 0,
  };
}

/** A small first-time hint that shows once, until the player clicks "Got it". */
export function Tip({ id, children }: { id: string; children: ReactNode }) {
  const tips = useTips();
  if (!tips.isOpen(id)) return null;
  return (
    <div className="tip" role="note">
      <span className="tip-icon" aria-hidden="true">i</span>
      <div className="tip-body">{children}</div>
      <div className="tip-actions">
        <button type="button" className="small-btn" onClick={() => tips.close(id)}>
          Got it
        </button>
        <button type="button" className="link small" onClick={tips.hideAll}>
          Hide all tips
        </button>
      </div>
    </div>
  );
}
