const FIRST_PAGE = 1;

export type Paging = {
  page: number;
  pageSize: number;
};

export function clampPaging(paging: Paging, totalItems: number): Paging {
  const lastPage = Math.max(
    FIRST_PAGE,
    Math.ceil(totalItems / paging.pageSize)
  );
  return {
    ...paging,
    page: Math.min(Math.max(paging.page, FIRST_PAGE), lastPage),
  };
}

export function getPageItems<Item>(
  items: Array<Item>,
  paging: Paging
): Array<Item> {
  const { page, pageSize } = clampPaging(paging, items.length);
  return items.slice((page - 1) * pageSize, page * pageSize);
}
