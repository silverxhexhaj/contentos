/**
 * Post scheduling dates are stored in the existing `day` int column as
 * YYYYMMDD (e.g. 20260711). Legacy seed / pre-migration rows used day-of-month
 * only (1–31) and are interpreted as July 2026.
 */

export type PostDate = { year: number; month: number; day: number };

const LEGACY_YEAR = 2026;
const LEGACY_MONTH = 7;

export function toDateKey(year: number, month: number, day: number): number {
  return year * 10000 + month * 100 + day;
}

export function parseDateKey(key: number): PostDate {
  if (!Number.isFinite(key) || key <= 31) {
    return { year: LEGACY_YEAR, month: LEGACY_MONTH, day: Math.max(1, Math.min(31, key || 1)) };
  }
  return {
    year: Math.floor(key / 10000),
    month: Math.floor((key % 10000) / 100),
    day: key % 100,
  };
}

export function dateKeyFromDate(d: Date): number {
  return toDateKey(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function dateFromKey(key: number): Date {
  const { year, month, day } = parseDateKey(key);
  return new Date(year, month - 1, day);
}

export function addDays(d: Date, n: number): Date {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  next.setDate(next.getDate() + n);
  return next;
}

export function startOfWeekMonday(d: Date): Date {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = date.getDay(); // 0=Sun
  const offset = dow === 0 ? -6 : 1 - dow;
  date.setDate(date.getDate() + offset);
  return date;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** Monday-first cell index (0) of the 1st of the month. */
export function monthGridStartOffset(year: number, month: number): number {
  const dow = new Date(year, month - 1, 1).getDay(); // 0=Sun
  return dow === 0 ? 6 : dow - 1;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatDateLabel(key: number): string {
  const { year, month, day } = parseDateKey(key);
  const now = new Date();
  if (year === now.getFullYear()) return `${MONTH_SHORT[month - 1]} ${day}`;
  return `${MONTH_SHORT[month - 1]} ${day}, ${year}`;
}

export function formatMonthLabel(year: number, month: number): string {
  return `${MONTH_LONG[month - 1]} ${year}`;
}

export function formatWeekRangeLabel(weekStart: Date): string {
  const end = addDays(weekStart, 6);
  const a = `${MONTH_SHORT[weekStart.getMonth()]} ${weekStart.getDate()}`;
  const b =
    weekStart.getMonth() === end.getMonth()
      ? `${end.getDate()}, ${end.getFullYear()}`
      : `${MONTH_SHORT[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
  return `${a} – ${b}`;
}

export function sameYearMonth(key: number, year: number, month: number): boolean {
  const d = parseDateKey(key);
  return d.year === year && d.month === month;
}

export function weekdayShort(d: Date): string {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
}

/** Formats a 24h "HH:MM" posting-slot time as 12h with am/pm, e.g. "8:00 AM". */
export function formatSlotLabel(time: string): string {
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const period = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${period}`;
}
