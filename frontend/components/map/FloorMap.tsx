"use client";
import { useState, useEffect, useRef, useMemo, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { PositionRecord } from "@/types/position";
import type { FloorRecord } from "@/types/floor";
import { useZones } from "@/hooks/useZones";
import { apStatus, useAPHeartbeats } from "@/hooks/useAPHeartbeats";
import { cctvStatus, useCCTVHeartbeats } from "@/hooks/useCCTVHeartbeats";
import { useDashboardStore } from "@/store/dashboardStore";
import WorkerMarker from "./WorkerMarker";
import ZoneShape from "./ZoneShape";
import PatrolRouteOverlay from "./PatrolRouteOverlay";
import CameraPanel from "./CameraPanel";
import CameraCone from "./CameraCone";
import ApIcon, { apStatusColor } from "./ApIcon";
import { CctvMarker, cctvStatusColor } from "./CctvIcon";
import { subscribeToAPs, subscribeToCCTVs, type APRecord, type CCTVRecord } from "@/services/floorService";
import { approximateLine, beaconsUnderCursor, markerPixel } from "@/utils/workerHover";
import { cornersOf, drawOrder } from "@/utils/zoneShape";

interface Props {
  positions: PositionRecord[];
  buildingId: string | null;
  activeFloor: FloorRecord | null;
}


const WORKER_TYPE_LABEL: Record<string, string> = {
  guard:    "Guard",
  worker:   "Worker",
  forklift: "Forklift",
};

const WORKER_TYPE_COLOUR: Record<string, string> = {
  guard:    "var(--success)",
  worker:   "var(--info)",
  forklift: "var(--warning)",
};

// A live marker refreshes every ~2s (EMIT_MIN_INTERVAL_S 1.8 + 2s ingest buffer).
// 12s ≈ 6 missed cycles — confidently gone without flickering on a couple of
// dropped AP POSTs. Tune here after watching the demo.
const STALE_POSITION_MS = 12_000;

function WorkerInfoBlock({ position }: { position: PositionRecord }) {
  const displayName = position.label || position.person_id;
  const typeLabel   = WORKER_TYPE_LABEL[position.person_type] ?? position.person_type;
  const fill        = WORKER_TYPE_COLOUR[position.person_type] ?? "var(--text-secondary)";

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: fill, flexShrink: 0, display: "inline-block" }} />
        <span style={{ fontWeight: 600, fontSize: 13, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 120 }}>
          {displayName}
        </span>
        <span style={{ flexShrink: 0, padding: "1px 7px", borderRadius: 99, fontSize: 10, fontFamily: "IBM Plex Mono, monospace", background: "var(--bg-surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", marginLeft: "auto" }}>
          {typeLabel}
        </span>
      </div>
      {position.zone && (
        <div style={{ fontSize: 11, fontFamily: "IBM Plex Mono, monospace", color: "var(--text-secondary)", marginBottom: 2 }}>
          {position.zone}
        </div>
      )}
      <div style={{ fontSize: 10, fontFamily: "IBM Plex Mono, monospace", color: "var(--text-secondary)", opacity: 0.7 }}>
        {position.x.toFixed(1)}m, {position.y.toFixed(1)}m
      </div>
      {/* How many APs heard it, from heard_by (Prompt 148, D1.5) */}
      {position.is_approximate && position.radius_m != null && (
        <div style={{ fontSize: 10, fontFamily: "IBM Plex Mono, monospace", color: "var(--text-secondary)", opacity: 0.7 }}>
          {approximateLine(position.radius_m, position.heard_by)}
        </div>
      )}
    </div>
  );
}

// Renders one block per beacon under the cursor — plural because overlapping
// circles (most commonly: multiple beacons anchored to the same single AP)
// can mean more than one beacon is "here" at once. See hoveredWorkers.
function WorkerTooltip({ positions, x, y }: { positions: PositionRecord[]; x: number; y: number }) {
  return (
    <div
      style={{
        position: "fixed",
        left: x + 14,
        top: y - 48,
        zIndex: 9999,
        pointerEvents: "none",
        background: "var(--bg-elevated)",
        border: "1px solid var(--border)",
        borderRadius: "10px",
        padding: "8px 12px",
        minWidth: 160,
        boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
        fontFamily: "IBM Plex Sans, sans-serif",
      }}
    >
      {positions.map((position, i) => (
        <div
          key={position.beacon_mac}
          style={i > 0 ? { marginTop: 8, paddingTop: 8, borderTop: "1px solid var(--border)" } : undefined}
        >
          <WorkerInfoBlock position={position} />
        </div>
      ))}
    </div>
  );
}

