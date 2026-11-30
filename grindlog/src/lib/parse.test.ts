import { describe, expect, it } from 'vitest';
import { parseAmount, parseBuyIn } from './parse';

describe('parseAmount', () => {
  it.each([
    ['54', 54],
    ['$54', 54],
    ['€ 10,50', 10.5],
    ['10.5', 10.5],
    ['1,234.50', 1234.5],
    ['1.234,50', 1234.5],
    ['1,234', 1234],
    ['USDT 22', 22],
    ['0', 0],
  ])('%s -> %s', (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it('returns null for empty or text', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });
});

describe('parseBuyIn', () => {
  it('splits prize and rake', () => {
    expect(parseBuyIn('$50+$4')).toEqual({ prize: 50, rake: 4 });
    expect(parseBuyIn('50 + 4')).toEqual({ prize: 50, rake: 4 });
    expect(parseBuyIn('54')).toEqual({ prize: 54, rake: null });
    expect(parseBuyIn('abc')).toBeNull();
    expect(parseBuyIn('50+x')).toBeNull();
  });
});
