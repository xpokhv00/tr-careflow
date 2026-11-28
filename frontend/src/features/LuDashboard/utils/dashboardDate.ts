import {
  addDaysToIsoDate,
  toIsoDateInTimeZone,
} from '../../../shared/utils/date';

const DASHBOARD_TIME_ZONE = 'Europe/Prague';
// The API answers 400 for a day outside this range.
const FIRST_DASHBOARD_DATE = '0001-01-04';
const LAST_DASHBOARD_DATE = '9999-12-28';

export function getDashboardToday(now: Date): string {
  return toIsoDateInTimeZone(now, DASHBOARD_TIME_ZONE);
}

export function isDashboardDate(isoDate: string): boolean {
  return isoDate >= FIRST_DASHBOARD_DATE && isoDate <= LAST_DASHBOARD_DATE;
}

export function getPreviousDashboardDate(isoDate: string): string | undefined {
  return isoDate > FIRST_DASHBOARD_DATE
    ? addDaysToIsoDate(isoDate, -1)
    : undefined;
}

export function getNextDashboardDate(isoDate: string): string | undefined {
  return isoDate < LAST_DASHBOARD_DATE
    ? addDaysToIsoDate(isoDate, 1)
    : undefined;
}
