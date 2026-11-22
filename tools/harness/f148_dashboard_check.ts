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

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
