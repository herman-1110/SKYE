"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDashboardStore } from "@/store/dashboardStore";
import AlertList from "@/components/alerts/AlertList";
import FeedbackForm from "@/components/alerts/FeedbackForm";
import SelectDropdown from "@/components/shared/SelectDropdown";
import { deleteAlert } from "@/services/alertService";
import type { AlertRecord } from "@/types/alert";
import { filterByDate, localDateKey, type AlertOrder, type DateFilter } from "@/utils/alertOrder";
import { linkedAlert } from "@/utils/alertLink";

// The date filter's choices (Prompt 148, D2). Dates are this browser's local dates.
const DATE_CHOICES: { id: DateFilter["kind"]; label: string }[] = [
  { id: "all",   label: "All dates" },
  { id: "today", label: "Today" },
  { id: "last7", label: "Last 7 days" },
  { id: "on",    label: "On a date" },
];

// useSearchParams() must sit under a Suspense boundary for Next 15 to
// prerender this page, as on the login page.
export default function AlertsPage() {
  return (
    <Suspense fallback={null}>
      <AlertsView />
    </Suspense>
  );
}

function AlertsView() {
  const alerts = useDashboardStore((s) => s.alerts);
  const alertsLoaded = useDashboardStore((s) => s.alertsLoaded);
  const [selected, setSelected] = useState<AlertRecord | null>(null);
  const [tab, setTab] = useState<"active" | "resolved">("active");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  // Not remembered: every visit starts at all dates, newest first (D2.4)
  const [dateFilter, setDateFilter] = useState<DateFilter>({ kind: "all" });
  const [order, setOrder] = useState<AlertOrder>("newest");

  // The dashboard's Active Alerts links here as ?id=<alert_id>. Once the alerts
  // have loaded, that alert is selected, on the tab it's in. If it isn't
  // there, nothing is selected and no filter changes. Each link is acted on
  // once, so later snapshots don't take the selection back (Prompt 148).
  const linkId = useSearchParams().get("id");
  const linkHandled = useRef<string | null>(null);
  useEffect(() => {
    if (!linkId || linkHandled.current === linkId) return;
    const link = linkedAlert(linkId, Object.values(alerts) as AlertRecord[], alertsLoaded);
    if (link.kind === "wait") return;
    linkHandled.current = linkId;
    if (link.kind === "select") {
      setTab(link.tab);
      setSelected(link.alert);
    }
  }, [linkId, alerts, alertsLoaded]);

  const today = localDateKey(Date.now());
  const chooseDates = (kind: string) => {
    if (kind === "on") setDateFilter({ kind: "on", date: dateFilter.kind === "on" ? dateFilter.date : today });
    else setDateFilter({ kind: kind as Exclude<DateFilter["kind"], "on"> });
  };

  // The date filter comes first, so the tab counts follow it (D2.3)
  const alertList = filterByDate(Object.values(alerts) as AlertRecord[], dateFilter, Date.now());

  const filtered = alertList
    .filter((a) => (tab === "active" ? !a.resolved : a.resolved))
    .filter((a) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        a.alert_type?.toLowerCase().includes(q) ||
        a.zone?.toLowerCase().includes(q) ||
        a.person_id?.toLowerCase().includes(q)
      );
    });

  const activeCount   = alertList.filter((a) => !a.resolved).length;
  const resolvedCount = alertList.filter((a) =>  a.resolved).length;

  async function handleDelete(alertId: string) {
    setDeletingId(alertId);
    try {
      await deleteAlert(alertId);
      if (selected?.alert_id === alertId) setSelected(null);
    } catch (err) {
      console.error("Failed to delete alert", err);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="flex gap-4 h-[calc(100vh-5rem)] max-w-[1600px]">
      {/* Left — alert list (40%) */}
      <div className="w-[40%] flex flex-col min-w-0 gap-3">

        {/* Search */}
        <div className="relative">
          <svg
            width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-s-muted pointer-events-none"
          >
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            placeholder="Search alerts…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 rounded-lg border border-s-border bg-s-surface text-s-text text-sm placeholder:text-s-muted focus:outline-none focus:border-s-accent transition-colors"
          />
        </div>

        {/* Dates and order (Prompt 148, D2): local dates; together with the tabs, the search and the type filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <SelectDropdown<{ id: DateFilter["kind"]; label: string }>
            label="Dates"
            items={DATE_CHOICES}
            selectedId={dateFilter.kind}
            getId={(c) => c.id}
            getLabel={(c) => c.label}
            onSelect={chooseDates}
          />
          {dateFilter.kind === "on" && (
            <input
              type="date"
              aria-label="The date to show"
              value={dateFilter.date}
              max={today}
              onChange={(e) => setDateFilter({ kind: "on", date: e.target.value || today })}
              className="px-2.5 py-1 rounded-lg border border-s-border bg-s-surface text-s-text text-xs font-mono focus:outline-none focus:border-s-accent transition-colors"
            />
          )}
          <button
            onClick={() => setOrder((o) => (o === "newest" ? "oldest" : "newest"))}
            aria-label={order === "newest" ? "Newest first; show the oldest first" : "Oldest first; show the newest first"}
            className="ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-s-border bg-s-surface text-xs font-mono text-s-muted hover:text-s-text transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {order === "newest"
                ? <><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></>
                : <><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></>}
            </svg>
            {order === "newest" ? "Newest first" : "Oldest first"}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {(["active", "resolved"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full border text-xs font-mono transition-colors
                ${tab === t
                  ? "bg-s-accent text-s-base border-s-accent font-semibold"
                  : "bg-s-surface text-s-muted border-s-border hover:text-s-text"}`}
            >
              {t === "active" ? "Active" : "Resolved"}
              <span className={`px-1.5 py-0.5 rounded-full text-[10px]
                ${tab === t ? "bg-black/15" : "bg-s-elevated"}`}>
                {t === "active" ? activeCount : resolvedCount}
              </span>
            </button>
          ))}
        </div>

        {/* List */}
        <div className="flex-1 overflow-hidden">
          <AlertList
            alerts={filtered}
            selectedId={selected?.alert_id ?? null}
            onSelectAlert={setSelected}
            onDelete={handleDelete}
            deletingId={deletingId}
            order={order}
          />
        </div>
      </div>

      {/* Right — feedback panel (60%) */}
      <div className="flex-1 min-w-0">
        {selected ? (
          <FeedbackForm
            alert={selected}
            onSubmitted={() => setSelected(null)}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3">
            <svg className="text-s-muted" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
            </svg>
            <p className="text-s-text font-medium">No Alert Selected</p>
            <p className="text-s-muted text-sm">Select an alert to review and respond</p>
          </div>
        )}
      </div>
    </div>
  );
}
