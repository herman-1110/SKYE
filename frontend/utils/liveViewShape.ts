// The camera live view's box (Prompt 148, D7). Both streams are a little
// narrower than 16:9 (2688×1520 and 848×480 on the camera measured in
// October), so a 16:9 box with the video contained showed a pixel or two of
// black at each side. Once the video reports its size the box takes the
// stream's own shape, and the video fills it (object-cover), which then crops
// nothing, so the camera's own timestamp in the picture stays whole. Until the
// size is known the box stays 16:9. Pure: no React and no runtime imports.

/** The box's shape before the video's size is known. */
export const FALLBACK_ASPECT = "16 / 9";

/** The CSS aspect-ratio for the video's box: the stream's own width and
 *  height once both are known (positive, finite numbers), else 16:9. */
export function liveViewAspect(width: unknown, height: unknown): string {
  const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
  return ok(width) && ok(height) ? `${width} / ${height}` : FALLBACK_ASPECT;
}
