// Alert times shown in the viewer's own time zone and locale (Prompt 148,
// D8). Alerts are stored with UTC ISO timestamps, and the banner, the card and
// the detail used to show them as stored ("11:04:42 UTC" for a red at 19:04:42
// local). The stored string stays as it is (each place shows it as its hover
// title); only the display changes. locale and timeZone are left out in the
// app (the browser's own) and set in tools/harness/f148_dashboard_check.ts.
// The Reports page and its cards show a report's generated_at with it too.
// Pure: no React, no Firebase and no runtime imports.

export interface TimeFormatOptions {
  locale?: string;
  timeZone?: string;
}

const parse = (iso: unknown): Date | null => {
  if (typeof iso !== "string") return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** The date and time in the locale's own format; the string as it is if it
 *  won't parse (nothing for a value that isn't a string). The alert card's
 *  acknowledgement line has used this format since Prompt 145. */
export function alertDateTime(iso: unknown, opts: TimeFormatOptions = {}): string {
  const d = parse(iso);
  if (!d) return typeof iso === "string" ? iso : "";
  return d.toLocaleString(opts.locale, { timeZone: opts.timeZone });
}

/** The time only, hours, minutes and seconds, in the locale's own format
 *  (12-hour in some locales), as the camera panel shows times; the string as
 *  it is if it won't parse. */
export function alertTimeOfDay(iso: unknown, opts: TimeFormatOptions = {}): string {
  const d = parse(iso);
  if (!d) return typeof iso === "string" ? iso : "";
  return d.toLocaleTimeString(opts.locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: opts.timeZone });
}
