import { describe, expect, it } from 'vitest';
import { explainAdminError, overview, type AdminUser } from './admin';

const now = new Date('2026-12-02T12:00:00Z').getTime();
const u = (extra: Partial<AdminUser>): AdminUser => ({
  id: 'x',
  username: 'a',
  email: 'a@x.com',
  date_of_birth: '1990-01-01',
  created_at: '2026-01-01T00:00:00Z',
  last_sign_in_at: null,
  last_saved_at: null,
  sessions: 0,
  tournaments: 0,
  buy_ins: 0,
  blocked: false,
  is_admin: false,
  ...extra,
});

describe('admin overview', () => {
  it('counts new and active players and totals', () => {
    const o = overview(
      [
        u({ created_at: '2026-11-30T00:00:00Z', last_saved_at: '2026-12-01T00:00:00Z', sessions: 3, tournaments: 20, buy_ins: 400 }),
        u({ created_at: '2026-11-10T00:00:00Z', last_sign_in_at: '2026-11-20T00:00:00Z', sessions: 1, tournaments: 5, buy_ins: 55, blocked: true }),
        u({ created_at: '2026-01-01T00:00:00Z' }),
      ],
      now,
    );
    expect(o).toMatchObject({ players: 3, new7: 1, new30: 2, active7: 1, active30: 2, sessions: 4, tournaments: 25, buyIns: 455, blocked: 1 });
  });
  it('explains a missing setup', () => {
    expect(explainAdminError('Could not find the function public.admin_users')).toMatch(/admin\.sql/);
  });
});
