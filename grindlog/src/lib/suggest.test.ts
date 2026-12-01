import { describe, expect, it } from 'vitest';
import type { Entry } from '../types';
import { tournamentSuggestions } from './suggest';

let n = 0;
const e = (site: string, name: string, extra: Partial<Entry> = {}): Entry => ({
  id: `e${n}`,
  sessionId: 's',
  site,
  name,
  format: 'MTT',
  speed: 'Regular',
  bounty: 'None',
  buyInPrize: 50,
  buyInRake: 0,
  reEntries: 0,
  addOnCost: 0,
  fieldSize: null,
  finish: null,
  cashWon: 0,
  bountiesWon: 0,
  ticketValue: 0,
  notes: '',
  createdAt: `2026-11-${String(++n).padStart(2, '0')}T20:00:00.000Z`,
  ...extra,
});

const history = [
  e('GGPoker', 'Bounty Hunters $54', { bounty: 'PKO' }),
  e('GGPoker', 'Bounty Hunters $54', { bounty: 'PKO', speed: 'Turbo', buyInRake: 4 }),
  e('GGPoker', 'Bounty Hunters $54', { bounty: 'PKO', speed: 'Turbo', buyInRake: 4 }),
  e('WPT Global', 'Daily Bounty $22', { bounty: 'PKO' }),
  e('CoinPoker', 'Hyper $11', { speed: 'Hyper' }),
  e('GGPoker', 'Sunday Bounty $108'),
];

describe('tournamentSuggestions', () => {
  it('is empty without a query', () => {
    expect(tournamentSuggestions(history, '  ')).toEqual([]);
  });

  it('matches anywhere in the name, ignoring case, one row per site + name', () => {
    const r = tournamentSuggestions(history, 'bounty');
    // Bounty Hunters starts with the query; the other two are tied, so the most recent comes first.
    expect(r.map((s) => s.name)).toEqual(['Bounty Hunters $54', 'Sunday Bounty $108', 'Daily Bounty $22']);
    expect(r[0].timesPlayed).toBe(3);
  });

  it('uses the details from the most recent time', () => {
    const [bh] = tournamentSuggestions(history, 'hunters');
    expect(bh).toMatchObject({ speed: 'Turbo', buyInRake: 4, bounty: 'PKO' });
  });

  it('prefers names that start with the query, then the current site', () => {
    expect(tournamentSuggestions(history, 'b')[0].name).toBe('Bounty Hunters $54');
    // "ounty" starts none of the names; on WPT Global its tournament comes before the more-played GGPoker ones.
    const r = tournamentSuggestions(history, 'ounty', 'WPT Global');
    expect(r[0].site).toBe('WPT Global');
  });

  it('limits the number of suggestions', () => {
    expect(tournamentSuggestions(history, '$', '', 2)).toHaveLength(2);
  });
});
