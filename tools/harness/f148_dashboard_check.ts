// Checks for Prompt 148's pure logic, in frontend/utils/.
//
// D1, the dashboard map's beacon tooltip (frontend/utils/workerHover.ts):
//   1  a marker's pixel: the record's own pixels, else metres times px/m, else the corner
//   2  the hit radius: 12 px for an exact fix, an approximate fix's circle when bigger,
//      12 px when the circle is smaller or the floor has no px/m
//   3  with the cursor still, the hit test follows the live positions: a new radius is
//      in the record returned, a marker that moves away drops out, one that moves in is
//      added, two beacons on the same spot are both returned, in order
//   4  the approximate line: "1 AP" or "2 APs" from heard_by, "1–2 APs" without a usable one
//
// D2, the alerts' order and the date filter (frontend/utils/alertOrder.ts):
//   5  newest first by default, or oldest first; an unreadable timestamp last in both;
//      the same millisecond ordered by the stored microseconds; the input left as it was
//   6  local dates: the same moment is a different day in UTC and in UTC+8; whole days
//      added across a month's and a year's end
//   7  the filter in UTC+8 and in UTC: Today, Last 7 days (today and the 6 days before),
//      On a date; an unreadable time passes only All dates; the order given is kept
//
// D4, the dashboard's building and floor (frontend/utils/dashboardFloor.ts):
//   8  the localStorage value: its key, a round trip, malformed values read as none (a bad
//      floor ID keeps the building); storage that is blocked, throws or is full never
//      throws, and reads as none
//   9  the starting choice: the remembered building and floor while the building is
//      listed, else the first building with an active floor (or the first building),
//      waiting while that isn't known; the floor shown: the chosen one while active,
//      else the building's first active floor
//
// D5, recalibrating (frontend/utils/calibrationScale.ts):
//  10  a suggested distance saved untouched keeps px/m exactly and stores the distance
//      unrounded, where the old arithmetic (copied in) moved px/m; the same number typed
//      again is untouched; an edited distance or a moved point recomputes, rounded to 0.01
//  11  a stored calibration saved with the same points and distance keeps px/m exactly,
//      even where the points over the distance don't give it to the last bit; a moved
//      point or an edited distance recomputes; no baseline (a first calibration)
//      recomputes; nothing to save without a line or a distance above 0
//  12  the box shows metres to the centimetre
//
// D7, the camera live view's box (frontend/utils/liveViewShape.ts):
//  13  the box's shape: the stream's own width and height, else 16:9 (unknown, zero, NaN,
//      Infinity, not a number)
//  14  at the stream's shape, at two widths, a contained video leaves no black and a
//      covering one crops nothing, for both streams; a 16:9 box leaves the strips seen
//
// D8, alert times in local time (frontend/utils/alertTime.ts), with fixed locales and
// fixed time zones (UTC and Etc/GMT-8, which is UTC+8):
//  15  the banner's time of day and the card's and detail's date and time: 11:04:42 UTC
//      is 19:04:42 in UTC+8; across midnight the date moves too; in UTC the banner's time
//      is the old text without "UTC"; a 12-hour locale reads 07:04:42 PM
//  16  a string that won't parse is shown as it is, and nothing for a value that isn't a
//      string; with no options it's the format the card's acknowledgement line used
//
// Report times (Herman, 22 Nov), with D8's formatter:
//  17  a report's generated_at (the backend's UTC ISO shape) in local time, the date
//      moving across midnight in UTC+8
//  18  no page prints a stored time as it is: the .tsx files under frontend/app and
//      frontend/components render no {x.timestamp} or {x.something_at} as text, slice
//      no time string, and show no "UTC" outside comments (a source scan; attribute
//      values such as title={...} are allowed)
//
// The Alerts page's ?id= link (Herman, 22 Nov; frontend/utils/alertLink.ts):
//  19  no link: nothing; before the alerts load: wait; then the alert with that exact ID
//      on its tab (active or resolved), or nothing when there's no such alert
//  20  the page reads useSearchParams under a Suspense boundary, as the login page does,
//      and the store marks the alerts loaded with their first snapshot (a source check)
//
// Run with Node, which strips the types itself (Node 23.6 or later; this PC has 24):
//   node tools/harness/f148_dashboard_check.ts
// (from PowerShell on this PC: Node isn't on Git Bash's PATH). Exit 1 on a failure.
// It needs frontend/utils next to tools/, as in the repo or an export of both.
// No browser, no backend, nothing written.
import {
  MIN_HIT_RADIUS_PX, approximateLine, beaconsUnderCursor, heardByLabel, hitRadiusPx, markerPixel,
} from "../../frontend/utils/workerHover.ts";
import type { HoverPosition } from "../../frontend/utils/workerHover.ts";
import { addDays, filterByDate, localDateKey, matchesDate, sortAlerts } from "../../frontend/utils/alertOrder.ts";
import type { DateFilter } from "../../frontend/utils/alertOrder.ts";
import {
  DASHBOARD_FLOOR_KEY, parseRememberedFloor, readRememberedFloor, serialiseRememberedFloor, shownFloor, startingChoice,
  writeRememberedFloor,
} from "../../frontend/utils/dashboardFloor.ts";
import type { KeyValueStore } from "../../frontend/utils/dashboardFloor.ts";
import { calibrationToSave, distanceText, storedBaseline, suggestedBaseline } from "../../frontend/utils/calibrationScale.ts";
import type { CalPoint } from "../../frontend/utils/calibrationScale.ts";
import { FALLBACK_ASPECT, liveViewAspect } from "../../frontend/utils/liveViewShape.ts";
import { alertDateTime, alertTimeOfDay } from "../../frontend/utils/alertTime.ts";
import { linkedAlert } from "../../frontend/utils/alertLink.ts";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const results: { check: number; name: string; ok: boolean }[] = [];

