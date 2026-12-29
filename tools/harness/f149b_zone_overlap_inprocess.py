"""In-process checks for overlapping zones, the second patch of Prompt 149: the
smallest zone by area names a position, and the API lists zones smallest first,
which is the order the maps draw in reverse (f149b_zone_overlap_check.ts).

The seeded floor (T128 Level, 50 px/m, 1000 x 800 px). Every name is asked twice,
through positioning and through utils/zone_utils, and both must agree.

  1  a small zone inside a big one, created before it or after it: the small one
     names its own area, the big one the rest, and the high-risk lookup follows
  2  a partial overlap, created in either order: the smaller one names the shared
     part, and each names the rest of its own
  3  equal areas: the same rectangle twice, and two of one size apart. The one
     created first wins whatever the document IDs, on every read, and after three
     recalibrations; created at the same moment, the lower ID wins
  4  an old rectangle (no corners stored) against a drawn shape, each way round;
     an L counts with its own area, not its box's
  5  the area: a rectangle, an L, a bow-tie (its halves add up) and a star agree
     with counting points inside; a small zone in a bow-tie wins
  6  12 random zones, drawn and old, crossing ones included: at 4000 points the
     name is that of the smallest zone there, found by trying them all
  7  a zone with a bound that isn't a number is left out; the others still work

usage (Git Bash, repo root):
  "$py" -B tools/harness/f149b_zone_overlap_inprocess.py --backend-dir "$exp/backend"

No server, no port, no network; the real backend/.env is never read.
"""
import argparse
import json
import os
import random
import sys

sys.dont_write_bytecode = True
HARNESS = os.path.dirname(os.path.abspath(__file__))
sys.path.append(HARNESS)
import harness_common as C  # noqa: E402

