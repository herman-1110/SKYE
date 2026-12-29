// A zone's outline as drawn (Prompt 149): its corners in metres, with the box
// around them. Zones without corners (AI zones, and those saved before) are the
// box. The backend's ZoneRecord.contains() tests a position the same way.
// Pure, with no imports, so tools/harness/f149_zone_shape_check.ts can run it
// under Node as it is.

export interface Pt { x: number; y: number }
export interface Box { x_min: number; x_max: number; y_min: number; y_max: number }

const cm = (v: number) => Math.round(v * 100) / 100;

/** The corners as saved, to the centimetre, with the box around them. */
export function outlineOf(corners: Pt[]): Box & { points: Pt[] } {
  const points = corners.map((p) => ({ x: cm(p.x), y: cm(p.y) }));
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return { x_min: Math.min(...xs), x_max: Math.max(...xs), y_min: Math.min(...ys), y_max: Math.max(...ys), points };
}

/** A zone's corners when it has an outline, or null when it is its box (no
 *  corners, or too few to be an outline), as ZoneRecord.contains() has it. */
export function cornersOf(zone: { points?: Pt[] | null }): Pt[] | null {
  return zone.points && zone.points.length >= 3 ? zone.points : null;
}

/** True when every corner is within 5 cm of one line (a corner clicked twice, a
 *  pixel apart, and one more): nothing to stand in, or to see. The API refuses these. */
export function isFlat(points: Pt[]): boolean {
  const a = points[0];
  const from = (p: Pt) => Math.hypot(p.x - a.x, p.y - a.y);
  const b = points.reduce((far, p) => (from(p) > from(far) ? p : far), a);
  const length = from(b);
  return length === 0 || points.every((p) => Math.abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) < 0.05 * length);
}

/** The order to draw zones in. The API lists them smallest first, and the first
 *  that holds a position names it (smallest_first() in backend/models/zone.py).
 *  Drawn last, the smallest is on top, so the map shows the zone that's named. */
export function drawOrder<T>(zones: T[]): T[] {
  return [...zones].reverse();
}

/** The zones shown, in the order the API lists them. One it didn't list yet (just
 *  saved) stays first; one it lists that isn't shown (just deleted) stays out. */
export function inOrderOf<T extends { id: string }>(shown: T[], listed: { id: string }[]): T[] {
  const at = new Map(listed.map((z, k) => [z.id, k]));
  return [...shown].sort((a, b) => (at.get(a.id) ?? -1) - (at.get(b.id) ?? -1));
}

/** The corners as fractions of the zone's own box. */
export function inBox(box: Box, points: Pt[]): Pt[] {
  const w = box.x_max - box.x_min || 1;
  const h = box.y_max - box.y_min || 1;
  return points.map((p) => ({ x: (p.x - box.x_min) / w, y: (p.y - box.y_min) / h }));
}

/** Where the outline crosses a level line, left to right. By the even-odd
 *  rule the inside is from the 1st to the 2nd, the 3rd to the 4th, and so on. */
function crossings(points: Pt[], y: number): number[] {
  const xs: number[] = [];
  points.forEach((b, k) => {
    const a = points[(k + points.length - 1) % points.length];
    if ((a.y > y) !== (b.y > y)) xs.push((b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x);
  });
  return xs.sort((p, q) => p - q);
}

/** Metres from a point to the outline's nearest edge. */
function toEdge(points: Pt[], x: number, y: number): number {
  return Math.min(...points.map((b, k) => {
    const a = points[(k + points.length - 1) % points.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(a.x + t * dx - x, a.y + t * dy - y);
  }));
}

/** Where the zone's name goes, as fractions of its box: the box's centre when
 *  that's inside the outline, else the roomiest of the spots halfway across it
 *  (the centre of an L or a U can be outside). The rows looked at are 39 down
 *  the box and one between each two corner heights, so an outline with an
 *  inside always has one, however narrow it is. */
export function labelSpot(box: Box, points: Pt[]): Pt {
  const w = box.x_max - box.x_min, h = box.y_max - box.y_min;
  const cx = box.x_min + w / 2;
  if (crossings(points, box.y_min + h / 2).filter((x) => x > cx).length % 2 === 1) return { x: 0.5, y: 0.5 };
  const heights = [...new Set(points.map((p) => p.y))].sort((p, q) => p - q);
  const rows = [
    ...Array.from({ length: 39 }, (_, j) => box.y_min + h * (j + 1) / 40),
    ...heights.slice(1).map((y, k) => (y + heights[k]) / 2),
  ];
  let best: Pt = { x: 0.5, y: 0.5 };
  let room = 0;
  for (const y of rows) {
    const xs = crossings(points, y);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x = (xs[k] + xs[k + 1]) / 2;
      const d = toEdge(points, x, y);
      if (d > room + 1e-9) { room = d; best = { x: (x - box.x_min) / (w || 1), y: (y - box.y_min) / (h || 1) }; }
    }
  }
  return best;
}
