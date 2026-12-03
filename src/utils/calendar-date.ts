import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezonePlugin from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezonePlugin);

export function calendarDate(value: string, timezone: string) {
  // A tournament's local calendar date has no UTC offset to convert.
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? dayjs(value)
    : dayjs(value).tz(timezone);
}

export function sessionEnd(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? dayjs(value).add(1, 'day')
    : dayjs(value).add(2, 'hours');
}
