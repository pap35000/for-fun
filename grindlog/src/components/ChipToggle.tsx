/** A row of on/off buttons for choosing several items from a fixed list. */
export function ChipToggle({
  items,
  value,
  onChange,
  label,
}: {
  items: { key: string; label: string }[];
  value: string[];
  onChange: (next: string[]) => void;
  label?: string;
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {items.map((i) => {
        const on = value.includes(i.key);
        return (
          <button
            key={i.key}
            type="button"
            className={on ? 'chip on' : 'chip'}
            aria-pressed={on}
            // Keep the list's own order.
            onClick={() => onChange(items.map((x) => x.key).filter((k) => (k === i.key ? !on : value.includes(k))))}
          >
            {i.label}
          </button>
        );
      })}
    </div>
  );
}