function check(num: number, name: string, ok: boolean, detail = ""): void {
  results.push({ check: num, name, ok });
  console.log(`[${ok ? "PASS" : "FAIL"}] #${num} ${name}${detail ? ` - ${detail}` : ""}`);
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

// ---- D1: the beacon tooltip ------------------------------------------------------------
{
  // A made-up floor at 40 px/m. Records carry an id only for the test's own bookkeeping.
  const PPM = 40;
  type Rec = HoverPosition & { id: string };
  const exact = (id: string, x: number, y: number): Rec =>
    ({ id, x, y, pixel_x: x * PPM, pixel_y: y * PPM, radius_m: null, is_approximate: false });
  const approx = (id: string, x: number, y: number, r: number, heard?: unknown): Rec =>
    ({ id, x, y, pixel_x: x * PPM, pixel_y: y * PPM, radius_m: r, is_approximate: true, heard_by: heard });

  {
    const own = markerPixel({ x: 1, y: 2, pixel_x: 10, pixel_y: 20, radius_m: null, is_approximate: false }, PPM);
    const fromMetres = markerPixel({ x: 1, y: 2, pixel_x: null, pixel_y: null, radius_m: null, is_approximate: false }, PPM);
    const none = markerPixel({ x: 1, y: 2, pixel_x: null, pixel_y: null, radius_m: null, is_approximate: false }, null);
    check(1, "a marker's pixel: its own pixels, else metres times px/m, else the corner",
      same(own, { px: 10, py: 20 }) && same(fromMetres, { px: 40, py: 80 }) && same(none, { px: 0, py: 0 }),
      `${JSON.stringify(own)} ${JSON.stringify(fromMetres)} ${JSON.stringify(none)}`);
  }

  {
    const r = [
      hitRadiusPx(exact("e", 5, 5), PPM),
      hitRadiusPx(approx("a", 5, 5, 2.0), PPM),      // 80 px circle
      hitRadiusPx(approx("s", 5, 5, 0.1), PPM),      // 4 px circle: the halo wins
      hitRadiusPx(approx("n", 5, 5, 2.0), null),     // no px/m: the halo
    ];
    check(2, "the hit radius: 12 px exact, the circle when bigger, 12 px when smaller or without px/m",
      MIN_HIT_RADIUS_PX === 12 && same(r, [12, 80, 12, 12]), JSON.stringify(r));
  }

  {
    const cursor = { x: 5 * PPM, y: 5 * PPM };           // still, over the spot (5 m, 5 m)
    const ids = (ps: Rec[]) => ps.map((p) => p.id);
    // Fix 1: one approximate beacon on the spot, radius 1.5 m; another beacon 4 m away.
    const t1 = [approx("guard", 5, 5, 1.5, ["AA:BB:CC:DD:EE:01"]), exact("worker", 9, 5)];
    // Fix 2, mouse not moved: the guard's radius is now 2.6 m.
    const t2 = [approx("guard", 5, 5, 2.6, ["AA:BB:CC:DD:EE:01", "AA:BB:CC:DD:EE:02"]), exact("worker", 9, 5)];
    // Fix 3: the guard walks 3 m away (circle 1 m, so no longer under the cursor); the worker walks in.
    const t3 = [approx("guard", 8, 5, 1.0, ["AA:BB:CC:DD:EE:01"]), exact("worker", 5.1, 5)];
    // Fix 4: both on the spot, as two beacons anchored to the same AP are.
    const t4 = [approx("guard", 5, 5, 2.0), approx("worker", 5, 5, 2.0)];
    const h1 = beaconsUnderCursor(cursor, t1, PPM);
    const h2 = beaconsUnderCursor(cursor, t2, PPM);
    const h3 = beaconsUnderCursor(cursor, t3, PPM);
    const h4 = beaconsUnderCursor(cursor, t4, PPM);
    const ok = same(ids(h1), ["guard"]) && h1[0].radius_m === 1.5
      && same(ids(h2), ["guard"]) && h2[0] === t2[0] && h2[0].radius_m === 2.6
      && same(ids(h3), ["worker"])
      && same(ids(h4), ["guard", "worker"]);
    check(3, "the cursor still: a new radius shows, a marker moving away drops out, one moving in is added, both of two on one spot",
      ok, `${ids(h1)} r=${h1[0]?.radius_m} | ${ids(h2)} r=${h2[0]?.radius_m} | ${ids(h3)} | ${ids(h4)}`);
  }

  {
    const one = ["AA:BB:CC:DD:EE:01"], two = ["AA:BB:CC:DD:EE:01", "AA:BB:CC:DD:EE:02"];
    const labels = [heardByLabel(one), heardByLabel(two), heardByLabel(undefined), heardByLabel(null),
      heardByLabel([]), heardByLabel("AA:BB:CC:DD:EE:01"), heardByLabel({ 0: "x" })];
    const line = approximateLine(2.345, two);
    check(4, "the approximate line: 1 AP or 2 APs from heard_by, 1–2 APs without a usable one",
      same(labels, ["1 AP", "2 APs", "1–2 APs", "1–2 APs", "1–2 APs", "1–2 APs", "1–2 APs"])
        && line === "~approximate · ±2.3m (2 APs)",
      `${JSON.stringify(labels)} ${line}`);
  }
}

// ---- D2: the alerts' order and the date filter -----------------------------------------
{
  // Made-up alerts in the stored shape (UTC, microseconds). IDs are short words, not UUIDs.
  const A = (id: string, timestamp: unknown) => ({ alert_id: id, timestamp });
  const list = [
    A("b", "2026-11-20T09:00:00.000000+00:00"),
    A("bad", "not a time"),
    A("c", "2026-11-22T11:04:42.123456+00:00"),
    A("none", undefined),
    A("a", "2026-11-18T23:59:59.999999+00:00"),
    A("c2", "2026-11-22T11:04:42.123900+00:00"),   // same millisecond as c, later microseconds
    A("num", 1795322215300),
  ];
  const before = JSON.stringify(list);
  const ids = (xs: { alert_id: string }[]) => xs.map((x) => x.alert_id).join(",");
  const newest = ids(sortAlerts(list));
  const oldest = ids(sortAlerts(list, "oldest"));
  check(5, "newest first by default, oldest first on request; unreadable last in both; microseconds break a tie",
    newest === "c2,c,b,a,bad,none,num" && oldest === "a,b,c,c2,bad,none,num" && JSON.stringify(list) === before,
    `newest ${newest} | oldest ${oldest}`);

  const t = Date.parse("2026-11-21T17:30:00Z");    // 22 Nov 01:30 in UTC+8, still 21 Nov in UTC
  const keys = [localDateKey(t, "UTC"), localDateKey(t, "Etc/GMT-8"),
    addDays("2026-11-30", 1), addDays("2026-12-31", 1), addDays("2026-11-03", -6), addDays("2024-03-01", -1)];
  check(6, "local dates: one moment, two days in UTC and UTC+8; whole days across a month's and a year's end",
    JSON.stringify(keys) === JSON.stringify(["2026-11-21", "2026-11-22", "2026-12-01", "2027-01-01", "2026-10-28", "2024-02-29"]),
    JSON.stringify(keys));

  // Now: 22 Nov 2026 at 13:00 in UTC+8 (05:00 UTC).
  const now = Date.parse("2026-11-22T05:00:00Z");
  const at = (iso: string) => `${iso}+00:00`;
  const cases: [string, DateFilter, string, boolean][] = [
    // [time zone, filter, alert time (UTC), passes?]
    ["Etc/GMT-8", { kind: "today" }, at("2026-11-21T16:00:00.000000"), true],    // 22 Nov 00:00 local
    ["Etc/GMT-8", { kind: "today" }, at("2026-11-21T15:59:59.999999"), false],   // 21 Nov 23:59 local
    ["UTC",       { kind: "today" }, at("2026-11-21T16:00:00.000000"), false],   // still 21 Nov in UTC
    ["Etc/GMT-8", { kind: "last7" }, at("2026-11-15T16:00:00.000000"), true],    // 16 Nov local: today - 6
    ["Etc/GMT-8", { kind: "last7" }, at("2026-11-15T15:59:59.000000"), false],   // 15 Nov local: today - 7
    ["Etc/GMT-8", { kind: "last7" }, at("2026-11-22T16:00:00.000000"), false],   // 23 Nov local: tomorrow
    ["Etc/GMT-8", { kind: "on", date: "2026-11-19" }, at("2026-11-19T10:00:00.000000"), true],
    ["Etc/GMT-8", { kind: "on", date: "2026-11-19" }, at("2026-11-19T16:30:00.000000"), false],   // 20 Nov local
    ["UTC",       { kind: "on", date: "2026-11-19" }, at("2026-11-19T16:30:00.000000"), true],
    ["Etc/GMT-8", { kind: "all" }, "not a time", true],
    ["Etc/GMT-8", { kind: "today" }, "not a time", false],
    ["Etc/GMT-8", { kind: "last7" }, "", false],
  ];
  const wrong = cases.filter(([tz, f, ts, want]) => matchesDate(ts, f, now, tz) !== want)
    .map(([tz, f, ts]) => `${tz} ${f.kind} ${ts}`);
  const kept = ids(filterByDate(list, { kind: "last7" }, now, "Etc/GMT-8"));
  check(7, "the filter in UTC+8 and UTC: Today, Last 7 days, On a date; unreadable only under All; order kept",
    wrong.length === 0 && kept === "b,c,a,c2", `${cases.length - wrong.length} of ${cases.length} cases${wrong.length ? `; wrong: ${wrong.join("; ")}` : ""}; last 7 days keeps ${kept}`);
}

// ---- D4: the dashboard's building and floor ---------------------------------------------
{
  // Made-up IDs: "bldg-1", "floor-a" and so on.
  const v = { buildingId: "bldg-1", floorId: "floor-b" };
  const bad = [null, undefined, "", "garbage", "{}", "[]", "null", '{"buildingId":5}', '{"buildingId":""}', '"bldg-1"'];
  const badRead = bad.map((r) => parseRememberedFloor(r as string | null));
  const dropFloor = parseRememberedFloor('{"buildingId":"bldg-1","floorId":7}');

  const mem = new Map<string, string>();
  const fake: KeyValueStore = { getItem: (k) => mem.get(k) ?? null, setItem: (k, val) => { mem.set(k, val); } };
  writeRememberedFloor(() => fake, v);
  const roundTrip = readRememberedFloor(() => fake);
  const blocked = () => { throw new Error("SecurityError: storage is blocked"); };
  const throwing: KeyValueStore = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("QuotaExceededError"); } };
  let threw = false;
  let blockedRead: unknown = "unset", throwingRead: unknown = "unset";
  try {
    blockedRead = readRememberedFloor(blocked);
    throwingRead = readRememberedFloor(() => throwing);
    writeRememberedFloor(blocked, v);
    writeRememberedFloor(() => throwing, v);
    writeRememberedFloor(() => null, v);
  } catch { threw = true; }
  check(8, "the stored value: its key, a round trip, malformed values as none, and storage that fails never throws",
    DASHBOARD_FLOOR_KEY === "skye-dashboard-floor" && mem.has(DASHBOARD_FLOOR_KEY)
      && same(roundTrip, v) && same(parseRememberedFloor(serialiseRememberedFloor(v)), v)
      && badRead.every((x) => x === null) && same(dropFloor, { buildingId: "bldg-1", floorId: null })
      && !threw && blockedRead === null && throwingRead === null,
    `round trip ${JSON.stringify(roundTrip)}; ${badRead.filter((x) => x === null).length} of ${bad.length} bad read as none; `
      + `bad floor ${JSON.stringify(dropFloor)}; failing storage ${threw ? "THREW" : "no throw"}`);

  const ids = ["bldg-1", "bldg-2", "bldg-3"];
  const starts = [
    startingChoice(v, ids, undefined),                                       // remembered, listed: no wait
    startingChoice({ buildingId: "gone", floorId: "floor-x" }, ids, "bldg-2"),  // building gone: first with an active floor
    startingChoice({ buildingId: "gone", floorId: null }, ids, undefined),    // gone, and that isn't known yet: wait
    startingChoice(null, ids, null),                                         // nothing kept, no active floor: the first building
    startingChoice(null, [], "bldg-2"),                                      // no buildings: nothing
  ];
  const floors = [{ id: "floor-a" }, { id: "floor-b" }];
  const shown = [shownFloor(floors, "floor-b")?.id, shownFloor(floors, "floor-inactive")?.id, shownFloor(floors, null)?.id,
    shownFloor([], "floor-b")];
  check(9, "the start: remembered while listed, else the first with an active floor, waiting while unknown; the floor shown falls back to the first active",
    same(starts, [v, { buildingId: "bldg-2", floorId: null }, undefined, { buildingId: "bldg-1", floorId: null }, undefined])
      && same(shown, ["floor-b", "floor-a", "floor-a", null]),
    `${JSON.stringify(starts)} | ${JSON.stringify(shown)}`);
}

