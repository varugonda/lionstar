import {
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isTuesday,
  nextTuesday,
  startOfMonth,
  startOfWeek,
} from "date-fns";

export function toDateString(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

export function parseDateString(s: string): Date {
  const [y, m, day] = s.split("-").map(Number);
  return new Date(y, m - 1, day);
}

/** Next Tuesday on or after today (if today is Tuesday, returns today). */
export function getNextTuesday(from: Date = new Date()): Date {
  if (isTuesday(from)) {
    return new Date(from.getFullYear(), from.getMonth(), from.getDate());
  }
  return nextTuesday(from);
}

/** Upcoming Tuesdays including today if Tuesday. */
export function getUpcomingTuesdays(count: number, from: Date = new Date()): Date[] {
  const first = getNextTuesday(from);
  return Array.from({ length: count }, (_, i) => addWeeks(first, i));
}

export function getMonthGrid(month: Date): Date[] {
  const start = startOfWeek(startOfMonth(month), { weekStartsOn: 0 });
  const end = startOfWeek(endOfMonth(month), { weekStartsOn: 0 });
  // Include full last week
  const lastDay = addWeeks(end, 1);
  return eachDayOfInterval({
    start,
    end: new Date(lastDay.getTime() - 86400000),
  });
}

export function isSameDayString(a: string, b: string): boolean {
  return a === b;
}

export function weekdayLabel(d: Date): string {
  return format(d, "EEE");
}

export function monthTitle(d: Date): string {
  return format(d, "MMMM yyyy");
}

export function prettyDate(d: Date | string): string {
  const date = typeof d === "string" ? parseDateString(d) : d;
  return format(date, "EEE, MMM d");
}

export function dayOfWeek(dateStr: string): number {
  return getDay(parseDateString(dateStr));
}

export function assertTuesday(dateStr: string): boolean {
  return dayOfWeek(dateStr) === 2;
}

/** Wednesday before a Tuesday race (6 days earlier). */
export function signupOpensOn(eventDate: string): string {
  const d = parseDateString(eventDate);
  d.setDate(d.getDate() - 6);
  return toDateString(d);
}

/** Guest signup opens the Wednesday before the race and closes after race day. */
export function isGuestSignupOpen(
  eventDate: string,
  today: string = toDateString(new Date()),
): boolean {
  return today >= signupOpensOn(eventDate) && today <= eventDate;
}

