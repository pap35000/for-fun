/**
 * Parse a money amount typed by a person: "54", "$54", "€ 10,50", "1,234.50", "1.234,50", "USDT 22".
 * Returns null when empty or not a number.
 */
export function parseAmount(input: string): number | null {
  let s = input.trim().replace(/[^\d.,-]/g, '');
  if (!s || !/\d/.test(s)) return null;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot !== -1 && lastComma !== -1) {
    // Both present: the last one is the decimal separator.
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lastComma !== -1) {
    // Only commas: "10,50" is a decimal, "1,234" is thousands.
    const decimals = s.length - lastComma - 1;
    s = (s.match(/,/g)!.length === 1 && decimals !== 3) ? s.replace(',', '.') : s.replace(/,/g, '');
  }
  const v = Number(s);
  return isFinite(v) ? v : null;
}

/**
 * Parse a buy-in such as "54", "$50+$4" or "50 + 4".
 * With a "+", the first part is the prize part and the rest is rake.
 */
export function parseBuyIn(input: string): { prize: number; rake: number | null } | null {
  const parts = input.split('+');
  const prize = parseAmount(parts[0]);
  if (prize == null) return null;
  if (parts.length === 1) return { prize, rake: null };
  let rake = 0;
  for (const p of parts.slice(1)) {
    const v = parseAmount(p);
    if (v == null) return null;
    rake += v;
  }
  return { prize, rake };
}
