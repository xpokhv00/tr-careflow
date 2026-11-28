import { describe, expect, it } from 'vitest';
import { compareValues } from './compareValues';

describe('compareValues', () => {
  it.each([
    [2, 10, -1],
    [10, 2, 1],
    [5, 5, 0],
  ])('should order the numbers %i and %i by size', (first, second, sign) => {
    expect(Math.sign(compareValues(first, second))).toBe(sign);
  });

  it('should order texts by the Czech alphabet', () => {
    expect(
      ['Svoboda', 'Černá', 'Novotný', 'Chalupa', 'Cibulka'].sort(compareValues)
    ).toEqual(['Cibulka', 'Černá', 'Chalupa', 'Novotný', 'Svoboda']);
  });

  it('should order numbers inside texts by their value', () => {
    expect(['C10.1', 'C2.1', 'C1.1'].sort(compareValues)).toEqual([
      'C1.1',
      'C2.1',
      'C10.1',
    ]);
  });

  it('should put a missing value before every other value', () => {
    expect(['B', undefined, 'A'].sort(compareValues)).toEqual([
      'A',
      'B',
      undefined,
    ]);
    expect(Math.sign(compareValues(undefined, 'A'))).toBe(-1);
    expect(Math.sign(compareValues('A', undefined))).toBe(1);
    expect(compareValues(undefined, undefined)).toBe(0);
  });
});
