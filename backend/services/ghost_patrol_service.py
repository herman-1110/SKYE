"""Ghost Patrol (Prompt 133): a guard's beacon is at a checkpoint, but the camera
linked to it sees no person. docs/vigi-integration-design.md §7 has the plan
this grew from and what changed.

Every TICK_S a background loop reads the visits the patrol tracker publishes
(patrol_visit_feed) and the cameras' PEOPLE events (camera_detection_buffer).
It never takes positioning_service.pipeline_lock, and the tracker never calls it.

Unseen time: the beacon is at the checkpoint, and no linked camera sent a
PEOPLE event within GHOST_PATROL_PAD_S before or after. MOTION alone isn't a
person. A second is judged once the pad after it and LATE_S for a slow push
have passed, also while the visit is still open.

The alert: one guard's unseen time at one checkpoint, added up over one cycle,
reaches GHOST_PATROL_UNSEEN_S. At most one per guard, checkpoint and cycle.

Time counts as unseen only while every linked camera can be trusted:
  - it's online, by the dashboard's 10 s rule;
  - an alarm from it was accepted in the last 24 h, as in the camera panel;
  - its human detection isn't known to be off;
  - this process was already running and has all its events since.
Otherwise the answer is "unknown", and unknown never alerts. A PEOPLE event is
believed whatever the camera's state.

When a visit has closed and all of it is judged, the verdict goes onto its
patrol log (see _verdict).

State is per process and in memory: under more than one worker each would judge
its own part of the visits (same caveat as patrol_tracker_service).
"""
import asyncio
import logging
import math
import time
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Set, Tuple

from config.settings import settings
from models.cctv import CCTV
from models.patrol_log import PatrolLogRecord
from repositories.alert_repository import alert_repository
from repositories.cctv_repository import cctv_repository
from repositories.patrol_log_repository import patrol_log_repository
from services.camera_detection_buffer import detection_buffer
from services.cctv_service import cctv_service
from services.patrol_visit_feed import MAX_GAP_S, PatrolVisit, patrol_visit_feed
from services.safety_service import safety_service
from utils.timestamp_utils import parse_iso

log = logging.getLogger(__name__)

TICK_S = 5.0
LATE_S = 5.0                    # a push lands within about 3 s of the event (2644 of them, 19 Nov to 28 Dec)
ONLINE_S = 10.0                 # ONLINE_THRESHOLD_MS in frontend/hooks/useCCTVHeartbeats.ts
ALARM_RECENT_S = 24 * 3600.0    # ALARM_RECENT_S in frontend/components/map/CameraPanel.tsx
SAMPLE_GAP_S = 15.0             # a camera nobody checked for this long wasn't watched
# A beacon that's at a checkpoint this soon after the start was probably there before it.
JUST_STARTED_S = 60.0
WRITE_TRIES = 12
KEEP_TOTALS_S = 24 * 3600.0
_LOG_EVERY_S = 600.0

# Why a visit couldn't be checked: camera_reason on the patrol log. The Patrol
# Reports page puts them into words (frontend/utils/cameraVerdict.ts).
NO_CAMERA = "no_camera"
OFFLINE = "camera_offline"
NO_ALARM = "no_recent_alarm"
DETECTION_OFF = "human_detection_off"
STATUS_UNKNOWN = "camera_status_unknown"
JUST_STARTED = "backend_started"


@dataclass
class _Camera:
    """How long a linked camera has been trustworthy without a break."""
    since: Optional[float] = None   # unix s; None while it isn't
    why: str = NO_CAMERA            # why not now, or why not before `since`
    sampled: float = 0.0


@dataclass
class _Progress:
    """What's been judged of one visit."""
    judged_to: float
    counted_to: float
    unseen: float = 0.0
    events: int = 0
    reason: Optional[str] = None    # why some of it couldn't be checked
    keys: Set[str] = field(default_factory=set)
    tries: int = 0


@dataclass
class _Total:
    """One guard at one checkpoint in one cycle."""
    unseen: float = 0.0
    alerted: bool = False
    look_first: bool = False        # look in /alerts before raising
    touched: float = 0.0


