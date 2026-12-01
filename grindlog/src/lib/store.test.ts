import { describe, expect, it } from 'vitest';
import { explainDbError } from './store';

describe('explainDbError', () => {
  it('spots a missing table', () => {
    expect(explainDbError({ code: 'PGRST205', message: "Could not find the table 'public.user_data' in the schema cache" })).toMatch(/schema\.sql/);
  });
  it('spots a permission problem', () => {
    expect(explainDbError({ code: '42501', message: 'permission denied for table user_data' })).toMatch(/refused/);
  });
  it('falls back to the server message', () => {
    expect(explainDbError({ message: 'Something odd' })).toBe('Something odd');
  });
});
