import type { PlanStatistics, PlanStatRow } from '../../../api/statistics';

const TOTAL_ROW_ID = 'total';

export type PlanTableRow = PlanStatRow & {
  id: string;
  isTotal: boolean;
};

export function toPlanTableRows({
  rows,
  total,
}: Pick<PlanStatistics, 'rows' | 'total'>): Array<PlanTableRow> {
  const workers = rows.map((row, index) => ({
    ...row,
    id: String(index),
    isTotal: false,
  }));
  return total && rows.length > 1
    ? [...workers, { ...total, id: TOTAL_ROW_ID, isTotal: true }]
    : workers;
}