// ---- D5: recalibrating ------------------------------------------------------------------
{
  // A made-up floor: an 800 x 600 image at 36.5 px/m, and a short line on it.
  const W = 800, H = 600, SCALE = 36.5;
  const pxBetween = (p: CalPoint, q: CalPoint) => Math.hypot((q.px - p.px) * W, (q.py - p.py) * H);
  const A = { px: 0.3, py: 0.4 }, B = { px: 0.36, py: 0.43 }, B2 = { px: 0.37, py: 0.43 };
  const px = pxBetween(A, B);                                   // about 51.26 px
  // The arithmetic before Prompt 148, copied in: the box's text over the line, rounded to 0.01.
  const oldSave = (text: string, pixels: number) => Math.round((pixels / parseFloat(text)) * 100) / 100;

  const sug = suggestedBaseline(A, B, px, SCALE);
  const untouched = calibrationToSave(A, B, sug.text, px, sug);
  const retyped = calibrationToSave(A, B, `${sug.text}0`, px, sug);   // "1.40" for "1.4"
  const edited = calibrationToSave(A, B, "1.5", px, sug);
  const moved = calibrationToSave(A, B2, sug.text, pxBetween(A, B2), sug);
  const before = oldSave(sug.text, px);
  check(10, "a suggestion saved untouched keeps px/m and stores the distance unrounded; an edit or a moved point recomputes",
    sug.text === "1.4" && before !== SCALE
      && same(untouched, { scale: SCALE, distanceM: px / SCALE, kept: true }) && untouched!.distanceM !== 1.4
      && retyped?.kept === true && retyped.scale === SCALE
      && same(edited, { scale: oldSave("1.5", px), distanceM: 1.5, kept: false })
      && moved?.kept === false && moved.scale === oldSave(sug.text, pxBetween(A, B2)),
    `suggested ${sug.text} m (exact ${sug.distanceM.toFixed(5)}); untouched keeps ${untouched?.scale} where the old arithmetic gave ${before}; `
      + `edited 1.5 -> ${edited?.scale}; moved B -> ${moved?.scale}`);

  // A stored calibration whose px/m is the rounded ratio, as every save before this one was.
  const C = { px: 0.12, py: 0.2 }, D = { px: 0.61, py: 0.58 };
  const pxCD = pxBetween(C, D);
  const storedScale = oldSave("9.73", pxCD);
  const st = storedBaseline(C, D, 9.73, storedScale);
  const same1 = calibrationToSave(C, D, st.text, pxCD, st);
  const unrounded = storedBaseline(C, D, pxCD / 41.2, 41.2);        // a suggestion's distance, stored exactly
  const same2 = calibrationToSave(C, D, unrounded.text, pxCD, unrounded);
  const movedC = calibrationToSave({ px: 0.13, py: 0.2 }, D, st.text, pxBetween({ px: 0.13, py: 0.2 }, D), st);
  const editedD = calibrationToSave(C, D, "10", pxCD, st);
  const first = calibrationToSave(C, D, "9.73", pxCD, null);
  const none = ["", "0", "-1", "abc", "Infinity"].map((t) => calibrationToSave(C, D, t, pxCD, st));
  const noLine = calibrationToSave(C, D, "9.73", 0, st);
  check(11, "a stored calibration saved as it is keeps px/m exactly; a moved point, an edit or no baseline recomputes; nothing to save without a line or distance",
    pxCD / 9.73 !== storedScale
      && same(same1, { scale: storedScale, distanceM: 9.73, kept: true })
      && unrounded.text === distanceText(pxCD / 41.2) && same(same2, { scale: 41.2, distanceM: pxCD / 41.2, kept: true })
      && movedC?.kept === false && editedD?.kept === false && editedD.scale === oldSave("10", pxCD)
      && same(first, { scale: storedScale, distanceM: 9.73, kept: false })
      && none.every((x) => x === null) && noLine === null,
    `stored ${storedScale} (the line over 9.73 m is ${(pxCD / 9.73).toFixed(6)}) kept as ${same1?.scale}; unrounded ${unrounded.text} m kept 41.2; `
      + `moved -> ${movedC?.scale}, edited -> ${editedD?.scale}, first -> ${first?.scale}`);

  const texts = [distanceText(1.40449), distanceText(2), distanceText(1.8057), distanceText(12.344), distanceText(0.996)];
  check(12, "the box shows metres to the centimetre", same(texts, ["1.4", "2", "1.81", "12.34", "1"]), JSON.stringify(texts));
}

