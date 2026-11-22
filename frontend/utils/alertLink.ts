// The Alerts page's ?id= link (Prompt 148): the dashboard's Active Alerts
// opens /dashboard/alerts?id=<alert_id>. Once the alerts have loaded, the page
// selects that alert, on the tab it's in. If it isn't there, nothing is
// selected and no filter changes. Pure: no React, no Firebase and no runtime
// imports.

export type AlertTab = "active" | "resolved";

export type LinkedAlert<A> =
  | { kind: "wait" }                          // the alerts haven't loaded yet
  | { kind: "none" }                          // no link, or no such alert
  | { kind: "select"; alert: A; tab: AlertTab };

interface Linkable { alert_id?: unknown; resolved?: unknown }

/** What the link asks for. id is the ?id= value (null without one); loaded is
 *  whether the alerts' first snapshot has arrived. Entries that aren't
 *  objects are skipped. */
export function linkedAlert<A extends Linkable>(
  id: string | null | undefined,
  alerts: readonly (A | null | undefined)[],
  loaded: boolean,
): LinkedAlert<A> {
  if (!id) return { kind: "none" };
  if (!loaded) return { kind: "wait" };
  const alert = alerts.find((a): a is A => !!a && typeof a === "object" && a.alert_id === id);
  if (!alert) return { kind: "none" };
  return { kind: "select", alert, tab: alert.resolved ? "resolved" : "active" };
}
