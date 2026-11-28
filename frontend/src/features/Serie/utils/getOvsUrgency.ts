import type { SerieListItem } from '../../../api/serie';
import { getDaysUntil } from '../../../shared/utils/date';

const URGENT_DAYS_LIMIT = 2;

export type OvsUrgency = 'overdue' | 'urgent' | 'none';

export function getOvsUrgency(
  { ovs, workflow }: Pick<SerieListItem, 'ovs' | 'workflow'>,
  today: Date
): OvsUrgency {
  if (!ovs || workflow.completedSteps === workflow.totalSteps) {
    return 'none';
  }
  const daysLeft = getDaysUntil(ovs, today);
  if (daysLeft < 0) {
    return 'overdue';
  }
  return daysLeft <= URGENT_DAYS_LIMIT ? 'urgent' : 'none';
}