// ---- D7: the camera live view's box -------------------------------------------------------
{
  const shapes = [liveViewAspect(2688, 1520), liveViewAspect(848, 480), liveViewAspect(undefined, undefined),
    liveViewAspect(0, 480), liveViewAspect(848, 0), liveViewAspect(NaN, 480), liveViewAspect(Infinity, 480),
    liveViewAspect("2688", 1520), liveViewAspect(-848, 480)];
  check(13, "the box's shape: the stream's own size, else 16:9",
    FALLBACK_ASPECT === "16 / 9"
      && same(shapes, ["2688 / 1520", "848 / 480", "16 / 9", "16 / 9", "16 / 9", "16 / 9", "16 / 9", "16 / 9", "16 / 9"]),
    JSON.stringify(shapes));

  // A box w px wide inside the border, at a CSS aspect-ratio "a / b", holding a vw x vh video.
  const ratio = (css: string) => { const [a, b] = css.split("/").map(Number); return a / b; };
  const fit = (w: number, css: string, vw: number, vh: number) => {
    const h = w / ratio(css);
    const contain = Math.min(w / vw, h / vh), cover = Math.max(w / vw, h / vh);
    return {
      blackSide: (w - vw * contain) / 2, blackTop: (h - vh * contain) / 2,     // per side, contained
      cropSide: (vw * cover - w) / 2, cropTop: (vh * cover - h) / 2,           // per side, covering
    };
  };
  const rows: string[] = [];
  let ok = true;
  // The camera panel's box is about 342 px wide inside its border; a narrow window makes it smaller.
  for (const w of [342, 286]) {
    for (const [vw, vh] of [[2688, 1520], [848, 480]]) {
      const own = fit(w, liveViewAspect(vw, vh), vw, vh);
      const old = fit(w, FALLBACK_ASPECT, vw, vh);
      const worst = Math.max(Math.abs(own.blackSide), Math.abs(own.blackTop), Math.abs(own.cropSide), Math.abs(own.cropTop));
      ok &&= worst < 1e-9 && old.blackSide > 0.3 && old.blackSide < 1.5 && old.blackTop === 0;
      rows.push(`${w}px ${vw}x${vh}: own shape off by ${worst.toExponential(1)} px; 16:9 left ${old.blackSide.toFixed(2)} px black a side`);
    }
  }
  check(14, "at the stream's shape nothing is black or cropped, at two widths and both streams; 16:9 left the strips seen",
    ok, rows.join("; "));
}

