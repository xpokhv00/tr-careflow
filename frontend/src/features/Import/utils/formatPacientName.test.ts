import { describe, expect, it } from 'vitest';
import { formatPacientName } from './formatPacientName';

describe('formatPacientName', () => {
  it.each([
    ['Svoboda', 'Petr', 'Svoboda Petr'],
    ['Svoboda', '', 'Svoboda'],
  ])(
    'should write the surname "%s" before the first name "%s"',
    (lastName, firstName, name) => {
      expect(formatPacientName({ lastName, firstName })).toBe(name);
    }
  );
});