export default function FloorMap({ positions, buildingId, activeFloor }: Props) {
  // Zone-overlay toggle lives in the Zustand store so the user's choice survives
  // navigating away to /dashboard/alerts and back (the dashboard layout's
  // key={pathname} on <main> forces this component to remount on every route change).
  const showZones = useDashboardStore((s) => s.showZones);
  const toggleShowZones = useDashboardStore((s) => s.toggleShowZones);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [outerSize, setOuterSize] = useState({ w: 0, h: 0 });

  const [hoveredZone, setHoveredZone] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const [aps, setAps] = useState<APRecord[]>([]);
  const [cctvs, setCctvs] = useState<CCTVRecord[]>([]);
  const [hoveredMarker, setHoveredMarker] = useState<{ label: string; x: number; y: number } | null>(null);
  // Camera whose panel is open (Prompt 131): clicking a camera marker opens it.
  const [openCameraId, setOpenCameraId] = useState<string | null>(null);
  // The cursor's last position over the map: x/y in the floor plan's natural
  // pixels for the hit test, clientX/clientY for the tooltip. Only the cursor
  // is kept; which beacons are under it is worked out from the live positions
  // (hoveredWorkers below), so the tooltip follows new fixes with the mouse
  // still (Prompt 148, D1).
  const [cursor, setCursor] = useState<{ x: number; y: number; clientX: number; clientY: number } | null>(null);

  const outerRef = useRef<HTMLDivElement>(null);
  const workerSvgRef = useRef<SVGSVGElement>(null);
  const { zones } = useZones(buildingId, activeFloor?.id ?? null);
  const { heartbeats: apHeartbeats, loaded: apHeartbeatsLoaded } = useAPHeartbeats();
  const { heartbeats: cctvHeartbeats, loaded: cctvHeartbeatsLoaded } = useCCTVHeartbeats();
  const scale = activeFloor?.scale_pixels_per_meter ?? null;
  const hasFloor = !!activeFloor;

  // outerRef's div is only rendered once there's a floor (see the early return
  // below), so start observing when the first one arrives, not at mount.
  useEffect(() => {
    if (!outerRef.current) return;
    const obs = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setOuterSize({ w: width, h: height });
    });
    obs.observe(outerRef.current);
    return () => obs.disconnect();
  }, [hasFloor]);

  useEffect(() => {
    if (!buildingId || !activeFloor) { setAps([]); setCctvs([]); return; }
    const unsubAPs = subscribeToAPs(buildingId, activeFloor.id, setAps);
    const unsubCCTVs = subscribeToCCTVs(buildingId, activeFloor.id, setCctvs);
    return () => { unsubAPs(); unsubCCTVs(); };
  }, [buildingId, activeFloor?.id]);

  // With w-full h-auto on the image the container height equals the image height,
  // so imageRect will always be {x:0, y:0, w, h}. The calculation stays for
  // correctness in case layout constraints ever cause letterboxing.
  const imageRect = useMemo(() => {
    if (!naturalSize || !outerSize.w || !outerSize.h) return null;
    const containerRatio = outerSize.w / outerSize.h;
    const imageRatio = naturalSize.w / naturalSize.h;
    let w: number, h: number, x: number, y: number;
    if (containerRatio > imageRatio) {
      h = outerSize.h; w = h * imageRatio;
      x = (outerSize.w - w) / 2; y = 0;
    } else {
      w = outerSize.w; h = w / imageRatio;
      x = 0; y = (outerSize.h - h) / 2;
    }
    return { x, y, w, h };
  }, [naturalSize, outerSize]);

  // Drop markers whose backend timestamp has gone stale — a departed beacon's
  // last /positions record otherwise lingers on the map forever (nothing deletes
  // the RTDB node). Compared against the freshest marker in the batch, not
  // browser-now, so client/server clock skew doesn't drop live markers.
  const livePositions = useMemo(() => {
    if (positions.length === 0) return positions;

    const times = positions.map((p) => {
      const t = Date.parse(p.timestamp);
      return Number.isNaN(t) ? Infinity : t;   // malformed → treat as fresh, never hide
    });
    const freshest = Math.max(...times);

    // All-stale backstop: if even the freshest marker is older than the window
    // relative to the wall clock, everyone has left — clear them all. This is the
    // ONLY place browser-now is used.
    if (freshest !== Infinity && Date.now() - freshest > STALE_POSITION_MS) {
      return [];
    }

    return positions.filter((_, i) => freshest - times[i] <= STALE_POSITION_MS);
  }, [positions]);

  // Every beacon whose marker or circle contains the cursor, not just one,
  // worked out again whenever the live positions or the cursor change
  // (Prompt 148, D1): with the mouse still, the tooltip's radius and other
  // fields follow new fixes, a marker that moves away drops out and one that
  // moves in is added. Computed in JS rather than via per-marker DOM hover,
  // because the DOM delivers a mouse event to one topmost element only; two
  // overlapping beacons (both anchored to the same AP, say) would hide one another.
  const hoveredWorkers = useMemo(
    () => (cursor && naturalSize ? beaconsUnderCursor(cursor, livePositions, scale) : []),
    [cursor, naturalSize, livePositions, scale],
  );

  const toPct = (metres: number, axis: "x" | "y"): number => {
    if (!naturalSize || !scale) return 0;
    return ((metres * scale) / (axis === "x" ? naturalSize.w : naturalSize.h)) * 100;
  };

  const toPixel = (p: PositionRecord): { px: number; py: number } => markerPixel(p, naturalSize ? scale : null);

  // Attached on the outer container (not the worker <svg>, which is
  // pointer-events:none) so it reliably fires no matter what's visually on
  // top at that pixel — a zone, an AP icon, or empty floor plan. It keeps
  // only where the cursor is; hoveredWorkers does the rest.
  const handleMapMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!workerSvgRef.current || !naturalSize) { setCursor(null); return; }
    const rect = workerSvgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) { setCursor(null); return; }

    setCursor({
      x: ((e.clientX - rect.left) / rect.width) * naturalSize.w,
      y: ((e.clientY - rect.top) / rect.height) * naturalSize.h,
      clientX: e.clientX,
      clientY: e.clientY,
    });
  };

  if (!activeFloor) {
    return (
      <div className="flex items-center justify-center h-64 rounded-xl bg-s-surface border border-s-border text-s-muted">
        <p className="text-sm">No active floor plan</p>
      </div>
    );
  }

  return (
    <>
    <div
      ref={outerRef}
      className="relative w-full rounded-xl overflow-hidden border border-s-border bg-s-elevated shadow-sm"
      onMouseMove={handleMapMouseMove}
      onMouseLeave={() => setCursor(null)}
    >
      {/* Image — h-auto so the card height matches the floor plan aspect ratio exactly */}
      <img
        src={activeFloor.url}
        alt={activeFloor.name}
        className="w-full h-auto block"
        onLoad={(e) => {
          const img = e.currentTarget;
          setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
        }}
      />

      {/* Zone toggle — pinned to the outer card corner, always visible */}
      <div className="absolute top-2 right-2 z-20 flex items-center gap-1.5">
        {zones.length > 0 && (
          <button
            onClick={(e) => { e.stopPropagation(); toggleShowZones(); }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-mono text-[10px] tracking-widest transition-colors"
            style={{ backgroundColor: showZones ? "rgba(245,158,11,0.15)" : "rgba(0,0,0,0.45)", color: showZones ? "#f59e0b" : "rgba(255,255,255,0.7)" }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" overflow="visible" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {showZones
                ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>
                : <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></>}
            </svg>
            ZONES
          </button>
        )}
      </div>

      {/* All data overlays — positioned within the exact image area */}
      {imageRect && (
        <div
          className="absolute pointer-events-none"
          style={{ left: imageRect.x, top: imageRect.y, width: imageRect.w, height: imageRect.h }}
        >
          {/* Zone overlays, the smallest on top: the one that names a position there */}
          {showZones && naturalSize && scale && drawOrder(zones).map((zone) => {
            const box: CSSProperties = {
              position: "absolute",
              left: `${toPct(zone.x_min, "x")}%`,
              top: `${toPct(zone.y_min, "y")}%`,
              width: `${toPct(zone.x_max - zone.x_min, "x")}%`,
              height: `${toPct(zone.y_max - zone.y_min, "y")}%`,
            };
            const hover = {
              onMouseEnter: (e: React.MouseEvent) => { setHoveredZone(`${zone.name}${zone.is_high_risk ? " ⚠" : ""}`); setTooltipPos({ x: e.clientX, y: e.clientY }); },
              onMouseMove: (e: React.MouseEvent) => setTooltipPos({ x: e.clientX, y: e.clientY }),
              onMouseLeave: () => setHoveredZone(null),
            };
            // As drawn (Prompt 149); a zone without corners is its box.
            const corners = cornersOf(zone);
            return corners
              ? <div key={zone.id} style={{ ...box, pointerEvents: "none" }}><ZoneShape box={zone} points={corners} fill={zone.color} {...hover} /></div>
              : <div key={zone.id} style={{ ...box, backgroundColor: zone.color, pointerEvents: "auto", cursor: "default" }} {...hover} />;
          })}

          {/* AP markers, coloured by status (Prompt 142, D2) */}
          {aps.map((ap) => {
            const status = apStatus(apHeartbeats, apHeartbeatsLoaded, ap.mac);
            const label = `${ap.name} — ${ap.mac} — ${status}`;
            return (
              <div
                key={ap.id}
                className="absolute"
                style={{ left: `${ap.x_pct * 100}%`, top: `${ap.y_pct * 100}%`, transform: "translate(-50%, -50%)", pointerEvents: "auto", zIndex: 10 }}
                onMouseEnter={(e) => setHoveredMarker({ label, x: e.clientX, y: e.clientY })}
                onMouseMove={(e) => setHoveredMarker({ label, x: e.clientX, y: e.clientY })}
                onMouseLeave={() => setHoveredMarker(null)}
              >
                <ApIcon size={22} style={{ color: apStatusColor(status) }} />
              </div>
            );
          })}

          {/* Which way each camera faces (Prompt 143, D2.4): a translucent cone under its marker,
              always about three markers long on screen. It shows a direction, not coverage. */}
          {cctvs.map((cctv) => {
            if (cctv.facing_deg == null) return null;
            const status = cctvStatus(cctvHeartbeats, cctvHeartbeatsLoaded, (cctv.device_mac ?? cctv.mac)?.toUpperCase());
            return (
              <CameraCone key={`cone-${cctv.id}`} xPct={cctv.x_pct} yPct={cctv.y_pct} facingDeg={cctv.facing_deg}
                fovDeg={cctv.fov_deg} color={cctvStatusColor(status)} />
            );
          })}

          {/* CCTV markers, coloured by status like the APs (Prompt 142, D2) — click opens the camera panel (Prompt 131) */}
          {cctvs.map((cctv) => {
            const mac = (cctv.device_mac ?? cctv.mac)?.toUpperCase();
            const status = cctvStatus(cctvHeartbeats, cctvHeartbeatsLoaded, mac);
            const label = mac ? `${cctv.name} — ${mac} — ${status}` : cctv.name;
            return (
              <div
                key={cctv.id}
                className="absolute"
                style={{ left: `${cctv.x_pct * 100}%`, top: `${cctv.y_pct * 100}%`, transform: "translate(-50%, -50%)", pointerEvents: "auto", zIndex: 10, cursor: "pointer" }}
                onMouseEnter={(e) => setHoveredMarker({ label, x: e.clientX, y: e.clientY })}
                onMouseMove={(e) => setHoveredMarker({ label, x: e.clientX, y: e.clientY })}
                onMouseLeave={() => setHoveredMarker(null)}
                onClick={(e) => { e.stopPropagation(); setHoveredMarker(null); setOpenCameraId(cctv.id); }}
                role="button"
                aria-label={`Open camera ${cctv.name}, ${status}`}
              >
                <CctvMarker color={cctvStatusColor(status)} />
              </div>
            );
          })}

          {/* Patrol route line only — the full tracking overlay (checkpoint
              state, live-position marker, guard/cycle selection) was removed
              from the dashboard; it stays on the patrol report page. */}
          {activeFloor.patrol_enabled && (activeFloor.patrol_route?.length ?? 0) > 0 && (
            <PatrolRouteOverlay
              aps={aps}
              route={activeFloor.patrol_route ?? []}
              logs={[]}
              positions={[]}
              naturalSize={naturalSize}
              scale={scale}
              proximityRadiusM={activeFloor.patrol_proximity_radius_m ?? 1.0}
              lineOnly
            />
          )}

          {/* Worker markers — purely visual; hover is computed in hoveredWorkers */}
          <svg
            ref={workerSvgRef}
            viewBox={naturalSize ? `0 0 ${naturalSize.w} ${naturalSize.h}` : "0 0 1 1"}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
            aria-label="Worker positions overlay"
          >
            {naturalSize && livePositions.map((p) => {
              const { px, py } = toPixel(p);
              return (
                <WorkerMarker
                  key={p.beacon_mac}
                  position={p}
                  px={px}
                  py={py}
                  scale={scale}
                />
              );
            })}
          </svg>

          {/* Calibration warning */}
          {!activeFloor.scale_pixels_per_meter && (
            <div className="absolute bottom-0 inset-x-0 flex items-center gap-2 px-4 py-2.5 bg-s-elevated/95 border-t border-s-border backdrop-blur-sm" style={{ pointerEvents: "auto" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" overflow="visible" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-s-accent shrink-0">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <p className="font-mono text-[10px] text-s-muted tracking-wide">
                Floor plan not calibrated — worker positions may be inaccurate. Set scale in the <span className="text-s-text">Floor Plans</span> tab.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Zone tooltip */}
      {hoveredZone && typeof document !== "undefined" && createPortal(
        <div style={{ position: "fixed", left: tooltipPos.x + 12, top: tooltipPos.y - 8, background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)", padding: "4px 10px", borderRadius: "6px", fontSize: "12px", pointerEvents: "none", zIndex: 9999, fontFamily: "IBM Plex Mono, monospace", whiteSpace: "nowrap" }}>
          {hoveredZone}
        </div>,
        document.body
      )}

      {/* Marker tooltip */}
      {hoveredMarker && typeof document !== "undefined" && createPortal(
        <div style={{ position: "fixed", left: hoveredMarker.x + 12, top: hoveredMarker.y - 8, background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)", padding: "4px 10px", borderRadius: "6px", fontSize: "12px", pointerEvents: "none", zIndex: 9999, fontFamily: "IBM Plex Mono, monospace", whiteSpace: "nowrap" }}>
          {hoveredMarker.label}
        </div>,
        document.body
      )}

      {/* Worker tooltip — one block per beacon under the cursor */}
      {cursor && hoveredWorkers.length > 0 && typeof document !== "undefined" && createPortal(
        <WorkerTooltip positions={hoveredWorkers} x={cursor.clientX} y={cursor.clientY} />,
        document.body
      )}
    </div>

    {/* Camera panel — status, recent events, live-video slot. Rendered outside
        the map container: React events bubble out of portals to their React
        parent, and the map's own mouse handlers mustn't see the panel's. */}
    {(() => {
      const cam = openCameraId ? cctvs.find((c) => c.id === openCameraId) : undefined;
      if (!cam || !buildingId) return null;
      const mac = (cam.device_mac ?? cam.mac)?.toUpperCase();
      return (
        <CameraPanel
          buildingId={buildingId}
          cctv={cam}
          aps={aps}
          heartbeat={mac ? cctvHeartbeats[mac] : undefined}
          status={cctvStatus(cctvHeartbeats, cctvHeartbeatsLoaded, mac)}
          onClose={() => setOpenCameraId(null)}
        />
      );
    })()}
    </>
  );
}