def _unix(iso: str) -> float:
    return parse_iso(iso).timestamp()


def _covered(events: List[float], pad: float, a: float, b: float) -> float:
    """How much of [a, b] is within pad of an event. events in order."""
    total, to = 0.0, a
    for t in events:
        lo, hi = max(t - pad, to), min(t + pad, b)
        if hi > lo:
            total += hi - lo
            to = hi
    return total


class GhostPatrolService:
    def __init__(self) -> None:
        self._cameras: Dict[Tuple[str, str], _Camera] = {}     # (camera id, checkpoint AP id)
        self._pending: List[PatrolVisit] = []                  # closed, not all judged or not written yet
        self._progress: Dict[str, _Progress] = {}              # visit_id
        self._totals: Dict[Tuple[str, str], _Total] = {}       # (cycle_id, AP id)
        self._last_logged: Dict[str, float] = {}

    def _log_limited(self, key: str, level: int, msg: str, *args, **kwargs) -> None:
        now = time.monotonic()
        last = self._last_logged.get(key)
        if last is not None and now - last < _LOG_EVERY_S:
            return
        self._last_logged[key] = now
        log.log(level, msg, *args, **kwargs)

    # ── can the cameras be trusted? ──────────────────────────────────────────
    @staticmethod
    def _trouble(heartbeat: Optional[dict], now: float) -> Optional[str]:
        hb = heartbeat or {}
        seen, alarm = hb.get("last_seen"), hb.get("last_event_at")
        if not isinstance(seen, (int, float)) or now - seen >= ONLINE_S:
            return OFFLINE
        if hb.get("alarm_config") == "mismatch":
            return DETECTION_OFF
        if not isinstance(alarm, (int, float)) or now - alarm >= ALARM_RECENT_S:
            return NO_ALARM
        return None

    def _sample(self, now: float) -> Optional[Dict[str, List[CCTV]]]:
        """Check every camera linked to a checkpoint. -> {AP id: its cameras},
        or None if they couldn't be read. Runs on every tick, visit or not, so
        a visit's first seconds already have a history."""
        try:
            linked = [c for c in cctv_service.all_cameras() if c.checkpoint_ap_id]
        except Exception:
            self._log_limited("cameras", logging.WARNING, "[GHOST] couldn't read the cameras", exc_info=True)
            for state in self._cameras.values():
                state.since, state.why = None, STATUS_UNKNOWN
            return None
        by_ap: Dict[str, List[CCTV]] = {}
        beats: Dict[str, Optional[dict]] = {}
        states: Dict[Tuple[str, str], _Camera] = {}
        for cam in linked:
            by_ap.setdefault(cam.checkpoint_ap_id, []).append(cam)
            why = None
            try:
                if cam.device_mac and cam.device_mac not in beats:
                    beats[cam.device_mac] = cctv_repository.get_heartbeat(cam.device_mac)
                why = self._trouble(beats.get(cam.device_mac), now)
            except Exception:
                self._log_limited("heartbeat", logging.WARNING, "[GHOST] couldn't read a camera's status", exc_info=True)
                why = STATUS_UNKNOWN
            key = (cam.id, cam.checkpoint_ap_id)
            state = self._cameras.get(key)
            if state is None:       # linked just now, or this process just started
                started = _unix(detection_buffer.process_started_at)
                state = _Camera(why=JUST_STARTED if now - started < JUST_STARTED_S else NO_CAMERA)
            elif state.since is not None and now - state.sampled > SAMPLE_GAP_S:
                state.since, state.why = None, STATUS_UNKNOWN
            if why is not None:
                state.since, state.why = None, why
            elif state.since is None:
                state.since = now
            state.sampled = now
            states[key] = state
        self._cameras = states
        return by_ap

    def _trusted_from(self, visit: PatrolVisit, cameras: Optional[List[CCTV]]) -> Tuple[float, str]:
        """(from when this visit's time can count as unseen, why not before).
        Infinity while it can't at all."""
        started = _unix(detection_buffer.process_started_at)
        if _unix(visit.entered_at) < started + JUST_STARTED_S:
            return math.inf, JUST_STARTED
        if cameras is None:
            return math.inf, STATUS_UNKNOWN
        if not cameras:
            return math.inf, NO_CAMERA
        latest, why = started, JUST_STARTED
        for cam in cameras:
            state = self._cameras[(cam.id, cam.checkpoint_ap_id)]
            if state.since is None:
                return math.inf, state.why
            since = max(state.since, detection_buffer.complete_since(cam.camera_key))
            if since > latest:
                latest, why = since, state.why
        # A person just before then may have been missed, so the pad counts too.
        return latest + settings.GHOST_PATROL_PAD_S, why

    # ── judging ──────────────────────────────────────────────────────────────
    @staticmethod
    def _people(keys: List[str], after: float, until: float) -> List[float]:
        return sorted(t for k in keys for t in detection_buffer.people_between(k, after, until))

    def _judge(self, visit: PatrolVisit, cameras: Optional[List[CCTV]], now: float) -> _Progress:
        """Judge what can be judged by now, and add it to the cycle's total."""
        pad = settings.GHOST_PATROL_PAD_S
        entered = _unix(visit.entered_at)
        p = self._progress.setdefault(visit.visit_id, _Progress(judged_to=entered, counted_to=entered - pad))
        keys = [c.camera_key for c in cameras or [] if c.camera_key]
        p.keys.update(keys)

        # The next exact position can still stretch the last span over MAX_GAP_S.
        horizon = now - max(LATE_S + pad, MAX_GAP_S)
        until = horizon if visit.departed_at is None else min(now - LATE_S, _unix(visit.departed_at) + pad)
        if until > p.counted_to:
            # Only events around the time the beacon was there: a person who passes
            # while it's silent, with the visit still open, says nothing about it.
            p.events += sum(any(a - pad <= t <= b + pad for a, b in visit.spans)
                            for t in self._people(keys, p.counted_to, until))
            p.counted_to = until

        trusted_from, why = self._trusted_from(visit, cameras)
        unseen = 0.0
        for a, b in visit.spans:
            a, b = max(a, p.judged_to), min(b, horizon)
            if b < a:
                continue
            if a < trusted_from:
                p.reason = p.reason or why
                a = trusted_from
            if b > a:
                unseen += (b - a) - _covered(self._people(keys, a - pad, b + pad), pad, a, b)
        p.judged_to = max(p.judged_to, horizon)
        p.unseen = round(p.unseen + unseen, 3)

        key = (visit.cycle_id, visit.ap_id)
        total = self._totals.get(key)
        if total is None:
            total = self._totals[key] = _Total(look_first=self._cycle_from_before(visit))
        total.unseen = round(total.unseen + unseen, 3)
        total.touched = now
        return p

    # ── the alert ────────────────────────────────────────────────────────────
    @staticmethod
    def _cycle_from_before(visit: PatrolVisit) -> bool:
        """The tracker started this cycle as the process came up, so it may be
        the rest of one an earlier process already raised an alert for."""
        return visit.cycle_started_at < _unix(detection_buffer.process_started_at) + JUST_STARTED_S

    def _already_raised(self, visit: PatrolVisit) -> bool:
        since = visit.cycle_started_at - (visit.cycle_max_s if self._cycle_from_before(visit) else 0.0)
        for a in (alert_repository.get_all() or {}).values():
            if (isinstance(a, dict) and a.get("alert_type") == "ghost_patrol"
                    and a.get("person_id") == visit.guard_id and a.get("zone") == visit.ap_name):
                try:
                    if _unix(a.get("timestamp")) >= since:
                        return True
                except (TypeError, ValueError):
                    continue
        return False

    def _alert_if_due(self, visit: PatrolVisit) -> None:
        total = self._totals[(visit.cycle_id, visit.ap_id)]
        if total.alerted or total.unseen < settings.GHOST_PATROL_UNSEEN_S:
            return
        if total.look_first and self._already_raised(visit):
            total.alerted = True
            log.info("[GHOST] %s at %s: already raised for this cycle, not raised again", visit.guard_id, visit.ap_name)
            return
        total.look_first = True     # if the save fails, it may still have landed: look before trying again
        safety_service.verify_multimodal(
            # Only what the alert is made from; this record is never saved.
            PatrolLogRecord(
                log_id=visit.log_id or "", guard_id=visit.guard_id, checkpoint_id=visit.ap_mac,
                checkpoint_name=visit.ap_name, expected_arrival=visit.entered_at, actual_arrival=visit.entered_at,
                dwell_time_seconds=0, min_dwell_required=settings.MIN_DWELL_SECONDS, ble_detected=True,
                vigi_detected=False, compliant=False, shift_id="", cycle_id=visit.cycle_id,
            ),
            ble_detected=True, vigi_detected=False,
        )
        total.alerted = True
        log.info("[GHOST] %s at %s: ghost patrol raised, %.0f s without a person in view this cycle",
                 visit.guard_id, visit.ap_name, total.unseen)

    # ── the verdict on the patrol log ────────────────────────────────────────
    @staticmethod
    def _verdict(p: _Progress) -> str:
        if p.unseen >= settings.GHOST_PATROL_UNSEEN_S:
            return "not_seen"
        if p.events:
            return "seen"
        return "unknown" if p.reason else "not_seen"

    def _write(self, visit: PatrolVisit, p: _Progress) -> None:
        verdict = self._verdict(p)
        values = {
            "camera_verdict": verdict,
            "unseen_seconds": int(p.unseen),
            "human_events_in_window": p.events,
            "camera_keys": sorted(p.keys),
            "departed_at": visit.departed_at,
        }
        if verdict == "unknown":
            values["camera_reason"] = p.reason
        if verdict == "seen":
            values["vigi_detected"] = True
        patrol_log_repository.update_fields(visit.log_id, values)
        log.info("[GHOST] %s at %s from %s: %s%s, %d people events, %d s unseen", visit.guard_id, visit.ap_name,
                 visit.entered_at[11:19], verdict, f" ({p.reason})" if verdict == "unknown" else "",
                 p.events, int(p.unseen))

    # ── the loop ─────────────────────────────────────────────────────────────
    def evaluate_once(self) -> None:
        if not settings.GHOST_PATROL_ENABLED:
            return
        now = time.time()
        open_visits, closed = patrol_visit_feed.read()
        self._pending = (self._pending + closed)[-500:]
        by_ap = self._sample(now)

        done = []
        for visit in self._pending + open_visits:
            try:
                p = self._judge(visit, None if by_ap is None else by_ap.get(visit.ap_id, []), now)
                self._alert_if_due(visit)
                if visit.departed_at is not None and p.judged_to >= _unix(visit.departed_at):
                    done.append((visit, p))
            except Exception:
                self._log_limited("judge", logging.ERROR, "[GHOST] a visit couldn't be judged, will retry", exc_info=True)

        # Last, so that a slow write can't hold up an alert.
        for visit, p in done:
            try:
                self._write(visit, p)
            except Exception:
                p.tries += 1
                if p.tries < WRITE_TRIES:
                    continue
                log.warning("[GHOST] gave up writing the verdict of log %s", visit.log_id, exc_info=True)
            self._pending = [v for v in self._pending if v is not visit]

        live = {v.visit_id for v in self._pending + open_visits}
        self._progress = {k: p for k, p in self._progress.items() if k in live}
        self._totals = {k: t for k, t in self._totals.items() if now - t.touched < KEEP_TOTALS_S}

    async def loop(self) -> None:
        while True:
            try:
                await asyncio.sleep(TICK_S)
                await asyncio.to_thread(self.evaluate_once)
            except asyncio.CancelledError:
                raise
            except Exception:
                self._log_limited("loop", logging.ERROR, "[GHOST] the check failed, will retry", exc_info=True)


ghost_patrol_service = GhostPatrolService()
