// Checks for the zone shapes added with Prompt 149 (HANDOFF Open #33): a zone keeps
// the outline drawn. The pure logic in frontend/utils/zoneShape.ts, and a source check.
//
//   1  the corners as saved: every one kept, in the order drawn, to the centimetre, with
//      the box around them
//   2  the corners as fractions of the zone's box, also for a zone of no width
//   3  the name's spot: the box's centre when that's inside the outline, else a spot that
//      is inside it, away from the edges (an L, a U, a thin triangle, a bow-tie that
//      crosses itself)
//   4  the editor saves the outline, both maps draw it, and nothing still says that a zone
//      is saved as a rectangle
//   5  the name is inside however narrow the outline is (an L 0.4 m wide on a 20 m floor),
//      and inside 2000 random outlines, crossing ones included
//   6  corners all on one line are flat (a corner clicked twice and one more), and the editor
//      then keeps the corners placed and says so instead of saving; a narrow strip and a
//      bow-tie aren't flat. The corners used are the zone's own from 3 up, else it's its box
//
// Run with Node, which strips the types itself (Node 23.6 or later; this PC has 24):
//   node tools/harness/f149_zone_shape_check.ts
// (from PowerShell on this PC: Node isn't on Git Bash's PATH). Exit 1 on a failure.
// It needs frontend/ next to tools/, as in the repo or an export of both.
import { cornersOf, inBox, isFlat, labelSpot, outlineOf } from "../../frontend/utils/zoneShape.ts";
import type { Pt } from "../../frontend/utils/zoneShape.ts";
import { insideOutline } from "../../frontend/utils/wallGuides.ts";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const results: boolean[] = [];
function check(num: number, name: string, ok: boolean, detail = ""): void {
  results.push(ok);
  console.log(`[${ok ? "PASS" : "FAIL"}] #${num} ${name}${detail ? ` - ${detail}` : ""}`);
}
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const P = (...v: [number, number][]): Pt[] => v.map(([x, y]) => ({ x, y }));

// Made-up shapes, in metres.
const L = P([1, 1], [7, 1], [7, 3], [3, 3], [3, 9], [1, 9]);
const U = P([0, 0], [9, 0], [9, 6], [7, 6], [7, 1], [2, 1], [2, 6], [0, 6]);
const TRIANGLE = P([0, 0], [8, 0], [0, 1]);
const BOW_TIE = P([0, 0], [6, 6], [6, 0], [0, 6]);
const SLANTED = P([2.004, 1.006], [8.5, 2], [7.25, 6.129], [1, 5]);

