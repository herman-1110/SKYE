// Checks for overlapping zones on the maps, the second patch of Prompt 149: the smallest
// zone is drawn on top, the one that names a position there. The API lists zones smallest
// first (f149b_zone_overlap_inprocess.py checks that); the maps draw the list in reverse.
//
//   1  the order to draw in: the first listed is last, so on top, and the list isn't changed
//   2  the order after a save: the API's, whatever order the zones were in. One the API
//      didn't list yet stays first, and one deleted meanwhile isn't brought back
//   3  both maps draw in that order, and every save in the editor takes the API's order
//
// Run with Node, which strips the types itself (Node 23.6 or later; this PC has 24):
//   node tools/harness/f149b_zone_overlap_check.ts
// (from PowerShell on this PC: Node isn't on Git Bash's PATH). Exit 1 on a failure.
// It needs frontend/ next to tools/, as in the repo or an export of both.
import { drawOrder, inOrderOf } from "../../frontend/utils/zoneShape.ts";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const results: boolean[] = [];
function check(num: number, name: string, ok: boolean, detail = ""): void {
  results.push(ok);
  console.log(`[${ok ? "PASS" : "FAIL"}] #${num} ${name}${detail ? ` - ${detail}` : ""}`);
}
const Z = (ids: string) => [...ids].map((id) => ({ id }));
const ids = (zones: { id: string }[]) => zones.map((z) => z.id).join("");

{
  const listed = Z("smb");   // small, medium, big: as the API lists them
  check(1, "the smallest, listed first, is drawn last, so it's on top", ids(drawOrder(listed)) === "bms", ids(drawOrder(listed)));
  check(1, "the list itself isn't changed, and none is fine", ids(listed) === "smb" && drawOrder([]).length === 0);
}
{
  check(2, "after a save the zones take the API's order", ids(inOrderOf(Z("nsmb"), Z("smnb"))) === "smnb", ids(inOrderOf(Z("nsmb"), Z("smnb"))));
  check(2, "one the API didn't list yet stays first, so on top", ids(inOrderOf(Z("nbs"), Z("sb"))) === "nsb", ids(inOrderOf(Z("nbs"), Z("sb"))));
  check(2, "one deleted while the list was read isn't brought back", ids(inOrderOf(Z("bs"), Z("smb"))) === "sb", ids(inOrderOf(Z("bs"), Z("smb"))));
}
{
  const read = (p: string) => readFileSync(fileURLToPath(new URL(`../../frontend/${p}`, import.meta.url)), "utf8").replace(/\r\n/g, "\n");
  const editor = read("components/map/ZoneEditor.tsx"), map = read("components/map/FloorMap.tsx");
  check(3, "both maps draw the zones in that order", [editor, map].every((s) => /showZones && naturalSize &&( scale &&)? drawOrder\(zones\)\.map\(/.test(s)) && !/zones\.map\(\(zone\) => \{/.test(map));
  const saves = editor.split("await createZone(").length - 1, shown = editor.split(/ showSaved\((?:zone|\.\.\.saved)\)/).length - 1;
  check(3, "all three ways to save a zone in the editor show it through showSaved", saves === 3 && shown === 3 && !editor.includes("[...z, zone]"), `${saves} saves, ${shown} shown`);
  check(3, "showSaved takes the API's order", /const showSaved = [\s\S]{0,200}getZones\(buildingId, floor\.id\)\.then\(\(listed\) => setZones\(\(z\) => inOrderOf\(z, listed\)\)\)/.test(editor));
}
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