// ---- D8: alert times in local time --------------------------------------------------------
{
  const red = "2026-11-22T11:04:42.123456+00:00";       // the shape every stored alert has
  const late = "2026-11-21T17:30:05.000001+00:00";      // 22 Nov 01:30:05 in UTC+8
  const GB = "en-GB", UTC8 = "Etc/GMT-8";
  // ICU may put a narrow or no-break space before AM/PM; compare with plain spaces.
  const plain = (s: string) => s.replace(/[  ]/g, " ");
  const got = {
    bannerUtc8: alertTimeOfDay(red, { locale: GB, timeZone: UTC8 }),
    bannerUtc: alertTimeOfDay(red, { locale: GB, timeZone: "UTC" }),
    cardUtc8: alertDateTime(red, { locale: GB, timeZone: UTC8 }),
    cardUtc: alertDateTime(red, { locale: GB, timeZone: "UTC" }),
    midnightUtc8: alertDateTime(late, { locale: GB, timeZone: UTC8 }),
    midnightUtc: alertDateTime(late, { locale: GB, timeZone: "UTC" }),
    twelveHour: plain(alertTimeOfDay(red, { locale: "en-US", timeZone: UTC8 })),
  };
  check(15, "local time: 11:04:42 UTC is 19:04:42 in UTC+8, the date moves across midnight, UTC gives the old text without UTC",
    same(got, {
      bannerUtc8: "19:04:42", bannerUtc: "11:04:42", cardUtc8: "22/11/2026, 19:04:42", cardUtc: "22/11/2026, 11:04:42",
      midnightUtc8: "22/11/2026, 01:30:05", midnightUtc: "21/11/2026, 17:30:05", twelveHour: "07:04:42 PM",
    }) && got.bannerUtc === red.slice(11, 19),
    JSON.stringify(got));

  const bad = [alertDateTime("not a time"), alertTimeOfDay("not a time"), alertDateTime(""), alertTimeOfDay(""),
    alertDateTime(undefined), alertTimeOfDay(null), alertDateTime(1795322215300)];
  // The card's acknowledgement line before 148: new Date(iso).toLocaleString(), the raw string if unparseable.
  const ack = "2026-11-22T11:10:00.500000+00:00";
  const asBefore = alertDateTime(ack) === new Date(ack).toLocaleString();
  check(16, "unparseable shown as it is, nothing for a non-string; with no options, the acknowledgement line's old format",
    same(bad, ["not a time", "not a time", "", "", "", "", ""]) && asBefore,
    `${JSON.stringify(bad)}; default ${alertDateTime(ack)} (${asBefore ? "same as" : "NOT the same as"} toLocaleString())`);
}

