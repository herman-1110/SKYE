"""In-process checks for Prompt 133, Ghost Patrol: a guard's beacon is at a
checkpoint, but the camera linked to it sees no person.

On a fake clock. Positions go through the real safety_service.run_all_checks()
every 2 s, camera alarms through the real vigi_service.handle_alarm(), and
ghost_patrol_service.evaluate_once() runs every 5 s, as its loop does. The
defaults: 30 s either side of a PEOPLE event, an alert at 30 s unseen, 5 s for
late pushes. The seeded floor (T128 Level), checkpoint 1 at AP1, checkpoint 2
at AP3, one camera linked to AP1.

   1  40 s with a person in view: "seen", no alert
   2  60 s with no events: one alert 65 to 72 s after arriving, in the shape the
      events simulation's alert has, and "not_seen" on the log
   3  planted: a person for the first 5 s, then nobody: one alert while the
      visit is still open, then "not_seen"
   4  MOTION only: as 2
   5  three visits of 12 s with no events in one cycle: one alert, at the third
   6  two visits of 10 s with no events: no alert
   7  a beacon left for three cycles: one alert in each, three in all
   8  "unknown" with its reason and no alert: no camera linked, camera offline,
      no alarm for 24 h, human detection off, its status can't be read, the
      backend started mid-visit, the camera dropping out after 20 s
   9  two linked cameras: a person on one only is "seen"; nobody on one and the
      other offline is "unknown"
  10  GHOST_PATROL_ENABLED=false: no alert, and the log has only its old fields
  11  the publishing raises: the log is saved, the tracker counts no failure,
      and man-down still fires
  12  never judged: a worker, an approximate position, a skipped checkpoint, a
      log a simulator saved
  13  events handed over 4 s late aren't counted as unseen; without the 5 s
      wait they would be
  14  a restart mid-cycle: the time before it doesn't count; an alert raised
      before it isn't raised again for the same cycle, though the beacon leaves
      and comes back; the next cycle raises its own
  15  a beacon that goes silent at the checkpoint: the silence isn't counted,
      though the tracker's dwell includes it, and a person who passes in it doesn't
      make the visit "seen"
  16  /alerts or the log can't be written at first: one alert, and the verdict
      is written later
  18  the default lets a person stand still through 55 s without an event: "seen",
      0 s unseen, no alert; with 10 s it would be 35 s and an alert
  17  the check runs while another thread holds the pipeline lock; the app starts
      its loop, unless it's switched off
   0  the fakes: nothing unimplemented, no tripwire

On the base without Prompt 133 nothing is judged: every check that expects an
alert or a verdict fails; those that expect none pass.

usage (Git Bash, repo root):
  "$py" -B tools/harness/f133_ghost_patrol_inprocess.py --backend-dir "$exp/backend"

No server, no port, no network; the real backend/.env is never read.
"""
import argparse
import json
import os
import sys
import time
from datetime import datetime, timedelta, timezone

sys.dont_write_bytecode = True
HARNESS = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HARNESS)
import harness_common as C  # noqa: E402

START = datetime(2026, 12, 29, 2, 0, 0, tzinfo=timezone.utc).timestamp()
CAM = {"id": "cam-1", "mac": "AA:BB:CC:00:09:01", "ip": "192.0.2.11"}
CAM2 = {"id": "cam-2", "mac": "AA:BB:CC:00:09:02", "ip": "192.0.2.12"}
AP1, AP3 = C.AP_BY_INDEX[1], C.AP_BY_INDEX[3]
HERE, AWAY = (AP1["x_m"] + 0.3, AP1["y_m"]), (AP1["x_m"] + 5.0, AP1["y_m"] + 1.0)
OLD_FIELDS = {"log_id", "guard_id", "checkpoint_id", "checkpoint_name", "expected_arrival", "actual_arrival", "dwell_time_seconds",
              "min_dwell_required", "ble_detected", "vigi_detected", "compliant", "shift_id", "cycle_id", "not_in_window"}
results = []


