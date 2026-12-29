"""In-process checks for the zone shapes added with Prompt 149 (HANDOFF Open
#33): a zone keeps the outline drawn, not the rectangle around it.

The seeded floor (T128 Level, 50 px/m, 1000 x 800 px) with an L-shaped zone
created through the API, and a zone saved the old way, without corners.

  1  POST with corners -> 200; the corners are stored in order, and the box is
     worked out from them, whatever box was sent
  2  a position in the L's arm gets the zone's name; one in its notch, inside
     the box but outside the outline, doesn't; its corners and edges are inside
  3  the same through utils/zone_utils (coordinate_to_zone, is_high_risk_zone)
  4  a zone without corners (saved before, or AI-detected) still covers its box
  5  a slanted edge, and an outline that crosses itself (even-odd, as the maps
     draw it), agree with a separate winding of the same points
  6  a recalibration moves the corners with the box, so each corner stays on
     the same pixel, and the notch stays a notch
  7  PATCH: new corners set the box; a box sent alone makes the zone that
     rectangle; another field alone leaves the corners
  8  two corners, or a corner that isn't a number -> 422, and nothing is saved
  9  corners all on one line (one clicked twice and one more; three on a slant)
     -> 422 on POST and PATCH, and nothing changes; a 10 cm strip and a bow-tie
     are fine. A stored outline with fewer than 3 corners is its box
 10  overlapping zones: a zone in an L's notch gets its own name there, and
     where two outlines overlap, the first the API lists names it, in
     positioning and zone_utils alike (which one that is: f149b_zone_overlap)
 11  AI detection, with the model's reply faked: a suggestion has no corners even
     when the reply adds some, and saved as the editor sends it, it's its box,
     in a document with the same fields as before 149
 12  edges and recalibrations: every point along a slanted zone's edges is
     inside, and a centimetre outside them isn't; the same pixels are inside
     after a recalibration, and after going back the corners are within 1 mm

On the base (fde2ec5) the corners are ignored: the zone is its rectangle, so
the notch gets the zone's name.

usage (Git Bash, repo root):
  "$py" -B tools/harness/f149_zone_shape_inprocess.py --backend-dir "$exp/backend"

No server, no port, no network; the real backend/.env is never read.
"""
import argparse
import json
import os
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
    run_dir = C.prepare_run_dir(os.path.join(C.RUNS_DIR, "f149_zone_shape_inprocess"))
    for k in list(os.environ):
        if k.startswith(("VIGI_", "OMADA_", "FIREBASE_", "GEMINI_", "LLM_", "HARNESS_", "GO2RTC_")):
            del os.environ[k]
    os.environ.update({
        "FIREBASE_KEY_PATH": "./harness-fake-service-account.json",
        "FIREBASE_RTDB_URL": "https://harness-fake-f149z-default-rtdb.firebaseio.com",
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
    from services.positioning_service import positioning_service
    from utils import zone_utils

    client = TestClient(main.app, raise_server_exceptions=False)
    fs = firestore.client()
    B1, F1 = C.BUILDING_ID, C.FLOOR_ID
    base = f"/buildings/{B1}/floors/{F1}/zones"
    floor_ref = fs.collection("buildings").document(B1).collection("floors").document(F1)
    for d in list(floor_ref.collection("zones").stream()):
        floor_ref.collection("zones").document(d.id).delete()

    def stored(zone_id):
        return floor_ref.collection("zones").document(zone_id).get().to_dict() or {}

    def pts(*v):
        return [{"x": float(x), "y": float(y)} for x, y in v]

    def zone_at(x, y):
        return positioning_service._lookup_zone(positioning_service._get_context(F1, B1), x, y)

    def create(name, points=None, box=(0, 0, 0, 0), high=False):
        body = {"name": name, "is_high_risk": high, "x_min": box[0], "x_max": box[1], "y_min": box[2], "y_max": box[3]}
        if points is not None:
            body["points"] = points
        return client.post(base, headers=ADMIN, json=body)

    def bounds(z):
        return [z.get(k) for k in ("x_min", "x_max", "y_min", "y_max")]

    # 1
    L = pts((1, 1), (7, 1), (7, 3), (3, 3), (3, 9), (1, 9))
    r = create("Yard", L, box=(0, 50, 0, 50), high=True)
    zid = r.json().get("id", "") if r.status_code == 200 else ""
    z = stored(zid) if zid else {}
    check(1, "a zone sent with corners -> 200; the corners are stored in order", r.status_code == 200 and z.get("points") == L, f"status={r.status_code} points={z.get('points')}")
    check(1, "the box is worked out from the corners, not taken from the request", bounds(z) == [1, 7, 1, 9], f"{bounds(z)}")
    r = client.get(base, headers=ADMIN)
    check(1, "GET returns the corners", r.status_code == 200 and [x.get("points") for x in r.json()] == [L], f"status={r.status_code}")

    # 2
    check(2, "a position in either arm of the L gets the zone's name", zone_at(6, 2) == "Yard" and zone_at(2, 8) == "Yard", f"{zone_at(6, 2)}, {zone_at(2, 8)}")
    check(2, "a position in the notch, inside the box, doesn't", zone_at(6, 8) == "unknown" and zone_at(4, 4) == "unknown", f"{zone_at(6, 8)}, {zone_at(4, 4)}")
    edges = [(1, 1), (7, 3), (3, 3), (1, 5), (5, 3), (2, 9)]
    check(2, "its corners and edges are inside", all(zone_at(*e) == "Yard" for e in edges), f"{[zone_at(*e) for e in edges]}")

    # 3
    check(3, "zone_utils agrees", zone_utils.coordinate_to_zone(6, 2, B1, F1) == "Yard" and zone_utils.coordinate_to_zone(6, 8, B1, F1) == "unknown"
          and zone_utils.is_high_risk_zone(6, 2, B1, F1) is True and zone_utils.is_high_risk_zone(6, 8, B1, F1) is False)

    # 4: a document exactly as they were written before, with no points field
    floor_ref.collection("zones").document("zone-old").set({
        "id": "zone-old", "floor_id": F1, "name": "Old", "color": "#ef444433", "is_high_risk": False, "x_min": 10.0, "x_max": 14.0,
        "y_min": 10.0, "y_max": 12.0, "created_at": "2026-11-17T00:00:00+00:00", "created_by": "harness-owner", "risk_level": "moderate"})
    positioning_service.invalidate_scale_cache()
    check(4, "a zone saved before still covers its box", zone_at(10, 10) == "Old" and zone_at(13.9, 11.9) == "Old" and zone_at(14.1, 11) == "unknown", f"{zone_at(13.9, 11.9)}")
    r = create("Boxed", None, box=(16, 18, 1, 3))
    check(4, "a zone sent without corners (as AI zones are) is its box", r.status_code == 200 and r.json().get("points") is None and zone_at(17, 2) == "Boxed", f"status={r.status_code}")

    # 5
    from models.zone import ZoneRecord

    def record(points):
        xs, ys = [p["x"] for p in points], [p["y"] for p in points]
        return ZoneRecord(id="t", floor_id=F1, name="t", color="", is_high_risk=False, x_min=min(xs), x_max=max(xs), y_min=min(ys), y_max=max(ys),
                          created_at="", created_by="", points=points)

    def by_angle(points, x, y):
        """Inside if the outline winds round the point an odd number of times."""
        import math
        total = 0.0
        for a, b in zip(points, points[1:] + points[:1]):
            d = math.atan2(b["y"] - y, b["x"] - x) - math.atan2(a["y"] - y, a["x"] - x)
            total += (d + math.pi) % (2 * math.pi) - math.pi
        return round(total / (2 * math.pi)) % 2 == 1

    shapes = {"slanted": pts((2, 1), (8.5, 2), (7.25, 6.1), (1, 5)), "bow-tie": pts((0, 0), (6, 6), (6, 0), (0, 6)),
              "star": pts((5, 0), (8, 9), (0, 3.5), (10, 3.5), (2, 9))}
    for name, shape in shapes.items():
        rec = record(shape)
        grid = [(i * 0.237 + 0.011, j * 0.241 + 0.013) for i in range(44) for j in range(42)]
        wrong = [g for g in grid if rec.contains(*g) != by_angle(shape, *g)]
        n = sum(rec.contains(*g) for g in grid)
        check(5, f"{name}: {len(grid)} points agree with a separate winding", not wrong and 0 < n < len(grid), f"{n} inside, {len(wrong)} differ")

    # 6: 50 -> 40 px/m
    r = client.patch(f"/buildings/{B1}/floors/{F1}/scale", headers=ADMIN, json={"scale_pixels_per_meter": 40.0})
    z = stored(zid)
    moved = [{"x": round(p["x"] * 40, 6), "y": round(p["y"] * 40, 6)} for p in z.get("points") or []]
    check(6, "after a recalibration every corner is on the same pixel, and so is the box",
          r.status_code == 200 and moved == [{"x": p["x"] * 50, "y": p["y"] * 50} for p in L] and [v * 40 for v in bounds(z)] == [50, 350, 50, 450], f"status={r.status_code} {moved[:2]}")
    check(6, "the notch is still a notch", zone_at(6 * 1.25, 2 * 1.25) == "Yard" and zone_at(6 * 1.25, 8 * 1.25) == "unknown")
    check(6, "a zone without corners gets none", "points" not in stored("zone-old") or stored("zone-old")["points"] is None)

    # 7
    tri = pts((0, 0), (4, 0), (0, 4))
    r = client.patch(f"{base}/{zid}", headers=ADMIN, json={"points": tri})
    check(7, "new corners set the box", r.status_code == 200 and stored(zid).get("points") == tri and bounds(stored(zid)) == [0, 4, 0, 4] and zone_at(1, 1) == "Yard" and zone_at(3.5, 3.5) == "unknown", f"status={r.status_code}")
    r = client.patch(f"{base}/{zid}", headers=ADMIN, json={"name": "Yard 2"})
    check(7, "a new name leaves the corners", r.status_code == 200 and stored(zid).get("points") == tri and zone_at(1, 1) == "Yard 2")
    r = client.patch(f"{base}/{zid}", headers=ADMIN, json={"x_max": 5.0})
    check(7, "a box sent alone makes the zone that rectangle", r.status_code == 200 and stored(zid).get("points") is None and zone_at(4.5, 3.5) == "Yard 2", f"status={r.status_code}")

    # 8
    n = len(list(floor_ref.collection("zones").stream()))
    a = create("Two", pts((0, 0), (1, 1)))
    b = client.post(base, headers=ADMIN, json={"name": "Bad", "x_min": 0, "x_max": 1, "y_min": 0, "y_max": 1, "points": [{"x": 0, "y": 0}, {"x": "east", "y": 0}, {"x": 1, "y": 1}]})
    check(8, "two corners, or one that isn't a number -> 422, nothing saved",
          a.status_code == 422 and b.status_code == 422 and len(list(floor_ref.collection("zones").stream())) == n, f"{a.status_code}, {b.status_code}")

    # 9
    def docs():
        return {d.id: d.to_dict() for d in floor_ref.collection("zones").stream()}

    before = docs()
    flat = {"a double-click and one more": pts((2, 2), (2, 2), (6, 5)), "one corner three times": pts((2, 2), (2, 2), (2, 2)),
            "three on a slant": pts((1, 1), (3, 2), (5, 3)), "a double-click 4 cm apart": pts((2, 2), (2, 2.04), (6, 5))}
    codes = {name: (create("Flat", p).status_code, client.patch(f"{base}/{zid}", headers=ADMIN, json={"points": p}).status_code) for name, p in flat.items()}
    check(9, "corners all on one line -> 422 on POST and PATCH, nothing changed", set(codes.values()) == {(422, 422)} and docs() == before, f"{codes}")
    r = create("Flat", flat["three on a slant"])
    check(9, "the 422 says what's wrong", "on one line" in r.text, r.text[:160])
    strip, tie = create("Strip", pts((20, 1), (20.1, 1), (20.1, 9), (20, 9))), create("Tie", pts((22, 1), (26, 5), (26, 1), (22, 5)))
    check(9, "a 10 cm strip and an outline that crosses itself are saved", strip.status_code == 200 and tie.status_code == 200
          and zone_at(20.05, 5) == "Strip" and zone_at(25.5, 3) == "Tie" and zone_at(24, 1.5) == "unknown", f"{strip.status_code}, {tie.status_code}")
    few = [record(pts((0, 0), (10, 10))) for _ in range(3)]
    few[1].points, few[2].points = [], pts((1, 1))
    check(9, "a stored outline with 0, 1 or 2 corners is its box", all(z.contains(2, 8) and not z.contains(11, 5) for z in few))

    # 10
    for d in list(docs()):
        floor_ref.collection("zones").document(d).delete()
    create("Ell", pts((1, 1), (9, 1), (9, 3), (3, 3), (3, 9), (1, 9)))
    create("Notch", pts((4, 4), (8, 4), (8, 8), (4, 8)))
    create("Across", pts((2, 0), (6, 2), (5, 6)))
    check(10, "a zone in an L's notch gets its own name, inside the L's box", zone_at(7, 7) == "Notch" and zone_at(2, 8) == "Ell" and zone_at(8.5, 5) == "unknown",
          f"{zone_at(7, 7)}, {zone_at(2, 8)}, {zone_at(8.5, 5)}")
    order = [z["name"] for z in client.get(base, headers=ADMIN).json()]
    shared = {(4, 2): ("Ell", "Across"), (4.9, 4.5): ("Notch", "Across")}
    named = {p: (zone_at(*p), zone_utils.coordinate_to_zone(*p, B1, F1)) for p in shared}
    check(10, "where two overlap, the first listed names it, both ways of asking", all(named[p] == (min(two, key=order.index),) * 2 for p, two in shared.items()), f"listed {order}: {named}")

    # 11
    import io
    from types import SimpleNamespace
    import PIL.Image
    from utils import gemini_zone_detector as detector
    png = io.BytesIO()
    PIL.Image.new("RGB", (1000, 800), "white").save(png, format="PNG")
    reply = [{"name": "Bay", "risk_level": "high", "x_min": 0.1, "x_max": 0.4, "y_min": 0.2, "y_max": 0.6, "reasoning": "made up",
              "points": [{"x": 0.1, "y": 0.2}, {"x": 0.4, "y": 0.2}, {"x": 0.4, "y": 0.6}]},
             {"name": "Desk", "risk_level": "low", "x_min": 0.6, "x_max": 0.9, "y_min": 0.1, "y_max": 0.4, "reasoning": "made up"}]
    detector.requests = SimpleNamespace(get=lambda *a, **k: SimpleNamespace(content=png.getvalue(), raise_for_status=lambda: None))
    models = SimpleNamespace(generate_content=lambda **k: SimpleNamespace(text=json.dumps(reply)))
    detector.genai = SimpleNamespace(Client=lambda **k: SimpleNamespace(models=models))
    client.patch(f"/buildings/{B1}/floors/{F1}/scale", headers=ADMIN, json={"scale_pixels_per_meter": 50.0})
    for d in list(docs()):
        floor_ref.collection("zones").document(d).delete()
    r = client.post(f"{base}/ai-detect", headers=ADMIN)
    found = r.json() if r.status_code == 200 else []
    check(11, "AI suggestions are boxes in metres, without the corners the reply added", [[round(v, 6) for v in bounds(z)] for z in found] == [[2, 8, 3.2, 9.6], [12, 18, 1.6, 6.4]]
          and not any("points" in z for z in found), f"status={r.status_code} {[sorted(z) for z in found][:1]}")
    saved = [client.post(base, headers=ADMIN, json=z).status_code for z in found]
    check(11, "saved, an AI zone is its box", saved == [200, 200] and zone_at(2.5, 9) == "Bay" and zone_at(17, 6) == "Desk" and zone_at(10, 5) == "unknown", f"{saved} {zone_at(2.5, 9)}")
    fields = {"id", "floor_id", "name", "color", "is_high_risk", "risk_level", "x_min", "x_max", "y_min", "y_max", "created_at", "created_by"}
    check(11, "its document has the fields it had before 149, so an older backend still reads it", docs() and all(set(d) == fields for d in docs().values()), f"{[sorted(set(d) ^ fields) for d in docs().values()]}")

    # 12
    slant = pts((2.5, 1.25), (8.75, 2.31), (7.4, 6.62), (4.9, 4.07), (1.13, 5.48))
    for d in list(docs()):
        floor_ref.collection("zones").document(d).delete()
    sid = create("Slant", slant).json()["id"]
    on, off = [], []
    for a, b in zip(slant, slant[1:] + slant[:1]):
        dx, dy = b["x"] - a["x"], b["y"] - a["y"]
        n = (dx * dx + dy * dy) ** 0.5
        for k in range(1, 20):
            x, y = a["x"] + k / 20 * dx, a["y"] + k / 20 * dy
            on.append(zone_at(x, y))
            off.append(zone_at(x + 0.01 * dy / n, y - 0.01 * dx / n))   # the corners run clockwise on screen, so this is outward
    check(12, "every point along the edges is inside, and 1 cm outside them isn't", set(on) == {"Slant"} and set(off) == {"unknown"}, f"{len(on)} points, {on.count('unknown')} missed, {off.count('Slant')} too many")
    pixels = [(i * 9.7 + 3, j * 8.3 + 2) for i in range(60) for j in range(50)]

    def inside_at(scale):
        return [zone_at(px / scale, py / scale) for px, py in pixels]
    first = inside_at(50.0)
    same = {}
    for scale in (43.21, 61.7, 50.0):
        client.patch(f"/buildings/{B1}/floors/{F1}/scale", headers=ADMIN, json={"scale_pixels_per_meter": scale})
        same[scale] = sum(a != b for a, b in zip(first, inside_at(scale)))
    back = stored(sid)["points"]
    drift = max(max(abs(p["x"] - q["x"]), abs(p["y"] - q["y"])) for p, q in zip(back, slant))
    check(12, "after each recalibration the same pixels are inside, and going back moves no corner by 1 mm",
          set(same.values()) == {0} and 0 < first.count("Slant") < len(first) and drift < 0.001 and bounds(stored(sid)) == [min(p["x"] for p in back), max(p["x"] for p in back), min(p["y"] for p in back), max(p["y"] for p in back)],
          f"{len(pixels)} pixels, {first.count('Slant')} inside, differing {same}, drift {drift:.5f} m")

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
