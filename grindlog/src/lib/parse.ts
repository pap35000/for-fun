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

const AMOUNT = String.raw`\d[\d,]*(?:\.\d+)?`;
const CUR = String.raw`(?:[$€£]|USDT?\s?)`;

/**
 * Find the buy-in inside a tournament name, e.g.
 * "Bounty Hunters $54" -> "54", "Sunday Special $50+$4" -> "50+4", "€10 Turbo" -> "10".
 * Guarantees such as "$1M GTD" or "$100,000 Guaranteed" are skipped. Returns null if nothing found.
 */
export function buyInFromName(name: string): string | null {
  const plus = name.match(new RegExp(String.raw`${CUR}?\s*(${AMOUNT})\s*\+\s*${CUR}?\s*(${AMOUNT})`, 'i'));
  if (plus && /[$€£]|usd/i.test(plus[0])) return `${plus[1]}+${plus[2]}`;

  const re = new RegExp(String.raw`${CUR}\s*(${AMOUNT})(\s*[kKmM]\b)?(\s*(?:gtd|guaranteed|guarantee))?`, 'gi');
  for (const m of name.matchAll(re)) {
    if (m[2] || m[3]) continue; // "$1M", "$50K", "$10,000 GTD"
    return m[1];
  }

  if (/freeroll/i.test(name)) return '0';

  // Last resort: a plain number, e.g. "Bounty Hunters 54". Skip "#12", "$50K", "10,000 GTD", "6-max".
  const bare = [...name.matchAll(new RegExp(String.raw`(?<![#\d.,-])(${AMOUNT})(?![\d.,]*\s*(?:[kKmM]\b|gtd|guarantee|-?max|x\b))`, 'gi'))];
  return bare.length ? bare[bare.length - 1][1] : null;
}

export type BuyInResult = { prize: number; rake: number } | { error: string };

/**
 * Work out the buy-in from the tournament name plus an optional rake.
 * "$50+$4" gives prize 50 and rake 4. "$54" with rake 4 gives prize 50 and rake 4 (54 is the total).
 */
export function resolveBuyIn(name: string, rakeText: string): BuyInResult {
  const fromName = buyInFromName(name);
  const parsed = fromName == null ? null : parseBuyIn(fromName);
  if (!parsed) return { error: 'Add the buy-in to the tournament name, e.g. "Daily Turbo $22" or "Bounty Hunters $50+$4".' };
  if (parsed.rake != null) return { prize: parsed.prize, rake: parsed.rake };
  const rake = rakeText.trim() === '' ? 0 : parseAmount(rakeText);
  if (rake == null || rake < 0) return { error: 'Rake must be a number, e.g. 4.' };
  if (rake > parsed.prize) return { error: `Rake (${rake}) can't be more than the buy-in (${parsed.prize}).` };
  return { prize: parsed.prize - rake, rake };
}

/** "Turbo", "Hyper" in a tournament name. */
export function speedFromName(name: string): 'Turbo' | 'Hyper' | null {
  if (/hyper/i.test(name)) return 'Hyper';
  if (/turbo/i.test(name)) return 'Turbo';
  return null;
}

/** "Mystery Bounty" -> Mystery; "PKO", "Bounty", "Knockout" -> PKO. */
export function bountyFromName(name: string): 'PKO' | 'Mystery' | null {
  if (/mystery/i.test(name)) return 'Mystery';
  if (/\bpko\b|bounty|knock-?out|\bko\b/i.test(name)) return 'PKO';
  return null;
}