{
  const s = outlineOf(SLANTED);
  check(1, "every corner is kept, in order, to the centimetre, with the box around them",
    same(s.points, P([2, 1.01], [8.5, 2], [7.25, 6.13], [1, 5])) && same([s.x_min, s.x_max, s.y_min, s.y_max], [1, 8.5, 1.01, 6.13]), JSON.stringify(s));
  check(1, "the corners drawn aren't changed", SLANTED[0].x === 2.004);
}
{
  const s = outlineOf(P([2, 2], [6, 2], [6, 10], [2, 10]));
  check(2, "a rectangle's corners are its box's corners", same(inBox(s, s.points), P([0, 0], [1, 0], [1, 1], [0, 1])));
  const flat = outlineOf(P([3, 1], [3, 4], [3, 2]));
  check(2, "a zone of no width gives finite fractions", inBox(flat, flat.points).every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
}
{
  const spot = (pts: Pt[]) => { const s = outlineOf(pts); return { at: labelSpot(s, s.points), outline: inBox(s, s.points) }; };
  const box = spot(P([2, 2], [6, 2], [6, 10], [2, 10]));
  check(3, "a rectangle's name is at its centre", same(box.at, { x: 0.5, y: 0.5 }));
  const slanted = spot(SLANTED);
  check(3, "a slanted zone's name is at the centre, which is inside", same(slanted.at, { x: 0.5, y: 0.5 }) && insideOutline(slanted.outline, slanted.at));
  for (const [name, pts] of [["an L", L], ["a U", U], ["a thin triangle", TRIANGLE], ["a bow-tie", BOW_TIE]] as [string, Pt[]][]) {
    const s = spot(pts);
    check(3, `${name}: the name is inside the outline`, insideOutline(s.outline, s.at), JSON.stringify(s.at));
  }
  check(3, "the L's name is well inside its arms, not on an edge", (() => {
    const { x, y } = spot(L).at;   // the L is 6 x 8 m with arms 2 m wide, so the most room is 1 m (a little more at the corner)
    const m = { x: 1 + x * 6, y: 1 + y * 8 };
    return (m.x >= 1.9 && m.x <= 6.1 && Math.abs(m.y - 2) < 0.35) || (m.y >= 1.9 && m.y <= 8.1 && Math.abs(m.x - 2) < 0.35);
  })(), JSON.stringify(spot(L).at));
  check(3, "the L's centre is outside it, so its name moved", !insideOutline(spot(L).outline, { x: 0.5, y: 0.5 }) && !same(spot(L).at, { x: 0.5, y: 0.5 }));
}
{
  const read = (p: string) => readFileSync(fileURLToPath(new URL(`../../frontend/${p}`, import.meta.url)), "utf8");
  const editor = read("components/map/ZoneEditor.tsx"), map = read("components/map/FloorMap.tsx"), draft = read("components/map/PolygonDraft.tsx");
  check(4, "the right-click hands the corners to outlineOf, and saving sends them",
    editor.includes("setPendingMetres(outlineOf(pts))") && /createZone\(buildingId, floor\.id, \{[^}]*\.\.\.pendingMetres \}\)/.test(editor));
  check(4, "both maps draw a zone's own corners", [editor, map].every((s) => s.includes("const corners = cornersOf(zone);") && s.includes("<ZoneShape box={zone} points={corners}")));
  check(4, "nothing says a zone is saved as a rectangle", ![editor, map, draft].some((s) => /saved as the (dashed )?rectangle/i.test(s)));
}
{
  const at = (pts: Pt[]) => { const s = outlineOf(pts); return insideOutline(inBox(s, s.points), labelSpot(s, s.points)); };
  check(5, "a corridor 0.4 m wide round two sides of a 20 m floor: the name is inside", at(P([0, 0], [20, 0], [20, 0.4], [0.4, 0.4], [0.4, 20], [0, 20])));
  let seed = 149;   // the same outlines every run
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let out = 0;
  for (let k = 0; k < 2000; k++) if (!at(Array.from({ length: 3 + Math.floor(rnd() * 8) }, () => ({ x: rnd() * 20, y: rnd() * 15 })))) out++;
  check(5, "2000 random outlines, crossing ones included: every name is inside", out === 0, `${out} outside`);
}
{
  const flat = { "a corner clicked twice and one more": P([2, 2], [2, 2], [6, 5]), "one corner three times": P([2, 2], [2, 2], [2, 2]), "three on a slant": P([1, 1], [3, 2], [5, 3]), "a double-click 4 cm apart": P([2, 2], [2, 2.04], [6, 5]) };
  for (const [name, pts] of Object.entries(flat)) check(6, `${name}: flat`, isFlat(outlineOf(pts).points));
  check(6, "a 10 cm strip, a bow-tie, an L and a thin triangle aren't flat", ![P([0, 0], [0.1, 0], [0.1, 8], [0, 8]), BOW_TIE, L, TRIANGLE].some((p) => isFlat(p)));
  check(6, "a zone's own corners from 3 up; with none, or fewer, it's its box",
    cornersOf({ points: L }) === L && [undefined, null, [], P([1, 1]), P([1, 1], [2, 2])].every((points) => cornersOf({ points }) === null));
  const editor = readFileSync(fileURLToPath(new URL("../../frontend/components/map/ZoneEditor.tsx", import.meta.url)), "utf8").replace(/\r\n/g, "\n");
  const click = editor.slice(editor.indexOf("const handleRightClick"), editor.indexOf("const handleMouseMove"));
  const guard = click.indexOf("isFlat(outlineOf(polyPts).points)");
  check(6, "the editor checks for a flat outline and returns before it closes the drawing, so the corners stay",
    guard > 0 && guard < click.indexOf("return;", guard) && click.indexOf("return;", guard) < click.indexOf("draft.close()"));
}
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
