import type { StatItem } from '../../../api/statistics';

const TOP_LIMIT = 10;

export type StatRow = StatItem & {
  key: string;
};

export function getStatTotal(items: Array<StatItem>): number {
  return items.reduce((total, { count }) => total + count, 0);
}

export function hasMoreStatItems(items: Array<StatItem>): boolean {
  return items.length > TOP_LIMIT;
}

export function getVisibleStatItems(
  items: Array<StatItem>,
  isExpanded: boolean
): Array<StatItem> {
  return isExpanded ? items : items.slice(0, TOP_LIMIT);
}

export function toStatRows(items: Array<StatItem>): Array<StatRow> {
  const occurrences = new Map<string, number>();
  return items.map((item) => {
    const occurrence = (occurrences.get(item.label) ?? 0) + 1;
    occurrences.set(item.label, occurrence);
    return {
      ...item,
      key: occurrence === 1 ? item.label : `${item.label} (${occurrence})`,
    };
  });
}
