import {
  calculateShiftThreshold,
  getCalendarDateString,
  DEFAULT_ATTENDANCE_TIMEZONE,
} from './attendance-timezone.helper';
import { formatInTimeZone } from 'date-fns-tz';

describe('attendance-timezone.helper - Europe/Warsaw Shift Thresholds', () => {
  const originalTz = process.env.TZ;

  afterEach(() => {
    process.env.TZ = originalTz;
  });

  describe('getCalendarDateString', () => {
    it('returns yyyy-MM-dd directly when given a clean date string', () => {
      expect(getCalendarDateString('2026-07-15')).toBe('2026-07-15');
      expect(getCalendarDateString('2026-01-15')).toBe('2026-01-15');
    });

    it('formats a UTC midnight Date into Warsaw calendar date', () => {
      const summerDate = new Date(Date.UTC(2026, 6, 15)); // 2026-07-15T00:00:00.000Z
      const winterDate = new Date(Date.UTC(2026, 0, 15)); // 2026-01-15T00:00:00.000Z
      expect(getCalendarDateString(summerDate)).toBe('2026-07-15');
      expect(getCalendarDateString(winterDate)).toBe('2026-01-15');
    });

    it('correctly attributes late UTC timestamps to next calendar day in Warsaw if past midnight', () => {
      // 2026-07-14 23:30 UTC is 2026-07-15 01:30 in Warsaw (UTC+2)
      const lateEveningUtc = new Date('2026-07-14T23:30:00.000Z');
      expect(getCalendarDateString(lateEveningUtc)).toBe('2026-07-15');
    });
  });

  describe('Summer (CEST = UTC+2)', () => {
    const summerDate = '2026-07-15';

    it('converts 09:00 Warsaw to 07:00 UTC (exact instant)', () => {
      const threshold = calculateShiftThreshold(summerDate, '09:00', 0);
      expect(threshold.toISOString()).toBe('2026-07-15T07:00:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('09:00:00');
    });

    it('calculates late grace threshold (09:00 + 15m = 09:15 Warsaw = 07:15 UTC)', () => {
      const threshold = calculateShiftThreshold(summerDate, '09:00', 15);
      expect(threshold.toISOString()).toBe('2026-07-15T07:15:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('09:15:00');
    });

    it('calculates max late / absent threshold (09:00 + 120m = 11:00 Warsaw = 09:00 UTC)', () => {
      const threshold = calculateShiftThreshold(summerDate, '09:00', 120);
      expect(threshold.toISOString()).toBe('2026-07-15T09:00:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('11:00:00');
    });

    it('calculates early departure threshold (17:00 - 15m = 16:45 Warsaw = 14:45 UTC)', () => {
      const threshold = calculateShiftThreshold(summerDate, '17:00', -15);
      expect(threshold.toISOString()).toBe('2026-07-15T14:45:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('16:45:00');
    });

    it('calculates automatic checkout instant (18:00 Warsaw = 16:00 UTC)', () => {
      const checkout = calculateShiftThreshold(summerDate, '18:00', 0);
      expect(checkout.toISOString()).toBe('2026-07-15T16:00:00.000Z');
    });
  });

  describe('Winter (CET = UTC+1)', () => {
    const winterDate = '2026-01-15';

    it('converts 09:00 Warsaw to 08:00 UTC (exact instant)', () => {
      const threshold = calculateShiftThreshold(winterDate, '09:00', 0);
      expect(threshold.toISOString()).toBe('2026-01-15T08:00:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('09:00:00');
    });

    it('calculates late grace threshold (09:00 + 15m = 09:15 Warsaw = 08:15 UTC)', () => {
      const threshold = calculateShiftThreshold(winterDate, '09:00', 15);
      expect(threshold.toISOString()).toBe('2026-01-15T08:15:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('09:15:00');
    });

    it('calculates max late / absent threshold (09:00 + 120m = 11:00 Warsaw = 10:00 UTC)', () => {
      const threshold = calculateShiftThreshold(winterDate, '09:00', 120);
      expect(threshold.toISOString()).toBe('2026-01-15T10:00:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('11:00:00');
    });

    it('calculates early departure threshold (17:00 - 15m = 16:45 Warsaw = 15:45 UTC)', () => {
      const threshold = calculateShiftThreshold(winterDate, '17:00', -15);
      expect(threshold.toISOString()).toBe('2026-01-15T15:45:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('16:45:00');
    });

    it('calculates automatic checkout instant (18:00 Warsaw = 17:00 UTC)', () => {
      const checkout = calculateShiftThreshold(winterDate, '18:00', 0);
      expect(checkout.toISOString()).toBe('2026-01-15T17:00:00.000Z');
    });
  });

  describe('DST Transitions in Europe/Warsaw', () => {
    // Spring transition: March 29, 2026 (clocks advance from 02:00 to 03:00)
    it('handles day before spring transition (March 28, 2026: UTC+1)', () => {
      const threshold = calculateShiftThreshold('2026-03-28', '09:00', 15);
      expect(threshold.toISOString()).toBe('2026-03-28T08:15:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('09:15:00');
    });

    it('handles day of spring transition (March 29, 2026: UTC+2)', () => {
      const threshold = calculateShiftThreshold('2026-03-29', '09:00', 15);
      expect(threshold.toISOString()).toBe('2026-03-29T07:15:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('09:15:00');
    });

    // Autumn transition: October 25, 2026 (clocks fall back from 03:00 to 02:00)
    it('handles day before autumn transition (October 24, 2026: UTC+2)', () => {
      const threshold = calculateShiftThreshold('2026-10-24', '09:00', 15);
      expect(threshold.toISOString()).toBe('2026-10-24T07:15:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('09:15:00');
    });

    it('handles day of autumn transition (October 25, 2026: UTC+1)', () => {
      const threshold = calculateShiftThreshold('2026-10-25', '09:00', 15);
      expect(threshold.toISOString()).toBe('2026-10-25T08:15:00.000Z');
      expect(formatInTimeZone(threshold, DEFAULT_ATTENDANCE_TIMEZONE, 'HH:mm:ss')).toBe('09:15:00');
    });
  });

  describe('Machine/Server Timezone Independence', () => {
    it('produces identical UTC instants regardless of process.env.TZ', () => {
      const testCases = [
        { date: '2026-07-15', time: '09:00', adj: 15, expected: '2026-07-15T07:15:00.000Z' },
        { date: '2026-01-15', time: '09:00', adj: 15, expected: '2026-01-15T08:15:00.000Z' },
        { date: '2026-07-15', time: '17:00', adj: -10, expected: '2026-07-15T14:50:00.000Z' },
        { date: '2026-01-15', time: '17:00', adj: -10, expected: '2026-01-15T15:50:00.000Z' },
      ];

      const timezones = ['UTC', 'America/New_York', 'Asia/Tokyo', 'Europe/London', 'Australia/Sydney'];

      for (const tz of timezones) {
        process.env.TZ = tz;
        for (const tc of testCases) {
          const result = calculateShiftThreshold(tc.date, tc.time, tc.adj);
          expect(result.toISOString()).toBe(tc.expected);
        }
      }
    });
  });
});
