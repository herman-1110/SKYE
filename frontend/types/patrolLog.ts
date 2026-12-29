export interface PatrolLogRecord {
  log_id: string;
  guard_id: string;
  checkpoint_id: string;
  checkpoint_name: string;
  expected_arrival: string;       // ISO 8601
  actual_arrival: string | null;  // ISO 8601; null if guard missed checkpoint
  dwell_time_seconds: number;
  min_dwell_required: number;
  ble_detected: boolean;
  vigi_detected: boolean;
  compliant: boolean;
  shift_id: string;
  cycle_id?: string;  // absent on logs predating the real-time tracker (Prompt 110)
  // True only for a checkpoint the time-boxed window closed before reaching
  // (Prompt 122) — never a violation. Absent (falsy) on every log written
  // before Prompt 122, which is exactly right: those render under the old
  // wrap-model semantics unchanged, since the field didn't exist yet.
  not_in_window?: boolean;
  // Prompt 133: added once a real visit has been checked against the checkpoint's
  // camera (backend/services/ghost_patrol_service.py). Absent on older, simulated
  // and skipped logs, and for about 15 s after a visit ends.
  camera_verdict?: "seen" | "not_seen" | "unknown";
  camera_reason?: string;          // why, with "unknown" - see utils/cameraVerdict.ts
  unseen_seconds?: number;         // time at the checkpoint with no person in view
  human_events_in_window?: number;
  camera_keys?: string[];
  departed_at?: string;            // ISO 8601
}
