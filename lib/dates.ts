/** Calendar helpers for plain YYYY-MM-DD dates. UTC is used only so a date never shifts between time zones. */
const parse = (date: string) => new Date(`${date}T00:00:00Z`);

export function formatDay(date: string, options: Intl.DateTimeFormatOptions = { weekday: "short", month: "long", day: "numeric" }) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(parse(date));
}

export function addDays(date: string, days: number) {
  const next = parse(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** Moves a YYYY-MM month by whole months. */
export function addMonths(month: string, months: number) {
  const next = parse(`${month}-01`);
  next.setUTCMonth(next.getUTCMonth() + months);
  return next.toISOString().slice(0, 7);
}

/** The days of a YYYY-MM month and how many empty cells come before the first one (weeks start on Sunday). */
export function monthDays(month: string) {
  const first = parse(`${month}-01`);
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return {
    blanks: first.getUTCDay(),
    days: Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`),
  };
}
