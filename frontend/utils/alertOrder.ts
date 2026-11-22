// The alert lists' order and the Alerts page's date filter (Prompt 148, D2).
// Stored timestamps are UTC ISO strings; the filter works in the browser's own
// local dates. timeZone is left out in the app (the browser's zone) and set in
// tools/harness/f148_dashboard_check.ts. Pure: no React, no Firebase and no
// runtime imports.

export type AlertOrder = "newest" | "oldest";

/** All dates, today, the last 7 local days (today and the 6 before it), or
 *  one local date as YYYY-MM-DD (an <input type="date"> value). */
export type DateFilter =
  | { kind: "all" }
  | { kind: "today" }
  | { kind: "last7" }
  | { kind: "on"; date: string };

interface Timestamped { timestamp?: unknown; alert_id?: unknown }

/** An alert's time in ms, or null when its timestamp can't be read. */
export function alertTimeMs(timestamp: unknown): number | null {
  if (typeof timestamp !== "string") return null;
  const t = Date.parse(timestamp);
  return Number.isNaN(t) ? null : t;
}

const text = (v: unknown): string => (typeof v === "string" ? v : "");
/** Plain code-unit order, the same in every locale. */
const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Newest first (the default) or oldest first. An alert whose timestamp can't
 *  be read goes last in both orders. Alerts in the same millisecond are
 *  ordered by the stored string (its microseconds), then by ID, so the list
 *  never shuffles between snapshots. Returns a new array. */
export function sortAlerts<A extends Timestamped>(alerts: readonly A[], order: AlertOrder = "newest"): A[] {
  const dir = order === "newest" ? -1 : 1;
  return alerts
    .map((a) => ({ a, t: alertTimeMs(a.timestamp) }))
    .sort((p, q) => {
      if (p.t === null || q.t === null) {
        if (p.t !== q.t) return p.t === null ? 1 : -1;
        return cmp(text(p.a.alert_id), text(q.a.alert_id));
      }
      if (p.t !== q.t) return dir * (p.t - q.t);
      const byString = cmp(text(p.a.timestamp), text(q.a.timestamp));
      return byString !== 0 ? dir * byString : cmp(text(p.a.alert_id), text(q.a.alert_id));
    })
    .map((k) => k.a);
}

const dayFormats = new Map<string, Intl.DateTimeFormat>();

/** The local date of a moment as YYYY-MM-DD, in timeZone (the browser's own
 *  when left out). */
export function localDateKey(ms: number, timeZone?: string): string {
  const key = timeZone ?? "";
  let f = dayFormats.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    dayFormats.set(key, f);
  }
  const part = (type: string) => f!.formatToParts(ms).find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** A YYYY-MM-DD date moved by whole days, by the calendar (no time zone). */
export function addDays(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Whether an alert's time passes the date filter. All dates passes
 *  everything, an unreadable time included; any other filter needs a time. */
export function matchesDate(timestamp: unknown, filter: DateFilter, nowMs: number, timeZone?: string): boolean {
  if (filter.kind === "all") return true;
  const t = alertTimeMs(timestamp);
  if (t === null) return false;
  const day = localDateKey(t, timeZone);
  const today = localDateKey(nowMs, timeZone);
  if (filter.kind === "today") return day === today;
  if (filter.kind === "last7") return day >= addDays(today, -6) && day <= today;
  return day === filter.date;
}

/** The alerts that pass the date filter, in the order given. */
export function filterByDate<A extends Timestamped>(alerts: readonly A[], filter: DateFilter, nowMs: number, timeZone?: string): A[] {
  return alerts.filter((a) => matchesDate(a.timestamp, filter, nowMs, timeZone));
}
