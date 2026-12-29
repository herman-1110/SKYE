"use client";
import type { MouseEventHandler } from "react";
import { inBox, type Box, type Pt } from "@/utils/zoneShape";

/** A zone's outline as drawn, filling its parent, which must be the zone's own
 *  box. Only the shape itself takes the mouse, not the rest of the box. */
export default function ZoneShape({ box, points, fill, stroke, strokeWidth = 1, dashed = false, interactive = true, onMouseEnter, onMouseMove, onMouseLeave }: {
  box: Box;
  points: Pt[];
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  dashed?: boolean;
  interactive?: boolean;
  onMouseEnter?: MouseEventHandler;
  onMouseMove?: MouseEventHandler;
  onMouseLeave?: MouseEventHandler;
}) {
  return (
    <svg viewBox="0 0 1 1" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }}>
      <polygon
        points={inBox(box, points).map((p) => `${p.x},${p.y}`).join(" ")}
        fill={fill}
        fillRule="evenodd"
        stroke={stroke ?? "none"}
        strokeWidth={strokeWidth}
        strokeDasharray={dashed ? "6 4" : undefined}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        style={{ pointerEvents: interactive ? "auto" : "none" }}
        onMouseEnter={onMouseEnter}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
      />
    </svg>
  );
}
