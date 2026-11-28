import { describe, expect, it } from 'vitest';
import { mockStatItems } from '../test/mocks/statItems';
import {
  getStatTotal,
  getVisibleStatItems,
  hasMoreStatItems,
  toStatRows,
} from './statItems';

describe('statItems', () => {
  describe('getStatTotal', () => {
    it('should add up the counts of every item', () => {
      expect(
        getStatTotal([
          { label: 'LU1', count: 26 },
          { label: 'LU3', count: 21 },
        ])
      ).toBe(47);
    });

    it('should be zero for no items', () => {
      expect(getStatTotal([])).toBe(0);
    });
  });

  describe('hasMoreStatItems', () => {
    it.each([
      [10, false],
      [11, true],
    ])('should say that %i items hide something: %s', (count, expected) => {
      expect(hasMoreStatItems(mockStatItems(count))).toBe(expected);
    });
  });

  describe('getVisibleStatItems', () => {
    it('should keep the ten highest items while collapsed', () => {
      const items = mockStatItems(12);

      expect(getVisibleStatItems(items, false)).toEqual(items.slice(0, 10));
    });

    it('should keep every item while expanded', () => {
      const items = mockStatItems(12);

      expect(getVisibleStatItems(items, true)).toEqual(items);
    });
  });

  describe('toStatRows', () => {
    it('should keep the items in their order, each with its label as the key', () => {
      expect(
        toStatRows([
          { label: 'LU1', count: 26 },
          { label: 'LU3', count: 21 },
        ])
      ).toEqual([
        { key: 'LU1', label: 'LU1', count: 26 },
        { key: 'LU3', label: 'LU3', count: 21 },
      ]);
    });

    it('should tell items with the same label apart', () => {
      expect(
        toStatRows([
          { label: 'Novák Jan', count: 5 },
          { label: 'Novák Jan', count: 2 },
        ])
      ).toEqual([
        { key: 'Novák Jan', label: 'Novák Jan', count: 5 },
        { key: 'Novák Jan (2)', label: 'Novák Jan', count: 2 },
      ]);
    });
  });
});
