import type { BountyType, Entry, Format, Speed } from '../types';

/** A tournament the player has registered before, as a template for the next time. */
export interface Suggestion {
  site: string;
  name: string;
  format: Format;
  speed: Speed;
  bounty: BountyType;
  buyInRake: number;
  timesPlayed: number;
  /** createdAt of the most recent entry */
  lastPlayed: string;
}

/**
 * Suggest tournaments from the player's own history whose name contains `query`.
 * Only ever looks at the entries passed in (the player's own data).
 * Order: name starts with the query, then same site as `site`, then most played, then most recent.
 */
export function tournamentSuggestions(entries: Entry[], query: string, site = '', limit = 6): Suggestion[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const byKey = new Map<string, Suggestion>();
  for (const e of entries) {
    if (!e.name.toLowerCase().includes(q)) continue;
    const key = `${e.site.toLowerCase()}|${e.name.toLowerCase()}`;
    const prev = byKey.get(key);
    if (!prev) {
      byKey.set(key, {
        site: e.site,
        name: e.name,
        format: e.format,
        speed: e.speed,
        bounty: e.bounty,
        buyInRake: e.buyInRake,
        timesPlayed: 1,
        lastPlayed: e.createdAt,
      });
    } else {
      prev.timesPlayed++;
      // Keep the details from the most recent time it was played.
      if (e.createdAt > prev.lastPlayed) {
        Object.assign(prev, { name: e.name, format: e.format, speed: e.speed, bounty: e.bounty, buyInRake: e.buyInRake, lastPlayed: e.createdAt });
      }
    }
  }

  const s = site.trim().toLowerCase();
  const score = (x: Suggestion) => [
    x.name.toLowerCase().startsWith(q) ? 0 : 1,
    s && x.site.toLowerCase() === s ? 0 : 1,
  ];
  return [...byKey.values()]
    .sort((a, b) => {
      const [a1, a2] = score(a);
      const [b1, b2] = score(b);
      return a1 - b1 || a2 - b2 || b.timesPlayed - a.timesPlayed || b.lastPlayed.localeCompare(a.lastPlayed);
    })
    .slice(0, limit);
}
