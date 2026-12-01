import { useStore } from './store';

export function makeMoney(currency: string) {
  let fmt: Intl.NumberFormat;
  try {
    fmt = new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 });
  } catch {
    fmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
  }
  return (v: number | null | undefined) => (v == null || !isFinite(v) ? '–' : fmt.format(v));
}

export function useMoney() {
  const { data } = useStore();
  return makeMoney(data.settings.currency);
}

export const pct = (v: number | null | undefined, digits = 1) =>
  v == null || !isFinite(v) ? '–' : `${(v * 100).toFixed(digits)}%`;

export const num = (v: number | null | undefined, digits = 1) =>
  v == null || !isFinite(v) ? '–' : v.toFixed(digits);

/** CSS class for a positive/negative number. */
export const tone = (v: number | null | undefined) => (v == null || v === 0 ? '' : v > 0 ? 'pos' : 'neg');