// ---- Report times in local time -----------------------------------------------------------
{
  const generated = "2026-11-21T23:45:10.654321+00:00";   // a made-up report, in the stored shape
  const got = [alertDateTime(generated, { locale: "en-GB", timeZone: "Etc/GMT-8" }),
    alertDateTime(generated, { locale: "en-GB", timeZone: "UTC" })];
  check(17, "a report's generated_at in local time: 23:45:10 UTC on 21 Nov is 07:45:10 on 22 Nov in UTC+8",
    same(got, ["22/11/2026, 07:45:10", "21/11/2026, 23:45:10"]), JSON.stringify(got));

  // A source scan of what the pages render. Comments are blanked first (keeping line
  // numbers); an attribute value (title={x.timestamp}, key=..., value=...) is allowed.
  const FRONTEND = fileURLToPath(new URL("../../frontend/", import.meta.url));
  const tsxUnder = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? (e.name === "node_modules" || e.name.startsWith(".") ? [] : tsxUnder(p)) : p.endsWith(".tsx") ? [p] : [];
  });
  const blankComments = (src: string) => src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:"'`])\/\/[^\n]*/g, (m, pre) => pre + " ".repeat(m.length - pre.length));
  const TIME_FIELD = "(?:timestamp|[A-Za-z]+_at|[A-Za-z]+_arrival|calibrated_at)";
  const rawRender = new RegExp(`(^|[^=\\w$])\\{\\s*[A-Za-z_$][\\w$.?!]*\\.${TIME_FIELD}\\s*\\}`, "g");
  const rawSlice = new RegExp(`\\.${TIME_FIELD}\\??\\.(?:slice|substring|substr)\\(`, "g");
  const utcText = /\bUTC\b/g;
  const files = [...tsxUnder(join(FRONTEND, "app")), ...tsxUnder(join(FRONTEND, "components"))];
  const hits: string[] = [];
  for (const f of files) {
    const lines = blankComments(readFileSync(f, "utf8")).split("\n");
    lines.forEach((line, i) => {
      for (const [what, re] of [["raw render", rawRender], ["slice", rawSlice], ["UTC", utcText]] as const) {
        re.lastIndex = 0;
        if (re.test(line)) hits.push(`${relative(FRONTEND, f).replace(/\\/g, "/")}:${i + 1} ${what}`);
      }
    });
  }
  check(18, "no page prints a stored time as it is, slices one, or shows UTC (source scan of the .tsx files)",
    files.length > 20 && hits.length === 0, `${files.length} files scanned; ${hits.length ? `found: ${hits.join("; ")}` : "none found"}`);
}