ADMIN = {"Authorization": "Bearer harness-token:harness-owner"}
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
    run_dir = C.prepare_run_dir(os.path.join(C.RUNS_DIR, "f149b_zone_overlap_inprocess"))
    for k in list(os.environ):
        if k.startswith(("VIGI_", "OMADA_", "FIREBASE_", "GEMINI_", "LLM_", "HARNESS_", "GO2RTC_")):
            del os.environ[k]
    os.environ.update({
        "FIREBASE_KEY_PATH": "./harness-fake-service-account.json",
        "FIREBASE_RTDB_URL": "https://harness-fake-f149b-default-rtdb.firebaseio.com",
        "GEMINI_API_KEY": "harness-fake-gemini-key",
        "OMADA_ACCESS_TOKEN": "harness-fake-omada-token",
        "LLM_MODEL_NAME": "harness-fake-model",
        "VIGI_DISCOVERY_INTERVAL_S": "0",
        "GO2RTC_CONFIG_PATH": os.path.join(run_dir, "go2rtc.yaml"),
        "GO2RTC_API_URL": "http://127.0.0.1:9",
        "HARNESS_FAKE_AUTH": "1",
        "HARNESS_SEED_STALE": "0",
    })
    sys.path.insert(0, backend_dir)
    os.chdir(backend_dir)
    import harness_fakes
    harness_fakes.install_tripwire(run_dir)
    store = harness_fakes.install_fakes(run_dir)
    import harness_seed
    harness_seed.seed(store)

    import main
    from fastapi.testclient import TestClient
    from firebase_admin import firestore
    from models.zone import ZoneRecord
    from services.positioning_service import positioning_service
    from utils import zone_utils

    client = TestClient(main.app, raise_server_exceptions=False)
    B1, F1 = C.BUILDING_ID, C.FLOOR_ID
    base = f"/buildings/{B1}/floors/{F1}/zones"
    zones_ref = firestore.client().collection("buildings").document(B1).collection("floors").document(F1).collection("zones")

    def clear():
        for d in list(zones_ref.stream()):
            zones_ref.document(d.id).delete()
        positioning_service.invalidate_scale_cache()

    def pts(*v):
        return [{"x": float(x), "y": float(y)} for x, y in v]

    def rect(x0, x1, y0, y1):
        return pts((x0, y0), (x1, y0), (x1, y1), (x0, y1))

    def draw(name, points, high=False):
        r = client.post(base, headers=ADMIN, json={"name": name, "is_high_risk": high, "x_min": 0, "x_max": 0, "y_min": 0, "y_max": 0, "points": points})
        assert r.status_code == 200, r.text

    def old(name, x0, x1, y0, y1, zone_id=None, created="2026-11-17T00:00:00+00:00", **more):
        """A document as they were written before 149: no points field."""
        zone_id = zone_id or f"old-{name}"
        zones_ref.document(zone_id).set({
            "id": zone_id, "floor_id": F1, "name": name, "color": "#ef444433", "is_high_risk": False, "x_min": x0, "x_max": x1, "y_min": y0, "y_max": y1,
            "created_at": created, "created_by": "harness-owner", "risk_level": "moderate", **more})
        positioning_service.invalidate_scale_cache()

    def name_at(x, y):
        a = positioning_service._lookup_zone(positioning_service._get_context(F1, B1), x, y)
        b = zone_utils.coordinate_to_zone(x, y, B1, F1)
        return a if a == b else f"{a} but {b}"

    def listed():
        return [z["name"] for z in client.get(base, headers=ADMIN).json()]

    def rescale(px_per_m):
        assert client.patch(f"/buildings/{B1}/floors/{F1}/scale", headers=ADMIN, json={"scale_pixels_per_meter": px_per_m}).status_code == 200

    big, small = rect(1, 9, 1, 9), pts((3, 3), (6, 3), (4.5, 6))
    left, right = rect(1, 7, 1, 7), rect(5, 9, 5, 9)

    # 1, 2: each pair in both orders, several times over, because the IDs are random
    inside, partial, risk, order = set(), set(), set(), set()
    for turn in range(12):
        clear()
        for name in ("Big", "Small") if turn % 2 else ("Small", "Big"):
            draw(name, big if name == "Big" else small, high=name == "Small")
        inside.add((name_at(4.5, 4), name_at(2, 2), name_at(4.5, 8), name_at(9.5, 5)))
        risk.add((zone_utils.is_high_risk_zone(4.5, 4, B1, F1), zone_utils.is_high_risk_zone(2, 2, B1, F1)))
        order.add(tuple(listed()))
        clear()
        for name in ("Left", "Right") if turn % 2 else ("Right", "Left"):
            draw(name, left if name == "Left" else right)
        partial.add((name_at(6, 6), name_at(2, 2), name_at(8, 8), name_at(8, 2)))
    check(1, "a small zone in a big one names its own area, the big one the rest", inside == {("Small", "Big", "Big", "unknown")}, f"12 pairs: {inside}")
    check(1, "the high-risk lookup follows the same zone", risk == {(True, False)}, f"{risk}")
    check(1, "the API lists the small one first", order == {("Small", "Big")}, f"{order}")
    check(2, "a partial overlap: the smaller names the shared part, each the rest of its own", partial == {("Right", "Left", "Right", "unknown")}, f"12 pairs: {partial}")

    # 3: areas of 12.915 m2, on the edge of rounding to 0.01, so rounding alone could split them
    early, late = "2026-12-28T10:00:00+00:00", "2026-12-28T10:00:00.250000+00:00"
    same = {}
    for ids in (("a", "b"), ("b", "a")):
        clear()
        old("First", 2, 5.15, 2, 6.1, f"twin-{ids[0]}", early)
        old("Second", 2, 5.15, 2, 6.1, f"twin-{ids[1]}", late)
        same[ids] = {name_at(3, 3) for _ in range(5)} | {listed()[0]}
    check(3, "the same rectangle twice: the one created first wins, whatever the IDs", set(map(frozenset, same.values())) == {frozenset({"First"})}, f"{same}")
    apart = {}
    for ids in (("a", "b"), ("b", "a")):
        clear()
        old("First", 4.37, 7.52, 3.29, 7.39, f"twin-{ids[0]}", early)
        old("Second", 2.13, 5.28, 2.11, 6.21, f"twin-{ids[1]}", late, points=rect(2.13, 5.28, 2.11, 6.21))
        seen = [name_at(4.8, 5)]
        for scale in (43.21, 61.7, 50.0):
            rescale(scale)
            seen.append(name_at(4.8 * 50 / scale, 5 * 50 / scale))
        apart[ids] = seen
    check(3, "one size, apart, one old and one drawn: still the first created, after each recalibration too", all(s == ["First"] * 4 for s in apart.values()), f"{apart}")
    clear()
    old("Upper", 2, 5, 2, 6, "twin-b", early)
    old("Lower", 3, 6, 3, 7, "twin-a", early)
    check(3, "created at the same moment: the lower ID wins, on every read", {name_at(4, 4) for _ in range(5)} == {"Lower"} and listed() == ["Lower", "Upper"], f"{listed()}")
    clear()
    old("Wider", 2, 5.01, 2, 6, "twin-a", early)
    old("Narrower", 3, 6, 3, 7, "twin-b", late)
    check(3, "0.04 m2 apart isn't equal: the smaller wins, though it's newer", name_at(4, 4) == "Narrower", name_at(4, 4))

    # 4
    ell = pts((1, 1), (9, 1), (9, 3), (3, 3), (3, 9), (1, 9))        # 28 m2 in a box of 64
    clear()
    draw("Ell", ell)
    old("Old big", 0, 6, 0, 6)                                       # 36 m2: bigger than the L, smaller than its box
    check(4, "an L beats an old rectangle that is bigger than it but smaller than its box", (name_at(2, 2), name_at(5, 5), name_at(8, 2)) == ("Ell", "Old big", "Ell"), f"{name_at(2, 2)}, {name_at(5, 5)}, {name_at(8, 2)}")
    clear()
    old("Old small", 1.5, 2.5, 1.5, 5)
    draw("Ell", ell)
    check(4, "a small old rectangle beats the L drawn round it later", (name_at(2, 2), name_at(2, 8)) == ("Old small", "Ell"), f"{name_at(2, 2)}, {name_at(2, 8)}")
    check(4, "the old document is as it was", "points" not in (zones_ref.document("old-Old small").get().to_dict() or {}))

    # 5
    def record(points, name="t"):
        xs, ys = [p["x"] for p in points], [p["y"] for p in points]
        return ZoneRecord(id=name, floor_id=F1, name=name, color="", is_high_risk=False, x_min=min(xs), x_max=max(xs), y_min=min(ys), y_max=max(ys), created_at="", created_by="", points=points)

    tie = pts((0, 0), (6, 6), (6, 0), (0, 6))
    star = pts((5, 0), (8, 9), (0, 3.5), (10, 3.5), (2, 9))
    area = getattr(ZoneRecord, "area", None)
    exact = {"rectangle": (rect(1, 3.5, 2, 6), 10.0), "L": (ell, 28.0), "bow-tie": (tie, 18.0)}
    got = {n: record(p).area if area else None for n, (p, _) in exact.items()}
    check(5, "a rectangle, an L and a bow-tie have the areas worked out by hand", all(got[n] is not None and abs(got[n] - a) < 1e-9 for n, (_, a) in exact.items()), f"{got}")
    step = 0.05
    counted = {n: sum(record(p).contains((i + .5) * step, (j + .5) * step) for i in range(200) for j in range(190)) * step * step for n, p in {"star": star, "small": small}.items()}
    got = {n: record(p).area if area else None for n, p in {"star": star, "small": small}.items()}
    check(5, "a star, without its middle, and a triangle agree with counting points", all(got[n] is not None and abs(got[n] - counted[n]) < 0.01 * counted[n] for n in got), f"{got}, counted {({n: round(v, 2) for n, v in counted.items()})}")
    clear()
    draw("Tie", tie)
    draw("Dot", rect(4.5, 5.5, 2.5, 3.5))
    check(5, "a small zone in a bow-tie wins", (name_at(5, 3), name_at(5.8, 3)) == ("Dot", "Tie"), f"{name_at(5, 3)}, {name_at(5.8, 3)}")

    # 6: the smallest is found here by the counted area, not by the code under test
    rnd = random.Random(1492)
    clear()
    shapes = {}
    for k in range(12):
        cx, cy, r = rnd.uniform(3, 15), rnd.uniform(3, 12), 0.8 + 0.35 * k
        if k % 3 == 2:
            box = [round(v, 2) for v in (max(0, cx - r), cx + r, max(0, cy - r / 2), cy + r / 2)]
            shapes[f"Z{k}"] = rect(*box)
            old(f"Z{k}", *box)
        else:
            shapes[f"Z{k}"] = [{"x": round(cx + rnd.uniform(-r, r), 2), "y": round(cy + rnd.uniform(-r, r), 2)} for _ in range(3 + k % 5)]
            draw(f"Z{k}", shapes[f"Z{k}"])
    recs = {n: record(p, n) for n, p in shapes.items()}
    size = {n: sum(z.contains(z.x_min + (i + .5) / 150 * (z.x_max - z.x_min), z.y_min + (j + .5) / 150 * (z.y_max - z.y_min)) for i in range(150) for j in range(150))
            / 22500 * (z.x_max - z.x_min) * (z.y_max - z.y_min) for n, z in recs.items()}
    ctx = positioning_service._get_context(F1, B1)
    wrong = shared = 0
    for _ in range(4000):
        x, y = rnd.uniform(0, 19), rnd.uniform(0, 15)
        here = [n for n, z in recs.items() if z.contains(x, y)]
        shared += len(here) > 1
        wrong += positioning_service._lookup_zone(ctx, x, y) != (min(here, key=size.get) if here else "unknown")
    check(6, "12 random zones: at 4000 points the name is the smallest zone's", wrong == 0 and shared > 200, f"{shared} points in more than one zone, {wrong} wrong")

    # 7
    clear()
    draw("Good", rect(1, 4, 1, 4))
    old("Bad bound", 1, "wide", 1, 4)
    old("Bad corner", 1, 4, 1, 4, points=[{"x": 1.0}, {"x": 4.0, "y": 1.0}, {"x": 4.0, "y": 4.0}])
    check(7, "a zone with a bound or a corner that isn't a number is left out, the others work", name_at(2, 2) == "Good" and listed() == ["Good"])

    loud = [p for p in ("UNIMPLEMENTED.txt", "TRIPWIRE_HIT.txt") if os.path.exists(os.path.join(run_dir, p))]
    check(0, "fakes: nothing unimplemented, no tripwire", not loud, f"{loud}")
    failed = [x for x in results if not x["ok"]]
    with open(os.path.join(run_dir, "result.json"), "w", encoding="utf-8") as f:
        json.dump({"passed": len(results) - len(failed), "failed": len(failed), "results": results}, f, indent=1)
    print(f"\n{len(results) - len(failed)} passed, {len(failed)} failed", flush=True)
    return 1 if failed else 0


if __name__ == "__main__":
    rc = main()
    sys.stdout.flush()
    os._exit(rc)
