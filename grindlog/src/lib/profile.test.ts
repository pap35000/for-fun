import { describe, expect, it } from 'vitest';
import { ageOn, dobProblem, maxDob, usernameProblem } from './profile';

const today = new Date(2026, 11, 1); // 1 Dec 2026

describe('usernameProblem', () => {
  it('accepts valid names', () => {
    expect(usernameProblem('ace_high99')).toBe('');
    expect(usernameProblem('abc')).toBe('');
  });
  it('rejects bad names', () => {
    expect(usernameProblem('')).toMatch(/Choose/);
    expect(usernameProblem('ab')).toMatch(/short/);
    expect(usernameProblem('a'.repeat(21))).toMatch(/long/);
    expect(usernameProblem('ace high')).toMatch(/only letters/);
    expect(usernameProblem('ace-high')).toMatch(/only letters/);
  });
});

describe('date of birth', () => {
  it('counts age by birthday', () => {
    expect(ageOn('2008-12-01', today)).toBe(18);
    expect(ageOn('2008-12-02', today)).toBe(17);
    expect(ageOn('1990-06-15', today)).toBe(36);
  });
  it('requires 18+', () => {
    expect(dobProblem('2008-12-01', today)).toBe('');
    expect(dobProblem('2008-12-02', today)).toMatch(/18/);
  });
  it('rejects impossible dates', () => {
    expect(dobProblem('', today)).toMatch(/Enter/);
    expect(dobProblem('2001-02-30', today)).toMatch(/does not exist/);
    expect(dobProblem('2030-01-01', today)).toMatch(/future/);
    expect(dobProblem('1850-01-01', today)).toMatch(/year/);
  });
  it('latest allowed date for the picker', () => {
    expect(maxDob(today)).toBe('2008-12-01');
  });
});
