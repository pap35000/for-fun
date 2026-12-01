import { describe, expect, it } from 'vitest';
import { bountyFromName, buyInFromName, parseAmount, parseBuyIn, resolveBuyIn, speedFromName } from './parse';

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

describe('buyInFromName', () => {
  it.each([
    ['Bounty Hunters $54', '54'],
    ['Sunday Special $50+$4', '50+4'],
    ['Daily $10 + $1 Turbo', '10+1'],
    ['€10 Turbo', '10'],
    ['$5.50 Hyper', '5.50'],
    ['$1M GTD Sunday Million $109', '109'],
    ['$100,000 GTD Main $215', '215'],
    ['USDT 22 Daily', '22'],
    ['Sunday Million', null],
    ['$50K GTD', null],
    ['Bounty Hunters 54', '54'],
    ['Event #12 6-Max', null],
    ['Daily Freeroll', '0'],
    ['10,000 GTD', null],
  ])('%s -> %s', (name, expected) => {
    expect(buyInFromName(name)).toBe(expected);
  });
});

describe('speed and bounty from name', () => {
  it('detects speed', () => {
    expect(speedFromName('Daily Hyper $11')).toBe('Hyper');
    expect(speedFromName('Turbo $22')).toBe('Turbo');
    expect(speedFromName('Main Event $215')).toBeNull();
  });
  it('detects bounty type', () => {
    expect(bountyFromName('Mystery Bounty $54')).toBe('Mystery');
    expect(bountyFromName('Bounty Hunters $54')).toBe('PKO');
    expect(bountyFromName('Daily PKO $22')).toBe('PKO');
    expect(bountyFromName('Sunday Million')).toBeNull();
  });
});

describe('resolveBuyIn', () => {
  it('uses prize+rake from the name', () => {
    expect(resolveBuyIn('Bounty Hunters $50+$4', '')).toEqual({ prize: 50, rake: 4 });
  });
  it('treats a single amount as the total and takes the optional rake out of it', () => {
    expect(resolveBuyIn('Bounty Hunters $54', '')).toEqual({ prize: 54, rake: 0 });
    expect(resolveBuyIn('Bounty Hunters $54', '4')).toEqual({ prize: 50, rake: 4 });
  });
  it('explains what is missing', () => {
    expect(resolveBuyIn('Sunday Million', '')).toHaveProperty('error');
    expect(resolveBuyIn('Daily $10', '20')).toHaveProperty('error');
    expect(resolveBuyIn('Daily $10', 'abc')).toHaveProperty('error');
  });
});
