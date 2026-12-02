import { describe, expect, it } from 'vitest';
import { BUILT_IN_DEFAULTS, mergeDefaults } from './defaults';

describe('mergeDefaults', () => {
  it('uses built-in defaults when nothing is saved', () => {
    expect(mergeDefaults(null)).toEqual(BUILT_IN_DEFAULTS);
    expect(mergeDefaults({})).toEqual(BUILT_IN_DEFAULTS);
  });
  it('takes valid saved values', () => {
    const m = mergeDefaults({ currency: 'EUR', tablePageSize: 20, liveStats: ['profit'] });
    expect(m.currency).toBe('EUR');
    expect(m.tablePageSize).toBe(20);
    expect(m.liveStats).toEqual(['profit']);
    expect(m.hiddenStats).toEqual(BUILT_IN_DEFAULTS.hiddenStats);
  });
  it('ignores malformed values', () => {
    const m = mergeDefaults({ currency: 5, tablePageSize: 7, liveStats: 'profit', editFields: [1, 2] });
    expect(m).toEqual(BUILT_IN_DEFAULTS);
  });
});
