// The dashboard's chosen building and floor, kept in this browser's
// localStorage so they survive a route change (the dashboard layout remounts
// the page on every one) and a reload (Prompt 148, D4). Every storage access
// is wrapped, like skye-theme and the wall guides: where storage is blocked or
// full, the dashboard behaves as it did before, choosing afresh. Pure: no
// React, no Firebase and no runtime imports.

/** The localStorage key. */
export const DASHBOARD_FLOOR_KEY = "skye-dashboard-floor";

export interface RememberedFloor { buildingId: string; floorId: string | null }

/** The two calls used, so a check can pass a fake store (or one that throws). */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** The stored value, or null for none or anything malformed. A bad floor ID
 *  keeps the building and drops the floor. */
export function parseRememberedFloor(raw: string | null | undefined): RememberedFloor | null {
  if (!raw) return null;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const { buildingId, floorId } = v as { buildingId?: unknown; floorId?: unknown };
  if (typeof buildingId !== "string" || !buildingId) return null;
  return { buildingId, floorId: typeof floorId === "string" && floorId ? floorId : null };
}

export function serialiseRememberedFloor(v: RememberedFloor): string {
  return JSON.stringify({ buildingId: v.buildingId, floorId: v.floorId });
}

/** Reads the choice. store is a function, because reading window.localStorage
 *  itself throws where storage is blocked. Never throws. */
export function readRememberedFloor(store: () => KeyValueStore | null | undefined): RememberedFloor | null {
  try { return parseRememberedFloor(store()?.getItem(DASHBOARD_FLOOR_KEY)); } catch { return null; }
}

/** Keeps the choice, or silently doesn't. Never throws. */
export function writeRememberedFloor(store: () => KeyValueStore | null | undefined, v: RememberedFloor): void {
  try { store()?.setItem(DASHBOARD_FLOOR_KEY, serialiseRememberedFloor(v)); } catch { /* not kept */ }
}

/** The building (and chosen floor) the dashboard starts on, once the
 *  buildings are known: the remembered building while it's in the list, with
 *  its remembered floor; else, as before, the first building with an active
 *  floor, or the first building if none has one (floor not chosen). undefined
 *  while that first-active answer is still coming (firstActive undefined) or
 *  the list is empty. */
export function startingChoice(
  remembered: RememberedFloor | null,
  buildingIds: readonly string[],
  firstActive: string | null | undefined,
): RememberedFloor | undefined {
  if (buildingIds.length === 0) return undefined;
  if (remembered && buildingIds.includes(remembered.buildingId)) return remembered;
  if (firstActive === undefined) return undefined;
  return { buildingId: firstActive ?? buildingIds[0], floorId: null };
}

/** The floor shown: the chosen one while it's an active floor of the
 *  building, else the building's first active floor, as before. */
export function shownFloor<F extends { id: string }>(activeFloors: readonly F[], chosenId: string | null): F | null {
  return activeFloors.find((f) => f.id === chosenId) ?? activeFloors[0] ?? null;
}
