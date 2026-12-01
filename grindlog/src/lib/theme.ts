import { useEffect, useState } from 'react';

export type ThemeChoice = 'auto' | 'light' | 'dark';
const KEY = 'grindlog:theme';
const root = document.documentElement;
// Whatever the host page set before we touched it (claude.ai sets the viewer's theme here).
const hostTheme = root.getAttribute('data-theme');

function read(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

function apply(choice: ThemeChoice) {
  if (choice === 'auto') {
    if (hostTheme) root.setAttribute('data-theme', hostTheme);
    else root.removeAttribute('data-theme');
  } else root.setAttribute('data-theme', choice);
}

// Apply before the first paint.
apply(read());

export function useTheme(): [ThemeChoice, (c: ThemeChoice) => void] {
  const [choice, setChoice] = useState<ThemeChoice>(read);
  useEffect(() => {
    apply(choice);
    try {
      localStorage.setItem(KEY, choice);
    } catch {
      // per-browser preference only; fine if storage is blocked
    }
  }, [choice]);
  return [choice, setChoice];
}
