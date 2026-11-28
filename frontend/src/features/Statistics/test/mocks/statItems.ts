import type { StatItem } from '../../../../api/statistics';

export function mockStatItems(count: number): Array<StatItem> {
  return Array.from({ length: count }, (_item, index) => ({
    label: `Lokalita ${index + 1}`,
    count: count - index,
  }));
}
