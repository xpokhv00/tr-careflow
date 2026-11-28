import type { PagedResult } from '../../api/types';

const DEFAULT_PAGE_SIZE = 20;

export function mockPagedResult<Item>(
  items: Array<Item>,
  overrides: Partial<Omit<PagedResult<Item>, 'items'>> = {}
): PagedResult<Item> {
  return {
    items,
    totalCount: items.length,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    ...overrides,
  };
}
