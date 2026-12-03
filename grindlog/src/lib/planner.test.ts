import { describe, expect, it } from 'vitest';
import { buyInsCovered, maxAbiFor } from './planner';

describe('buy-in planner', () => {
  it('bankroll 100 at ABI 1 is 100 buy-ins', () => {
    expect(buyInsCovered(100, 1)).toBe(100);
    expect(buyInsCovered(2500, 22)).toBeCloseTo(113.6, 1);
  });
  it('needs a positive ABI, and a negative bankroll counts as 0', () => {
    expect(buyInsCovered(100, 0)).toBeNull();
    expect(buyInsCovered(100, null)).toBeNull();
    expect(buyInsCovered(-50, 5)).toBe(0);
  });
  it('highest ABI for a number of buy-ins', () => {
    expect(maxAbiFor(100, 100)).toBe(1);
    expect(maxAbiFor(2500, 200)).toBe(12.5);
    expect(maxAbiFor(100, 0)).toBeNull();
  });
});
