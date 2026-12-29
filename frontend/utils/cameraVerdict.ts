import type { PatrolLogRecord } from "@/types/patrolLog";

// Did the checkpoint's camera see a person during a visit (Prompt 133)? The backend
// writes the verdict onto the visit's log; this puts it into words for the Patrol
// Reports table.

// camera_reason, as backend/services/ghost_patrol_service.py writes it
const REASON: Record<string, string> = {
  no_camera: "no camera was linked to this checkpoint",
  camera_offline: "the camera was offline",
  no_recent_alarm: "no alarm had come from the camera for 24 hours",
  human_detection_off: "human detection was switched off on the camera",
  camera_status_unknown: "the camera's status couldn't be read",
  backend_started: "the backend had only just started",
};

export interface CameraCell {
  text: string;
  style: string;
  hover?: string;
  others?: string;   // about the checkpoint's other visits in the cycle
}

/** The Camera column for the visit a row shows, out of all the cycle's logs. A dash
 *  for a log that was never checked: older, simulated, skipped, or just closed. */
export function cameraCell(log: PatrolLogRecord | undefined, cycleLogs: PatrolLogRecord[]): CameraCell {
  if (!log?.camera_verdict) return { text: "—", style: "text-s-muted" };
  const unseen = `${log.unseen_seconds ?? 0} s of the visit with no person in view`;

  // The row shows the best visit, but another one may be what raised the alert.
  const missed = cycleLogs.filter((l) => l !== log && l.camera_verdict === "not_seen"
    && l.checkpoint_id.toUpperCase() === log.checkpoint_id.toUpperCase()).length;
  const others = missed > 0 && log.camera_verdict !== "not_seen"
    ? `(${missed} other visit${missed === 1 ? "" : "s"} not seen)` : undefined;

  switch (log.camera_verdict) {
    case "seen":
      return { text: "Seen", style: "text-s-success", hover: `The camera saw a person; ${unseen}`, others };
    case "not_seen":
      // The seconds are in the table too: a few are a position that touched the
      // checkpoint, the alert's limit or more is a beacon with nobody there.
      return {
        text: log.unseen_seconds === undefined ? "Not seen" : `Not seen (${log.unseen_seconds} s)`,
        style: "text-s-danger", hover: unseen, others,
      };
    default: {
      const reason = log.camera_reason ? REASON[log.camera_reason] ?? log.camera_reason : "the reason wasn't recorded";
      return { text: "Not checked", style: "text-s-muted", hover: `Not checked: ${reason}; ${unseen}`, others };
    }
  }
}
