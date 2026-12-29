// Checks for the Camera column on the Patrol Reports page (Prompt 133), from
// frontend/utils/cameraVerdict.ts, which turns the backend's verdict into words.
//
//   1  "Seen", "Not seen (8 s)" and "Not checked": the unseen seconds beside "Not seen"
//      only, and on hover for all three
//   2  every reason the backend can give has words, and an unknown one is shown as it is
//   3  a log that was never checked (old, simulated, skipped, none at all) shows a dash
//   4  another visit of the same checkpoint that wasn't seen is mentioned, once
//   5  the page has the column, one cell per row
//
// Run with Node, which strips the types itself (Node 23.6 or later; this PC has 24):
//   node tools/harness/f133_camera_column_check.ts
// (from PowerShell on this PC: Node isn't on Git Bash's PATH). Exit 1 on a failure.
// It needs frontend/ and backend/ next to tools/, as in the repo or an export of them.
import { cameraCell } from "../../frontend/utils/cameraVerdict.ts";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const results: boolean[] = [];
function check(num: number, name: string, ok: boolean, detail = ""): void {
  results.push(ok);
  console.log(`[${ok ? "PASS" : "FAIL"}] #${num} ${name}${detail ? ` - ${detail}` : ""}`);
}
const read = (p: string) => readFileSync(fileURLToPath(new URL(`../../${p}`, import.meta.url)), "utf8").replace(/\r\n/g, "\n");
const log = (over: object = {}) => ({
  log_id: "l", guard_id: "g", checkpoint_id: "AA:BB:CC:00:01:01", checkpoint_name: "AP", expected_arrival: "", actual_arrival: "2026-12-29T02:00:00+00:00",
  dwell_time_seconds: 40, min_dwell_required: 30, ble_detected: true, vigi_detected: false, compliant: true, shift_id: "", ...over,
}) as Parameters<typeof cameraCell>[1][number];
const cell = (over: object) => cameraCell(log(over), []);

const seen = cell({ camera_verdict: "seen", unseen_seconds: 4 }), not = cell({ camera_verdict: "not_seen", unseen_seconds: 42 });
const off = cell({ camera_verdict: "unknown", camera_reason: "camera_offline", unseen_seconds: 7 });
check(1, "the three verdicts in words", seen.text === "Seen" && not.text === "Not seen (42 s)" && off.text === "Not checked", `${seen.text}, ${not.text}, ${off.text}`);
const short = [8, 0, undefined].map((s) => cell({ camera_verdict: "not_seen", unseen_seconds: s }).text);
check(1, "the unseen seconds beside Not seen, also for a short visit", short.join("|") === "Not seen (8 s)|Not seen (0 s)|Not seen", short.join(", "));
check(1, "each with its own colour", new Set([seen.style, not.style, off.style]).size === 3);
check(1, "the unseen seconds are on hover", !!seen.hover?.includes("4 s") && !!not.hover?.includes("42 s") && !!off.hover?.includes("7 s"), `${off.hover}`);

const service = read("backend/services/ghost_patrol_service.py");
const reasons = [...service.matchAll(/^[A-Z_]+ = "([a-z_]+)"$/gm)].map((m) => m[1]);
const worded = reasons.filter((r) => { const h = cell({ camera_verdict: "unknown", camera_reason: r }).hover ?? ""; return h.length > 0 && !h.includes(r); });
check(2, "every reason the backend can give has words", reasons.length === 6 && worded.length === 6, reasons.join(", "));
check(2, "a reason this page doesn't know is shown as it is", !!cell({ camera_verdict: "unknown", camera_reason: "new_reason" }).hover?.includes("new_reason"));

const dash = [cameraCell(undefined, []), cell({}), cell({ actual_arrival: null }), cell({ vigi_detected: true, shift_id: "sim" })];
check(3, "a log that was never checked shows a dash and nothing on hover", dash.every((c) => c.text === "—" && !c.hover && !c.others));

const best = log({ camera_verdict: "seen" }), missed = log({ camera_verdict: "not_seen" });
const elsewhere = log({ camera_verdict: "not_seen", checkpoint_id: "AA:BB:CC:00:01:02" }), lower = log({ camera_verdict: "not_seen", checkpoint_id: "aa:bb:cc:00:01:01" });
check(4, "other visits that weren't seen are counted, at this checkpoint only", cameraCell(best, [best, missed, elsewhere]).others === "(1 other visit not seen)"
  && cameraCell(best, [best, missed, lower]).others === "(2 other visits not seen)", `${cameraCell(best, [best, missed, lower]).others}`);
check(4, "nothing is added when there are none, or the row says Not seen itself", !cameraCell(best, [best, elsewhere]).others && !cameraCell(missed, [best, missed, lower]).others);

const page = read("frontend/app/dashboard/patrol-reports/page.tsx");
check(5, "the page has the column, and as many cells as headings", page.includes(">Camera</th>") && page.includes("cameraCell(log, sortedCycleLogs)") && page.includes("{camera.text}")
  && page.split("<th className").length === page.split("<td className").length, `${page.split("<th className").length - 1} columns`);

const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
