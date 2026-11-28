import type { components, operations } from './schema';

export type Schemas = components['schemas'];

export type QueryOf<Operation extends keyof operations> = NonNullable<
  operations[Operation]['parameters']['query']
>;

export type PathOf<Operation extends keyof operations> = NonNullable<
  operations[Operation]['parameters']['path']
>;

export type PagedResult<Item> = {
  items: Array<Item>;
  totalCount: number;
  page: number;
  pageSize: number;
};
