import { describe, expect, it } from 'vitest';
import { getNextIdentifier } from './getNextIdentifier';

describe('getNextIdentifier', () => {
  it('should start at one when there are no records', () => {
    expect(getNextIdentifier('C', [])).toBe('C1');
  });

  it.each([
    [['C1'], 'C2'],
    [['C1', 'C2', 'C3'], 'C4'],
    [['C3', 'C1'], 'C4'],
    [['C9', 'C10'], 'C11'],
    [['C007'], 'C8'],
  ])('should follow the highest number of %j with "%s"', (names, expected) => {
    expect(getNextIdentifier('C', toRecords(names))).toBe(expected);
  });

  it.each([
    [['c2'], 'C3'],
    [['  C4  '], 'C5'],
  ])(
    'should ignore the letter case and the surrounding spaces of %j',
    (names, expected) => {
      expect(getNextIdentifier('C', toRecords(names))).toBe(expected);
    }
  );

  it.each([
    [['B7'], 'C1'],
    [['C'], 'C1'],
    [['C2 boost'], 'C1'],
    [['C1.5'], 'C1'],
    [['C-3'], 'C1'],
    [['Nový kurz'], 'C1'],
  ])(
    'should skip %j, which is not the prefix followed by a number',
    (names, expected) => {
      expect(getNextIdentifier('C', toRecords(names))).toBe(expected);
    }
  );

  it('should number the courses of a series after its name', () => {
    expect(
      getNextIdentifier('C2.', toRecords(['C2.1', 'C2.2', 'C1.7', 'C2']))
    ).toBe('C2.3');
  });

  it('should keep the prefix as it was given', () => {
    expect(getNextIdentifier('c1.', toRecords(['C1.1']))).toBe('c1.2');
  });

  it('should count past the largest safe integer without losing precision', () => {
    expect(getNextIdentifier('C', toRecords(['C9007199254740993']))).toBe(
      'C9007199254740994'
    );
  });
});

function toRecords(names: Array<string>): Array<{ name: string }> {
  return names.map((name) => ({ name }));
}
