/** Date helpers. All "keys" are local yyyy-mm-dd strings, which sort correctly as text. */

const pad = (n: number) => String(n).padStart(2, '0');

export function dateKey(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

/** Monday of the week containing `key`. */
export function startOfWeek(key: string): string {
  const d = fromKey(key);
  const offset = (d.getDay() + 6) % 7;
  return addDays(key, -offset);
}

export function startOfMonth(key: string): string {
  return key.slice(0, 8) + '01';
}

export function endOfMonth(key: string): string {
  const d = fromKey(startOfMonth(key));
  return dateKey(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function addMonths(key: string, months: number): string {
  const d = fromKey(startOfMonth(key));
  return dateKey(new Date(d.getFullYear(), d.getMonth() + months, 1));
}

export interface Range {
  from: string;
  to: string;
}

export function weekRange(key: string): Range {
  const from = startOfWeek(key);
  return { from, to: addDays(from, 6) };
}

export function monthRange(key: string): Range {
  return { from: startOfMonth(key), to: endOfMonth(key) };
}

export function inRange(key: string, range: Range): boolean {
  return key >= range.from && key <= range.to;
}

export function formatRange(range: Range): string {
  const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
  const a = fromKey(range.from).toLocaleDateString(undefined, opts);
  const b = fromKey(range.to).toLocaleDateString(undefined, opts);
  return a === b ? a : `${a} – ${b}`;
}

export function monthLabel(key: string): string {
  return fromKey(key).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

/** "2h 05m" */
export function formatHours(hours: number): string {
  const totalMin = Math.round(hours * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}h ${pad(m)}m`;
}

/** Value for <input type="datetime-local">. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  return `${dateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