def check(num, name, ok, detail=""):
    results.append({"check": num, "name": name, "ok": bool(ok), "detail": detail})
    print(f"[{'PASS' if ok else 'FAIL'}] #{num} {name}" + (f" - {detail}" if detail else ""), flush=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--backend-dir", required=True)
    args = ap.parse_args()
    backend_dir = os.path.abspath(args.backend_dir)
    if os.path.isdir(os.path.join(backend_dir, "venv")) or os.path.exists(os.path.join(backend_dir, "serviceAccountKey.json")):
        print("refusing: --backend-dir must be a git-archive export, never the live backend/")
        return 2
    run_dir = C.prepare_run_dir(os.path.join(C.RUNS_DIR, "f133_ghost_patrol_inprocess"))
    for k in list(os.environ):
        if k.startswith(("VIGI_", "OMADA_", "FIREBASE_", "GEMINI_", "LLM_", "HARNESS_", "GO2RTC_", "MAN_DOWN_",
                         "PATROL_", "GHOST_", "POSITION_", "MIN_DWELL")):
            del os.environ[k]
    os.environ.update({
        "FIREBASE_KEY_PATH": "./harness-fake-service-account.json",
        "FIREBASE_RTDB_URL": "https://harness-fake-f133-default-rtdb.firebaseio.com",
        "GEMINI_API_KEY": "harness-fake-gemini-key",
        "OMADA_ACCESS_TOKEN": "harness-fake-omada-token",
        "LLM_MODEL_NAME": "harness-fake-model",
        "VIGI_DISCOVERY_INTERVAL_S": "0",
        "GO2RTC_CONFIG_PATH": os.path.join(run_dir, "go2rtc.yaml"),
        "HARNESS_SEED_STALE": "0",
    })
    sys.path.insert(0, backend_dir)
    os.chdir(backend_dir)
    import harness_fakes
    harness_fakes.install_tripwire(run_dir)
    store = harness_fakes.install_fakes(run_dir)
    import harness_seed
    harness_seed.seed(store)

    # The fake clock, in place before the services import utcnow_iso.
    clock = {"t": START}
    real_time = time.time
    import utils.timestamp_utils as tu
    tu.utcnow_iso = lambda: datetime.fromtimestamp(clock["t"], timezone.utc).isoformat()
    time.time = lambda: clock["t"]

    from firebase_admin import db, firestore
    import services.patrol_tracker_service as pt
    import services.safety_service as ss
    from config.settings import settings
    from models.cctv import CCTV
    from models.patrol_log import PatrolLogRecord
    from models.position import PositionRecord
    from models.safety_settings import SafetySettings
    from repositories.alert_repository import alert_repository
    from repositories.cctv_repository import cctv_repository
    from repositories.patrol_log_repository import patrol_log_repository
    from services.camera_detection_buffer import detection_buffer
    from services.cctv_service import cctv_service
    from services.vigi_service import vigi_service
    try:
        import services.ghost_patrol_service as gp
        import services.patrol_visit_feed as pf
    except ImportError:
        gp = pf = None

    svc = ss.safety_service
    fs = firestore.client()
    floor_ref = fs.collection("buildings").document(C.BUILDING_ID).collection("floors").document(C.FLOOR_ID)
    guard = C.BEACONS["0001"]["person_id"]
    minutes = {"man_down": 600}
    svc._get_settings = lambda: SafetySettings(man_down_minutes=minutes["man_down"], collision_distance_m=2.0)
    online = {}      # camera MAC -> True while its port answers

    def setting(name, value):
        object.__setattr__(settings, name, value)

    def restart():
        """What a backend restart loses: every piece of in-memory state."""
        pt.patrol_tracker_service.__init__()
        detection_buffer.__init__()
        detection_buffer.mark_process_start()
        if gp:
            pf.patrol_visit_feed.__init__()
            gp.ghost_patrol_service.__init__()

    def link(cam, ap_id):
        cctv_repository.save(C.BUILDING_ID, C.FLOOR_ID, CCTV(
            id=cam["id"], floor_id=C.FLOOR_ID, building_id=C.BUILDING_ID, name=cam["id"], x_pct=0.1, y_pct=0.1, created_at="",
            mac=cam["mac"], device_mac=cam["mac"], ip=cam["ip"], checkpoint_ap_id=ap_id, timezone="UTC+08:00"))
        cctv_service.invalidate()

    def beat(cam, **values):
        cctv_repository.update_heartbeat(cam["mac"], values)

    def alarm(cam, kind="PEOPLE", received=None):
        at = received or clock["t"]
        stamp = (datetime.fromtimestamp(at, timezone.utc) + timedelta(hours=8)).strftime("%Y-%m-%d %H:%M:%S")
        body = {"ip": cam["ip"], "mac": cam["mac"].replace(":", "-").lower(), "protocol": "HTTP", "device_name": "T128 camera",
                "event_list": [{"camera": "1", "dateTime": stamp, "event_type": kind, "extra_text": []}]}
        out = vigi_service.handle_alarm(json.dumps(body).encode(), "application/json", cam["ip"], datetime.fromtimestamp(at, timezone.utc))
        assert out == "accepted", out

    def tick(at, who=guard, kind="guard", approximate=False):
        """One second. at: where the beacon is, None for no report."""
        clock["t"] += 1
        s = int(clock["t"])
        if at is not None and s % 2 == 0:
            svc.run_all_checks(PositionRecord(
                beacon_mac=who, person_id=who, person_type=kind, x=at[0], y=at[1], zone="Z", timestamp=tu.utcnow_iso(),
                is_approximate=approximate, floor_id=C.FLOOR_ID, building_id=C.BUILDING_ID))
        if s % 5 == 0:
            for mac, up in online.items():
                if up:
                    cctv_repository.update_heartbeat(mac, {"last_seen": s})
            if gp:
                gp.ghost_patrol_service.evaluate_once()

    def stay(seconds, at, people=None, cam=CAM, event="PEOPLE", **kw):
        """people(second) -> True when the camera sends an event."""
        for n in range(1, seconds + 1):
            if people and people(n):
                alarm(cam, event)
            tick(at, **kw)

    def ghosts():
        return sorted((a for a in (alert_repository.get_all() or {}).values() if a["alert_type"] == "ghost_patrol"), key=lambda a: a["timestamp"])

    def logs(real=True):
        out = [d.to_dict() for d in fs.collection("patrol_logs").stream()]
        return sorted((x for x in out if not real or x["actual_arrival"]), key=lambda x: x["expected_arrival"])

    def after(alert, t0):
        return round(datetime.fromisoformat(alert["timestamp"]).timestamp() - t0)

    def fresh(interval=10, route=(AP1,), cams=(CAM,)):
        """A quiet floor: patrol on, the cameras linked and trusted for a while, the guard away."""
        db.reference("/alerts").delete()
        db.reference("/cctv_heartbeats").delete()
        for d in list(fs.collection("patrol_logs").stream()):
            fs.collection("patrol_logs").document(d.id).delete()
        for c in (CAM, CAM2):
            floor_ref.collection("cctvs").document(c["id"]).delete()
        cctv_service.invalidate()
        floor_ref.update({"patrol_enabled": True, "patrol_route": [a["id"] for a in route], "patrol_interval_minutes": interval})
        clock["t"] = float(int(clock["t"] / 10) * 10 + 5000)
        restart()
        online.clear()
        for c in cams:
            link(c, AP1["id"])
            online[c["mac"]] = True
            beat(c, last_seen=int(clock["t"]), last_event_at=int(clock["t"]) - 600)
        stay(80, AWAY)

    every3 = lambda n: n % 3 == 0

    # 1
    fresh()
    stay(40, HERE, every3)
    stay(50, AWAY)
    x = logs()
    one = x[0] if x else {}
    check(1, "40 s with a person in view: seen, no alert", one.get("camera_verdict") == "seen" and one.get("vigi_detected") is True
          and one.get("unseen_seconds") == 0 and not ghosts(), f"{len(x)} visit(s): {one.get('camera_verdict')}, {one.get('human_events_in_window')} events, {one.get('unseen_seconds')} s unseen")
    check(1, "the log keeps its old fields, and departed_at fits the dwell", OLD_FIELDS <= set(one) and "camera_reason" not in one and one.get("camera_keys") == ["ipc:AABBCC000901:1"] and "departed_at" in one
          and int((datetime.fromisoformat(one["departed_at"]) - datetime.fromisoformat(one["actual_arrival"])).total_seconds()) == one["dwell_time_seconds"], f"{sorted(set(one) - OLD_FIELDS)}")

    # 2
    fresh()
    t0 = clock["t"]
    stay(60, HERE)
    stay(60, AWAY)
    g, x = ghosts(), logs()
    check(2, "60 s with no events: one alert, 65 to 72 s after arriving", len(g) == 1 and 65 <= after(g[0], t0) <= 72, f"{len(g)} alert(s) at {[after(a, t0) for a in g]} s")
    check(2, "the alert names the guard and the checkpoint, with no cause", len(g) == 1 and g[0]["person_id"] == guard and g[0]["zone"] == AP1["doc_name"] and g[0].get("cause") is None and g[0]["resolved"] is False)
    check(2, "the log says not_seen", len(x) == 1 and x[0].get("camera_verdict") == "not_seen" and x[0]["vigi_detected"] is False and 55 <= x[0].get("unseen_seconds", 0) <= 60, f"{x[0].get('camera_verdict') if x else None}, {x[0].get('unseen_seconds') if x else None} s")

    # 3
    fresh()
    t0 = clock["t"]
    stay(5, HERE, lambda n: True)
    stay(105, HERE)
    g, still_open = ghosts(), not logs()
    stay(50, AWAY)
    x = logs()
    check(3, "planted, a person for 5 s: one alert while the visit is still open", len(g) == 1 and still_open and 98 <= after(g[0], t0) <= 107, f"at {[after(a, t0) for a in g]} s, open: {still_open}")
    check(3, "and no second one; the log says not_seen, with the events", len(ghosts()) == 1 and len(x) == 1 and x[0].get("camera_verdict") == "not_seen" and x[0].get("human_events_in_window") == 5, f"{x[0].get('human_events_in_window') if x else None} events")

    # 4
    fresh()
    t0 = clock["t"]
    stay(60, HERE, every3, event="MOTION")
    stay(50, AWAY)
    g, x = ghosts(), logs()
    check(4, "MOTION only: as with no events", len(g) == 1 and 65 <= after(g[0], t0) <= 72 and x[0].get("camera_verdict") == "not_seen" and x[0].get("human_events_in_window") == 0)

    # 5, 6
    def visits(n, seconds):
        fresh()
        for _ in range(n):
            stay(seconds + 2, HERE)      # seconds + 2: the first position inside comes 2 s in
            stay(28, AWAY)
        stay(20, AWAY)
        return ghosts(), logs()
    g, x = visits(3, 12)
    check(5, "three visits of 12 s in one cycle: one alert, once the third is added", len(g) == 1 and len(x) == 3 and len({y["cycle_id"] for y in x}) == 1
          and g[0]["timestamp"] > x[2]["actual_arrival"], f"{[y.get('unseen_seconds') for y in x]} s, {len(g)} alert(s)")
    g, x = visits(2, 10)
    check(6, "two visits of 10 s: no alert, both not_seen", not g and [y.get("camera_verdict") for y in x] == ["not_seen"] * 2, f"{[y.get('unseen_seconds') for y in x]} s")

    # 7: with a 1-minute cycle a beacon that never leaves is cut off after 60 + 120 s.
    # The first cycle began about 20 s before it arrived; the fourth is 20 s old at the end.
    fresh(interval=1)
    stay(3 * 180, HERE)
    g, x = ghosts(), logs()
    ends = [y["departed_at"] for y in x if y.get("departed_at")]
    check(7, "left for three cycles: one alert in each", len(g) == 3 and len({y["cycle_id"] for y in x}) == 3
          and all(y["actual_arrival"] < a["timestamp"] < end for a, y, end in zip(g, x, ends)), f"{len(g)} alerts, {len(x)} logs, dwell {[y['dwell_time_seconds'] for y in x]} s")

    # 8
    def unknown(name, reason, prepare, seconds=60, during=None):
        fresh()
        prepare()
        if during:
            stay(during[0], HERE)
            during[1]()
            seconds -= during[0]
        stay(seconds, HERE)
        stay(50, AWAY)
        v = [(y.get("camera_verdict"), y.get("camera_reason")) for y in logs()]
        check(8, f"{name}: unknown, no alert", v == [("unknown", reason)] and not ghosts(), f"{v}, {len(ghosts())} alert(s)")

    def fail_heartbeat():
        def broken(mac):
            raise RuntimeError("harness: RTDB is down")
        cctv_repository.get_heartbeat = broken

    unknown("no camera linked", "no_camera", lambda: link(CAM, None))
    unknown("camera linked to another checkpoint", "no_camera", lambda: link(CAM, AP3["id"]))
    unknown("camera offline", "camera_offline", lambda: (online.clear(), stay(20, AWAY)))
    unknown("no alarm for 24 h", "no_recent_alarm", lambda: beat(CAM, last_event_at=int(clock["t"]) - 24 * 3600 - 5))
    unknown("human detection off", "human_detection_off", lambda: beat(CAM, alarm_config="mismatch"))
    unknown("the camera's status can't be read", "camera_status_unknown", fail_heartbeat)
    del cctv_repository.get_heartbeat
    unknown("the backend started mid-visit", "backend_started", lambda: None, 90, (20, restart))
    unknown("the camera drops out after 20 s", "camera_offline", lambda: None, 90, (20, online.clear))
    fresh()
    beat(CAM, last_event_at=int(clock["t"]) - 24 * 3600 + 300, alarm_config="unknown")
    stay(75, HERE)
    check(8, "an alarm 23 h 55 min old and alarm_config unknown are still trusted", len(ghosts()) == 1)

    # 9
    fresh(cams=(CAM, CAM2))
    stay(60, HERE, every3, cam=CAM2)
    stay(50, AWAY)
    x = logs()
    check(9, "two cameras, a person on one only: seen", len(x) == 1 and x[0].get("camera_verdict") == "seen" and len(x[0].get("camera_keys", [])) == 2 and not ghosts())
    fresh(cams=(CAM, CAM2))
    online[CAM2["mac"]] = False
    stay(20, AWAY)
    stay(60, HERE)
    stay(50, AWAY)
    x = logs()
    check(9, "nobody on one and the other offline: unknown", len(x) == 1 and x[0].get("camera_reason") == "camera_offline" and not ghosts())

    # 10
    if gp:
        setting("GHOST_PATROL_ENABLED", False)
    fresh()
    stay(60, HERE)
    stay(40, AWAY)
    x = logs()
    check(10, "switched off: no alert, and the log has only its old fields", len(x) == 1 and set(x[0]) == OLD_FIELDS and x[0]["vigi_detected"] is False and not ghosts(), f"{sorted(set(x[0]) - OLD_FIELDS) if x else x}")
    if gp:
        setting("GHOST_PATROL_ENABLED", True)

    # 11
    fresh()
    minutes["man_down"] = 1
    before = svc.get_tracker_health()["total_failures"]
    if gp:
        def broken(*a):
            raise RuntimeError("harness: the feed is broken")
        pf.patrol_visit_feed.inside = pf.patrol_visit_feed.closed = broken
    stay(90, HERE)
    stay(20, AWAY)
    if gp:
        del pf.patrol_visit_feed.inside, pf.patrol_visit_feed.closed
    kinds = [a["alert_type"] for a in alert_repository.get_all().values()]
    x = logs()
    check(11, "the publishing raises: the visit is still logged and the tracker counts no failure", len(x) == 1 and x[0]["dwell_time_seconds"] >= 85 and svc.get_tracker_health()["total_failures"] == before, f"{len(x)} log(s)")
    check(11, "and man-down still fires", "man_down" in kinds, f"{kinds}")
    tracker = pt.patrol_tracker_service
    if gp:
        try:
            tracker._publish_inside(None, None, "")     # even working out what to publish
            guarded = True
        except Exception:
            guarded = False
    check(11, "working out what to publish is guarded too", bool(gp) and guarded)
    minutes["man_down"] = 600

    # 12
    fresh()
    stay(60, HERE, who=C.BEACONS["0002"]["person_id"], kind="worker")
    stay(20, AWAY, who=C.BEACONS["0002"]["person_id"], kind="worker")
    check(12, "a worker: no log, no alert", not logs(real=False) and not ghosts())
    fresh()
    stay(60, HERE, approximate=True)
    stay(20, AWAY)
    check(12, "an approximate position: no log, no alert", not logs(real=False) and not ghosts())
    fresh(route=(AP1, AP3))
    patrol_log_repository.save(PatrolLogRecord(
        log_id="sim-log", guard_id="harness-sim-guard", checkpoint_id=AP1["mac"], checkpoint_name=AP1["doc_name"], expected_arrival=tu.utcnow_iso(),
        actual_arrival=tu.utcnow_iso(), dwell_time_seconds=60, min_dwell_required=30, ble_detected=True, vigi_detected=False, compliant=True, shift_id="sim"))
    stay(40, (AP3["x_m"], AP3["y_m"]))
    stay(40, AWAY)
    all_ = {y["log_id"]: y for y in logs(real=False)}
    skip = [y for y in all_.values() if y["checkpoint_id"] == AP1["mac"] and y["actual_arrival"] is None]
    check(12, "a skipped checkpoint and a simulator's log: left as they are", len(skip) == 1 and set(skip[0]) == OLD_FIELDS and set(all_["sim-log"]) == OLD_FIELDS and not ghosts(), f"{len(skip)} skip(s), {len(all_)} logs")

    # 13: events at 19 and 78 s, each handed over 4 s later: 60 s covered by each, so no gap
    def late(wait, gap):
        fresh()
        if gp:
            gp.LATE_S, gp.MAX_GAP_S = wait, gap
        t0 = clock["t"]
        for n in range(1, 101):
            if n in (23, 82):
                alarm(CAM, received=t0 + n - 4)
            tick(HERE)
        stay(50, AWAY)
        if gp:
            gp.LATE_S, gp.MAX_GAP_S = 5.0, 15.0
        return (logs() or [{}])[0].get("unseen_seconds")
    a, b = late(5.0, 15.0), late(0.0, 0.0)
    check(13, "events 4 s late aren't counted as unseen; without the wait they would be", a == 0 and (b or 0) > 0, f"{a} s unseen, without the wait {b} s")

    # 14
    fresh()
    stay(60, HERE)             # 58 s here: 23 of them judged by now
    restart()
    stay(80, AWAY)
    stay(22, HERE)
    stay(50, AWAY)
    x = logs()
    check(14, "a restart mid-cycle: the time before it doesn't count", not ghosts() and [y.get("camera_verdict") for y in x] == ["not_seen"], f"{len(ghosts())} alert(s), {[y.get('unseen_seconds') for y in x]} s")
    fresh(interval=2)
    stay(75, HERE)
    first = len(ghosts())
    restart()
    t0 = clock["t"]
    stay(70, HERE)
    stay(6, AWAY)
    stay(100, HERE)
    second = len(ghosts())
    stay(150, HERE)
    g = ghosts()
    check(14, "raised before the restart: not again in that cycle, though the beacon left and came back", first == 1 and second == 1, f"{first} before, {second - first} after")
    check(14, "the next cycle raises its own", len(g) == 2 and after(g[-1], t0) >= 240, f"at {[after(a, t0) for a in g]} s from the restart")
    fresh(interval=2)
    restart()
    stay(80, AWAY)
    stay(75, HERE)
    check(14, "nothing raised before the restart: a visit that starts well after it can alert", len(ghosts()) == 1)

    # 15
    fresh()
    stay(20, HERE)
    stay(300, None, lambda n: 100 <= n <= 110)
    quiet = len(ghosts())
    stay(50, AWAY)
    x = logs()
    check(15, "a beacon gone silent at the checkpoint: the silence isn't counted", quiet == 0 and not ghosts() and len(x) == 1 and x[0]["dwell_time_seconds"] > 300 and 15 <= x[0].get("unseen_seconds", 0) <= 20, f"dwell {x[0]['dwell_time_seconds'] if x else None} s, unseen {x[0].get('unseen_seconds') if x else None} s")

    check(15, "a person who passes during the silence isn't counted for the visit", len(x) == 1 and x[0].get("camera_verdict") == "not_seen" and x[0].get("human_events_in_window") == 0, f"{x[0].get('camera_verdict') if x else None}, {x[0].get('human_events_in_window') if x else None} events")

    # 16
    real_save, real_update = alert_repository.save, getattr(patrol_log_repository, "update_fields", None)
    calls = {"save": 0, "update": 0}

    def save_lands_then_fails(record):
        calls["save"] += 1
        real_save(record)
        raise RuntimeError("harness: the reply was lost")

    def save_fails_once(record):
        calls["save"] += 1
        if calls["save"] == 1:
            raise RuntimeError("harness: RTDB is down")
        real_save(record)

    def update_fails_twice(log_id, values):
        calls["update"] += 1
        if calls["update"] <= 2:
            raise RuntimeError("harness: Firestore is down")
        real_update(log_id, values)

    for name, fake in (("lands but the reply is lost", save_lands_then_fails), ("fails once", save_fails_once)):
        fresh()
        calls.update(save=0, update=0)
        alert_repository.save, patrol_log_repository.update_fields = fake, update_fails_twice
        stay(70, HERE)
        stay(60, AWAY)
        alert_repository.save, patrol_log_repository.update_fields = real_save, real_update
        x = logs()
        check(16, f"the alert's save {name}: one alert, and the verdict is written at the third try", len(ghosts()) == 1 and x and x[0].get("camera_verdict") == "not_seen", f"{len(ghosts())} alert(s), {calls}")

    # 18
    def still(pad):
        """A person recognised on arriving and 55 s later, and at the end."""
        if gp and pad:
            setting("GHOST_PATROL_PAD_S", pad)
        fresh()
        stay(66, HERE, lambda n: n in (3, 58, 64))
        stay(60, AWAY)
        if gp:
            setting("GHOST_PATROL_PAD_S", default_pad)
        y = (logs() or [{}])[0]
        return y.get("camera_verdict"), y.get("unseen_seconds"), len(ghosts())
    default_pad = getattr(settings, "GHOST_PATROL_PAD_S", None)
    check(18, "the default is 30 s: 55 s without an event while a person stands still is seen, no alert", default_pad == 30 and still(None) == ("seen", 0, 0), f"{default_pad} s: {still(None)}")
    a = still(10.0)
    check(18, "with 10 s it would be 35 s unseen and an alert", a == ("not_seen", 35, 1), f"{a}")

    time.time = real_time

    # 17
    import asyncio
    import threading
    import main as app_main
    from services.positioning_service import positioning_service
    ran = threading.Event()
    if gp:
        with positioning_service.pipeline_lock:
            threading.Thread(target=lambda: (gp.ghost_patrol_service.evaluate_once(), ran.set()), daemon=True).start()
            ran.wait(5)
    check(17, "the check runs while another thread holds the pipeline lock", ran.is_set())

    async def loops():
        async with app_main.lifespan(app_main.app):
            return [t.get_coro().__qualname__ for t in asyncio.all_tasks()]
    on = asyncio.run(loops())
    if gp:
        setting("GHOST_PATROL_ENABLED", False)
    off = asyncio.run(loops())
    name = "GhostPatrolService.loop"
    check(17, "the app starts its loop, unless it's switched off", name in on and name not in off and len(on) == len(off) + 1, f"{len(on)} tasks on, {len(off)} off")

    loud = [p for p in ("UNIMPLEMENTED.txt", "TRIPWIRE_HIT.txt") if os.path.exists(os.path.join(run_dir, p))]
    check(0, "fakes: nothing unimplemented, no tripwire", not loud, f"{loud}")
    failed = [r for r in results if not r["ok"]]
    with open(os.path.join(run_dir, "result.json"), "w", encoding="utf-8") as f:
        json.dump({"passed": len(results) - len(failed), "failed": len(failed), "results": results}, f, indent=1)
    print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    rc = main()
    sys.stdout.flush()
    os._exit(rc)
