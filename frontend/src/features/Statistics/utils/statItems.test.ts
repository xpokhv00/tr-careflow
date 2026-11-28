import { describe, expect, it } from 'vitest';
import { mockStatItems } from '../test/mocks/statItems';
import {
  getChartBlockSize,
  getStatTotal,
  getVisibleStatItems,
  hasMoreStatItems,
  toChartData,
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

  describe('toChartData', () => {
    it('should list the items bottom-up so the chart shows the first one on top', () => {
      expect(
        toChartData(
          [
            { label: 'LU1', count: 26 },
            { label: 'LU3', count: 21 },
          ],
          'Přístroje'
        )
      ).toEqual([
        { group: 'Přístroje', key: 'LU3', value: 21 },
        { group: 'Přístroje', key: 'LU1', value: 26 },
      ]);
    });

    it('should tell items with the same label apart', () => {
      expect(
        toChartData(
          [
            { label: 'Novák Jan', count: 5 },
            { label: 'Novák Jan', count: 2 },
          ],
          'Fyzici'
        )
      ).toEqual([
        { group: 'Fyzici', key: 'Novák Jan (2)', value: 2 },
        { group: 'Fyzici', key: 'Novák Jan', value: 5 },
      ]);
    });
  });

  describe('getChartBlockSize', () => {
    it.each([
      [1, 160],
      [3, 160],
      [10, 396],
    ])('should size a chart of %i bars to %i pixels', (count, blockSize) => {
      expect(getChartBlockSize(count)).toBe(blockSize);
    });
  });
});
