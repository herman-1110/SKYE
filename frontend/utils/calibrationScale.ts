// The calibration's keep-or-recompute decision (Prompt 148, D5).
//
// The distance box shows metres to the centimetre. Before, saving recomputed
// px/m from whatever the box showed, so on a short line the 1 cm rounding of
// a suggested distance moved px/m although nothing was changed (37.18 became
// 37.09 on a 67 px line). Now the tool remembers what it filled the box with
// (the baseline) and the exact distance behind it. Saving with the baseline's
// two points and its distance keeps the floor's px/m exactly and stores the
// exact distance. A moved point or an edited distance recomputes px/m, as
// before. Pure: no React, no Firebase and no runtime imports.

/** A point on the floor plan, as fractions (0-1) of the image. */
export interface CalPoint { px: number; py: number }

/** What the tool filled the distance box with, and what it stands for. */
export interface DistanceBaseline {
  a: CalPoint;
  b: CalPoint;
  /** What the box showed. */
  text: string;
  /** The exact distance it stands for, in metres. */
  distanceM: number;
  /** The floor's px/m it goes with. */
  scale: number;
}

/** Metres to the centimetre, as the box has always shown a suggestion. */
export function distanceText(m: number): string {
  return String(Math.round(m * 100) / 100);
}

/** After A and B are placed on a floor with a scale (no stored points, or
 *  after Reset Points): the distance that scale gives for A-B, exact, shown
 *  to the centimetre. */
export function suggestedBaseline(a: CalPoint, b: CalPoint, pixelDistance: number, scale: number): DistanceBaseline {
  const distanceM = pixelDistance / scale;
  return { a, b, text: distanceText(distanceM), distanceM, scale };
}

/** Recalibrate on a floor with a stored calibration: its points and distance,
 *  with the floor's px/m. */
export function storedBaseline(a: CalPoint, b: CalPoint, distanceM: number, scale: number): DistanceBaseline {
  return { a, b, text: distanceText(distanceM), distanceM, scale };
}

const samePoint = (p: CalPoint, q: CalPoint): boolean => p.px === q.px && p.py === q.py;

export interface CalibrationSave {
  /** The px/m to save. */
  scale: number;
  /** The distance to store with the points, in metres. */
  distanceM: number;
  /** True when the floor's px/m is kept as it is. */
  kept: boolean;
}

/** What Save sends, or null when nothing can be saved yet (no line, or the
 *  box doesn't hold a distance above 0). Kept when the points are the
 *  baseline's and the box holds the baseline's distance (as a number: "1.810"
 *  is "1.81"). Otherwise px/m is the pixel distance over the typed distance,
 *  rounded to 0.01, as before. */
export function calibrationToSave(
  a: CalPoint,
  b: CalPoint,
  boxText: string,
  pixelDistance: number,
  baseline: DistanceBaseline | null,
): CalibrationSave | null {
  const typed = parseFloat(boxText);
  if (!(typed > 0) || !Number.isFinite(typed) || !(pixelDistance > 0)) return null;
  if (baseline && baseline.scale > 0 && samePoint(a, baseline.a) && samePoint(b, baseline.b)
      && typed === parseFloat(baseline.text)) {
    return { scale: baseline.scale, distanceM: baseline.distanceM, kept: true };
  }
  return { scale: Math.round((pixelDistance / typed) * 100) / 100, distanceM: typed, kept: false };
}
