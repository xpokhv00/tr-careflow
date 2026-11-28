import {
  differenceInCalendarDays,
  format,
  isValid,
  parse,
  parseISO,
} from 'date-fns';

const ISO_DATE_FORMAT = 'yyyy-MM-dd';
const ISO_LOCAL_DATE_TIME_FORMAT = "yyyy-MM-dd'T'HH:mm:ss";
const DISPLAY_DATE_FORMAT = 'dd.MM.yyyy';
const DISPLAY_DATE_TIME_FORMAT = 'dd.MM.yyyy HH:mm';
const TIME_FORMAT = 'HH:mm';
const START_OF_DAY_TIME = '00:00';
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const TIME_ZONE_SUFFIX_PATTERN = /([zZ]|[+-]\d{2}:\d{2})$/;

export const DATE_PICKER_FORMAT = 'd.m.Y';

export type LocalDateTimeParts = {
  date: string | undefined;
  time: string;
};

export function formatDate(isoDate: string | undefined): string | undefined {
  return formatIso(isoDate, DISPLAY_DATE_FORMAT);
}

export function formatLocalDateTime(
  isoDateTime: string | undefined
): string | undefined {
  return formatIso(isoDateTime, DISPLAY_DATE_TIME_FORMAT);
}

export function formatServerDateTime(
  utcDateTime: string | undefined
): string | undefined {
  if (!utcDateTime) {
    return undefined;
  }
  const hasTimeZone = TIME_ZONE_SUFFIX_PATTERN.test(utcDateTime);
  return formatIso(
    hasTimeZone ? utcDateTime : `${utcDateTime}Z`,
    DISPLAY_DATE_TIME_FORMAT
  );
}

export function toIsoDate(date: Date): string {
  return format(date, ISO_DATE_FORMAT);
}

export function parseIsoDate(isoDate: string | undefined): Date | undefined {
  const date = isoDate ? parseISO(isoDate) : undefined;
  return date && isValid(date) ? date : undefined;
}

export function getDaysUntil(isoDate: string, today: Date): number {
  return differenceInCalendarDays(parseISO(isoDate), today);
}

export function isValidTime(time: string): boolean {
  return TIME_PATTERN.test(time);
}

export function splitLocalDateTime(
  isoDateTime: string | undefined
): LocalDateTimeParts {
  const dateTime = isoDateTime ? parseISO(isoDateTime) : undefined;
  if (!dateTime || !isValid(dateTime)) {
    return { date: undefined, time: '' };
  }
  return {
    date: format(dateTime, ISO_DATE_FORMAT),
    time: format(dateTime, TIME_FORMAT),
  };
}

export function joinLocalDateTime({
  date,
  time,
}: LocalDateTimeParts): string | undefined {
  if (!date) {
    return undefined;
  }
  const dateTime = parse(
    `${date} ${time || START_OF_DAY_TIME}`,
    `${ISO_DATE_FORMAT} ${TIME_FORMAT}`,
    new Date(0)
  );
  return isValid(dateTime)
    ? format(dateTime, ISO_LOCAL_DATE_TIME_FORMAT)
    : undefined;
}

function formatIso(
  isoValue: string | undefined,
  displayFormat: string
): string | undefined {
  if (!isoValue) {
    return undefined;
  }
  const date = parseISO(isoValue);
  return isValid(date) ? format(date, displayFormat) : undefined;
}
