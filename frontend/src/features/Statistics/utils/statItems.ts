import type { StatItem } from '../../../api/statistics';

const TOP_LIMIT = 10;
const BAR_BLOCK_SIZE = 34;
const AXIS_BLOCK_SIZE = 56;
const MIN_CHART_BLOCK_SIZE = 160;

export type ChartDatum = {
  group: string;
  key: string;
  value: number;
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

export function toChartData(
  items: Array<StatItem>,
  group: string
): Array<ChartDatum> {
  const occurrences = new Map<string, number>();
  const data = items.map(({ label, count }) => {
    const occurrence = (occurrences.get(label) ?? 0) + 1;
    occurrences.set(label, occurrence);
    return {
      group,
      key: occurrence === 1 ? label : `${label} (${occurrence})`,
      value: count,
    };
  });
  // A horizontal bar chart draws its first key at the bottom, so the order
  // is reversed to show the items top-down like the table next to it.
  return data.reverse();
}

export function getChartBlockSize(itemCount: number): number {
  return Math.max(
    MIN_CHART_BLOCK_SIZE,
    itemCount * BAR_BLOCK_SIZE + AXIS_BLOCK_SIZE
  );
}
