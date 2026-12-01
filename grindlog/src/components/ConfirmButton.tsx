import { useEffect, useState, type ReactNode } from 'react';

/**
 * A button that asks for a second click instead of a browser pop-up
 * (pop-ups are blocked when the app runs inside a sandboxed page).
 */
export function ConfirmButton({
  onConfirm,
  children,
  confirmText = 'Click again to confirm',
  className = '',
  ariaLabel,
}: {
  onConfirm: () => void;
  children: ReactNode;
  confirmText?: string;
  className?: string;
  ariaLabel?: string;
}) {
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <button
      type="button"
      className={`${className} ${armed ? 'armed' : ''}`}
      aria-label={armed ? confirmText : ariaLabel}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? confirmText : children}
    </button>
  );
}
