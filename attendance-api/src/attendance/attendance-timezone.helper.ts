import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

export const DEFAULT_ATTENDANCE_TIMEZONE = 'Europe/Warsaw';

/**
 * Normalizes any Date or string to a calendar date string (YYYY-MM-DD) in the specified time zone.
 */
export function getCalendarDateString(
  targetDate: Date | string,
  timeZone: string = DEFAULT_ATTENDANCE_TIMEZONE,
): string {
  if (typeof targetDate === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      return targetDate;
    }
    return formatInTimeZone(new Date(targetDate), timeZone, 'yyyy-MM-dd');
  }
  return formatInTimeZone(targetDate, timeZone, 'yyyy-MM-dd');
}

/**
 * Constructs an absolute instant (Date) for a shift threshold in Europe/Warsaw (or specified timezone),
 * given a target calendar date, shift time ('HH:mm' or 'HH:mm:ss'), and an optional minute adjustment.
 *
 * This conversion is completely independent of the server/machine local timezone.
 *
 * @param targetDate Target calendar date as Date, ISO string, or YYYY-MM-DD
 * @param timeString Shift time in HH:mm or HH:mm:ss format
 * @param minuteAdjustment Minutes to adjust (e.g. +grace, +maxLate, -earlyLeaveGrace)
 * @param timeZone Target timezone (defaults to Europe/Warsaw)
 * @returns Date representing the exact absolute instant (UTC) of the threshold
 */
export function calculateShiftThreshold(
  targetDate: Date | string,
  timeString: string,
  minuteAdjustment: number = 0,
  timeZone: string = DEFAULT_ATTENDANCE_TIMEZONE,
): Date {
  const dateStr = getCalendarDateString(targetDate, timeZone);

  const [hourStr, minStr, secStr = '00'] = timeString.split(':');
  const h = parseInt(hourStr, 10);
  const m = parseInt(minStr, 10);
  const s = parseInt(secStr, 10);

  const isoZoned = `${dateStr}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  const baseInstant = fromZonedTime(isoZoned, timeZone);

  return new Date(baseInstant.getTime() + minuteAdjustment * 60000);
}
