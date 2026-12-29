"""What the patrol tracker publishes about real visits (Prompt 133): which
checkpoint each guard is inside right now, and each real visit it closes.

The tracker writes here under positioning_service.pipeline_lock and knows
nothing about who reads it; the reader (ghost_patrol_service) takes copies and
never takes that lock. This lock is held only for a few list operations, never
across a database or network call, so neither side can hold up the other.

A visit's spans are the time the beacon was there by exact positions. The
tracker keeps a visit open while a beacon is silent or only approximate, until
the next exact position, so its dwell can include time nobody knows about: a
gap between two exact positions counts only up to MAX_GAP_S.

Per process and in memory, like the tracker's own state.
"""
import threading
from collections import deque
from dataclasses import dataclass, field, replace
from typing import Deque, Dict, List, Optional, Tuple

from config.settings import settings
from models.ap import AccessPoint
from models.patrol_log import PatrolLogRecord
from utils.timestamp_utils import parse_iso

# The dashboard keeps showing an exact position for the hold, and the next one
# can come a few seconds later.
MAX_GAP_S = settings.POSITION_EXACT_HOLD_SECONDS + 5.0
MAX_VISITS = 500    # open, and closed but not read yet


@dataclass
class PatrolVisit:
    guard_id: str
    cycle_id: str
    cycle_started_at: float     # unix s
    cycle_max_s: float          # the longest the cycle can last while positions arrive
    ap_id: str
    ap_mac: str
    ap_name: str
    entered_at: str             # ISO 8601, the log's actual_arrival
    spans: List[Tuple[float, float]] = field(default_factory=list)  # unix s
    log_id: Optional[str] = None        # set when the visit is closed and its log saved
    departed_at: Optional[str] = None   # ISO 8601

    @property
    def visit_id(self) -> str:
        return f"{self.cycle_id}|{self.ap_id}|{self.entered_at}"


class PatrolVisitFeed:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        # cycle_id -> the visit in progress. A cycle belongs to one guard on one floor.
        self._open: Dict[str, PatrolVisit] = {}
        self._closed: Deque[PatrolVisit] = deque(maxlen=MAX_VISITS)

    def inside(self, guard_id: str, cycle_id: str, cycle_started_at: str, cycle_max_s: float,
               ap: AccessPoint, entered_at: str, now: str) -> None:
        """An exact position put the guard inside this checkpoint at `now`."""
        t = parse_iso(now).timestamp()
        with self._lock:
            visit = self._open.get(cycle_id)
            if visit is None or visit.entered_at != entered_at or visit.ap_id != ap.id:
                while len(self._open) >= MAX_VISITS:
                    self._open.pop(next(iter(self._open)))
                visit = self._open[cycle_id] = PatrolVisit(
                    guard_id=guard_id, cycle_id=cycle_id,
                    cycle_started_at=parse_iso(cycle_started_at).timestamp(), cycle_max_s=cycle_max_s,
                    ap_id=ap.id, ap_mac=ap.mac, ap_name=ap.name, entered_at=entered_at,
                )
            if visit.spans and t - visit.spans[-1][1] <= MAX_GAP_S:
                visit.spans[-1] = (visit.spans[-1][0], t)
            else:
                visit.spans.append((t, t))

    def closed(self, record: PatrolLogRecord, departed_at: str) -> None:
        """The tracker closed a real visit and saved its log."""
        with self._lock:
            visit = self._open.pop(record.cycle_id, None)
            # Not the same visit: the floor's route changed during it, so the
            # log names another AP. Nothing to say about that one.
            if visit is None or visit.ap_mac != record.checkpoint_id or visit.entered_at != record.actual_arrival:
                return
            visit.log_id, visit.departed_at = record.log_id, departed_at
            self._closed.append(visit)

    def read(self) -> Tuple[List[PatrolVisit], List[PatrolVisit]]:
        """(copies of the visits in progress, the visits closed since the last read)."""
        with self._lock:
            closed = list(self._closed)
            self._closed.clear()
            return [replace(v, spans=list(v.spans)) for v in self._open.values()], closed


patrol_visit_feed = PatrolVisitFeed()
