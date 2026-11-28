import { describe, expect, it } from 'vitest';
import { localizeUzivatelWithRole } from './localizeUzivatel';

describe('localizeUzivatelWithRole', () => {
  it.each([
    ['Fyzik', 'Novák Jan (fyzik)'],
    ['Lekar', 'Novák Jan (lékař)'],
  ])('should add the localized %s role to the name', (role, expected) => {
    expect(localizeUzivatelWithRole({ fullName: 'Novák Jan', role })).toBe(
      expected
    );
  });

  it('should return only the name for an unknown role', () => {
    expect(
      localizeUzivatelWithRole({ fullName: 'Novák Jan', role: 'Sestra' })
    ).toBe('Novák Jan');
  });
});
