// The dashboard map's beacon tooltip (Prompt 148, D1). Which beacons are under
// the cursor is worked out from the live positions each time they change, not
// from copies taken at the last mouse move, so with the mouse still the
// tooltip follows new fixes, drops a marker that moves away and adds one that
// moves in. Pure: no React, no Firebase and no runtime imports, so
// tools/harness/f148_dashboard_check.ts can run it under Node.

/** The fields of a position record that the hit test and the tooltip read. */
export interface HoverPosition {
  x: number;
  y: number;
  pixel_x: number | null;
  pixel_y: number | null;
  radius_m: number | null;
  is_approximate: boolean;
  heard_by?: unknown;
}

/** In the floor plan's natural pixels: the visual halo (r=12) drawn around
 *  every worker dot, so an exact fix (no circle) is easy to hover too. */
export const MIN_HIT_RADIUS_PX = 12;

/** A marker's centre in the floor plan's natural pixels: the record's own
 *  pixels when it has them, else its metres times px/m, else the corner.
 *  scale is null while the image size or the floor's px/m isn't known. */
export function markerPixel(p: HoverPosition, scale: number | null): { px: number; py: number } {
  if (p.pixel_x != null && p.pixel_y != null) return { px: p.pixel_x, py: p.pixel_y };
  if (scale) return { px: p.x * scale, py: p.y * scale };
  return { px: 0, py: 0 };
}

/** How far from its centre a marker is hovered: an approximate fix's circle,
 *  but never less than the halo. */
export function hitRadiusPx(p: HoverPosition, scale: number | null): number {
  return p.is_approximate && p.radius_m != null && scale
    ? Math.max(p.radius_m * scale, MIN_HIT_RADIUS_PX)
    : MIN_HIT_RADIUS_PX;
}

/** Every beacon whose marker or circle contains the cursor, in the order
 *  given: all of them, not just the topmost, since two beacons anchored to
 *  the same AP overlap exactly. The cursor is in the floor plan's natural
 *  pixels. The records returned are the ones passed in, so the tooltip shows
 *  their current fields. */
export function beaconsUnderCursor<P extends HoverPosition>(
  cursor: { x: number; y: number },
  positions: readonly P[],
  scale: number | null,
): P[] {
  return positions.filter((p) => {
    const { px, py } = markerPixel(p, scale);
    const r = hitRadiusPx(p, scale);
    const dx = cursor.x - px, dy = cursor.y - py;
    return dx * dx + dy * dy <= r * r;
  });
}

/** How many APs heard an approximate fix, from heard_by: "1 AP" or "2 APs".
 *  A record without a usable heard_by (one written before Prompt 136, or not
 *  a list) says "1–2 APs", the counts an approximate fix comes from. */
export function heardByLabel(heardBy: unknown): string {
  if (!Array.isArray(heardBy) || heardBy.length === 0) return "1–2 APs";
  return heardBy.length === 1 ? "1 AP" : `${heardBy.length} APs`;
}

/** The tooltip's line for an approximate fix. */
export function approximateLine(radiusM: number, heardBy: unknown): string {
  return `~approximate · ±${radiusM.toFixed(1)}m (${heardByLabel(heardBy)})`;
}