// ---- The Alerts page's ?id= link -------------------------------------------------------------
{
  // Made-up alerts; IDs are short words, not UUIDs.
  const open = { alert_id: "alert-open", resolved: false };
  const closed = { alert_id: "alert-closed", resolved: true };
  const list = [null, open, undefined, closed, { alert_id: "alert-open-2", resolved: false }];
  const got = {
    noLink: linkedAlert(null, list, true).kind,
    emptyLink: linkedAlert("", list, true).kind,
    loading: linkedAlert("alert-open", list, false).kind,
    active: linkedAlert("alert-open", list, true),
    resolved: linkedAlert("alert-closed", list, true),
    missing: linkedAlert("alert-gone", list, true).kind,
    prefix: linkedAlert("alert", list, true).kind,
    emptyList: linkedAlert("alert-open", [], true).kind,
  };
  check(19, "the link: nothing without one, wait until loaded, then the alert on its tab, or nothing if it isn't there",
    got.noLink === "none" && got.emptyLink === "none" && got.loading === "wait"
      && got.active.kind === "select" && got.active.alert === open && got.active.tab === "active"
      && got.resolved.kind === "select" && got.resolved.alert === closed && got.resolved.tab === "resolved"
      && got.missing === "none" && got.prefix === "none" && got.emptyList === "none",
    JSON.stringify({ ...got, active: got.active.kind === "select" ? `${got.active.alert.alert_id} on ${got.active.tab}` : got.active.kind,
      resolved: got.resolved.kind === "select" ? `${got.resolved.alert.alert_id} on ${got.resolved.tab}` : got.resolved.kind }));

  const FRONTEND = fileURLToPath(new URL("../../frontend/", import.meta.url));
  const page = readFileSync(join(FRONTEND, "app/dashboard/alerts/page.tsx"), "utf8").replace(/\r\n/g, "\n");
  const store = readFileSync(join(FRONTEND, "store/dashboardStore.ts"), "utf8");
  const start = page.indexOf("export default function AlertsPage(");
  const end = start < 0 ? -1 : page.indexOf("\n}\n", start);
  const wrapper = start < 0 || end < 0 ? "" : page.slice(start, end);
  const rest = start < 0 || end < 0 ? page : page.slice(0, start) + page.slice(end);
  const ok = wrapper.includes("<Suspense") && !wrapper.includes("useSearchParams(") && rest.includes("useSearchParams(")
    && /setAlerts:\s*\(alerts\)\s*=>\s*set\(\{\s*alerts,\s*alertsLoaded:\s*true\s*\}\)/.test(store)
    && /alertsLoaded:\s*false/.test(store);
  check(20, "useSearchParams sits under the page's Suspense boundary, and the store marks the alerts loaded",
    ok, `wrapper ${wrapper ? "found" : "MISSING"}, Suspense in it: ${wrapper.includes("<Suspense")}, `
      + `useSearchParams outside it: ${rest.includes("useSearchParams(") && !wrapper.includes("useSearchParams(")}, `
      + `store flag: ${/alertsLoaded:\s*true/.test(store)}`);
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
