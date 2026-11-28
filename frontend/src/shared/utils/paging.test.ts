import { describe, expect, it } from 'vitest';
import { clampPaging, getPageItems } from './paging';

describe('paging', () => {
  describe('clampPaging', () => {
    it.each([
      [{ page: 1, pageSize: 20 }, 45, 1],
      [{ page: 3, pageSize: 20 }, 45, 3],
      [{ page: 4, pageSize: 20 }, 45, 3],
      [{ page: 2, pageSize: 20 }, 0, 1],
      [{ page: 0, pageSize: 20 }, 45, 1],
    ])(
      'should keep %o within the pages of %i items as page %i',
      (paging, totalItems, page) => {
        expect(clampPaging(paging, totalItems)).toEqual({ ...paging, page });
      }
    );
  });

  describe('getPageItems', () => {
    it.each([
      [{ page: 1, pageSize: 2 }, ['a', 'b']],
      [{ page: 2, pageSize: 2 }, ['c', 'd']],
      [{ page: 3, pageSize: 2 }, ['e']],
      [{ page: 9, pageSize: 2 }, ['e']],
      [{ page: 1, pageSize: 10 }, ['a', 'b', 'c', 'd', 'e']],
    ])('should return the items of %o', (paging, items) => {
      expect(getPageItems(['a', 'b', 'c', 'd', 'e'], paging)).toEqual(items);
    });

    it('should return nothing for an empty list', () => {
      expect(getPageItems([], { page: 1, pageSize: 20 })).toEqual([]);
    });
  });
});
