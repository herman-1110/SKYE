import sys

# Prompt 126: reconfigure before any other import, so this is active before
# anything in the app (including transitively-imported modules) gets a
# chance to print. Removes the need for the $env:PYTHONIOENCODING=utf-8
# manual step and covers every print site, including ones not yet found —
# see [OMADA]'s raw dump / [SIM]'s box-drawing prints / floor_service.py's
# calibration arrow for the sites known today. hasattr guard: under some
# runners sys.stdout is replaced by an object without reconfigure(), and
# this must never be what stops the backend starting.
for _stream in (sys.stdout, sys.stderr):
    if hasattr(_stream, "reconfigure"):
        _stream.reconfigure(encoding="utf-8")

# Prompt 128: durable capture log. Everything that reaches stdout/stderr is
# also written to backend/logs/skye-<UTC timestamp>.log (UTF-8, rotating), so
# a field capture no longer depends on the operator piping through
# Tee-Object — the failure that lost the 10 Sep calibration log. Installed
# straight after the reconfigure above so prints made while the rest of the
# app imports are captured too. Console output is unchanged.
from pathlib import Path

from utils.capture_log import install_capture_log

install_capture_log(Path(__file__).resolve().parent / "logs")

import asyncio
import logging
from contextlib import asynccontextmanager

import firebase_admin
from firebase_admin import credentials
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

from config.settings import settings
from middleware.error_handler import register_exception_handlers
from middleware.request_logger import RequestLoggerMiddleware
from routes.alert_routes import router as alert_router
from routes.auth_routes import router as auth_router
from routes.beacon_routes import router as beacon_router
from routes.building_routes import router as building_router
from routes.floor_routes import router as floor_router
from routes.health_routes import router as health_router
from routes.report_routes import router as report_router
from routes.safety_settings_routes import router as safety_settings_router
from routes.telemetry_routes import router as telemetry_router
from routes.omada_telemetry import router as omada_telemetry_router
from routes.simulation_routes import cancel_running_simulation, router as simulation_router
from routes.user_routes import router as user_router
from routes.vigi_routes import router as vigi_router
from routes.zone_routes import router as zone_router
from services import live_view_service
from services.camera_detection_buffer import detection_buffer
from services.camera_discovery_service import camera_discovery_service
from services.camera_health_service import camera_health_service
from services.ghost_patrol_service import ghost_patrol_service
from services.safety_service import safety_service
from services.simulation_cleanup import all_simulated_position_keys, remove_positions
from services.vigi_service import vigi_service
from utils.limiter import limiter
from utils.log_redaction import install_log_redaction

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

# Prompt 131 A1: the camera's alarm path holds a secret, so no log line may
# show it - uvicorn's access log, request_logger and slowapi all log paths.
# After basicConfig so root's handler exists; uvicorn configured its own
# loggers before importing this module.
install_log_redaction()

_MAX_BODY_BYTES = 1_048_576  # 1 MB
_MAN_DOWN_STALE_TICK_S = 60.0


async def _man_down_stale_loop() -> None:
    """Background sweep for signal-loss man-down: fires independently of the
    telemetry path, so a beacon that goes silent (battery death, lost coverage,
    or destroyed in the incident itself) still gets caught.

    Multi-worker note: _stale_alerted (in safety_service) is per-process
    in-memory state. Under --reload (single worker, the current documented
    startup) this runs once. Under gunicorn/uvicorn with N workers it would
    run N times and produce N duplicate alerts per beacon — not an issue today,
    but worth revisiting the moment this is productionised behind >1 worker.
    """
    while True:
        try:
            await asyncio.sleep(_MAN_DOWN_STALE_TICK_S)
            fired = await asyncio.to_thread(safety_service.check_man_down_stale)
            if fired:
                logging.info(
                    "[SAFETY] signal-loss man-down: %d alert(s) — %s",
                    len(fired),
                    # positioning_offline (Prompt 136) has no person
                    ", ".join(a.person_id or a.alert_type for a in fired),
                )
        except asyncio.CancelledError:
            raise
        except Exception:
            logging.exception("[SAFETY] man-down stale sweep failed, will retry next tick")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Prompt 131: camera detections live in memory, so readers need to know
    # when this process started.
    detection_buffer.mark_process_start()
    if not vigi_service.secret_configured():
        logging.warning("[VIGI] VIGI_ALARM_PATH_SECRET is unset or shorter than 24 characters: "
                        "/vigi/alarm/ answers 404 to everything")
    # Prompt 135 (SEC-01): say once that the AP ingest takes any source address.
    if not settings.OMADA_INGEST_ALLOWED_IPS:
        logging.warning("[OMADA] OMADA_INGEST_ALLOWED_IPS is not set: /telemetry/omada accepts "
                        "AP reports from any address")
    # Prompt 132: bring go2rtc's live-view config in line with the camera
    # registry. Written only if it changed, so --reload restarts don't make
    # start.ps1 relaunch go2rtc.
    await asyncio.to_thread(live_view_service.refresh_config)
    # Prompt 135 (COR-05): no simulation can be running yet, so any simulated
    # person still in /positions is a leftover from a hard kill. Remove them
    # before the signal-loss loop below can raise a man-down for them.
    await remove_positions(all_simulated_position_keys(), "startup")
    tasks = [
        asyncio.create_task(_man_down_stale_loop()),
        asyncio.create_task(camera_health_service.liveness_loop()),
        asyncio.create_task(camera_health_service.openapi_loop()),
        # Prompt 131b: one discovery round now, then every VIGI_DISCOVERY_INTERVAL_S (0 = off).
        asyncio.create_task(camera_discovery_service.discovery_loop()),
    ]
    # Prompt 133: check patrol visits against the checkpoints' cameras.
    if settings.GHOST_PATROL_ENABLED:
        tasks.append(asyncio.create_task(ghost_patrol_service.loop()))
        logging.info("[GHOST] Ghost Patrol is on: an alert after %g s at a checkpoint with no person in view "
                     "(%g s allowed around each people event)", settings.GHOST_PATROL_UNSEEN_S, settings.GHOST_PATROL_PAD_S)
    else:
        logging.info("[GHOST] Ghost Patrol is off (GHOST_PATROL_ENABLED)")
    yield
    # Prompt 135 (CON-04): stop a running simulation first, while the loop and
    # the thread pool still run, so its finally block removes its people.
    await cancel_running_simulation(timeout=8.0)
    for task in tasks:
        task.cancel()
    for task in tasks:
        try:
            await task
        except asyncio.CancelledError:
            pass


class MaxBodySizeMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > _MAX_BODY_BYTES:
            return JSONResponse(status_code=413, content={"detail": "Payload too large"})
        return await call_next(request)


def create_app() -> FastAPI:
    cred = credentials.Certificate(settings.FIREBASE_KEY_PATH)
    firebase_admin.initialize_app(cred, {"databaseURL": settings.FIREBASE_RTDB_URL})

    # Idempotently migrate the hardcoded beacon seed into Firestore.
    from repositories.beacon_repository import beacon_repository
    seeded = beacon_repository.seed_from_legacy()
    if seeded:
        logging.info("[SEED] migrated %d legacy beacon(s) into Firestore", seeded)

    # Idempotently seed the safety-settings doc from settings.py defaults.
    from repositories.safety_settings_repository import safety_settings_repository
    safety_settings_repository.seed_defaults()

    # Idempotently backfill an owner for deployments that already had an admin
    # before the owner role existed — promotes the earliest-registered admin.
    from repositories.user_repository import user_repository
    promoted_uid = user_repository.ensure_owner_exists()
    if promoted_uid:
        logging.info("[SEED] promoted existing admin %s to owner (no owner found)", promoted_uid)

    app = FastAPI(title="SKYE Sentinel-AI", version="0.1.0", lifespan=lifespan)

    # Rate limiting
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    app.add_middleware(SlowAPIMiddleware)

    # CORS — restricted to local dev origins
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )

    app.add_middleware(MaxBodySizeMiddleware)
    app.add_middleware(RequestLoggerMiddleware)

    register_exception_handlers(app)

    # Public
    app.include_router(auth_router)

    # Omada-token protected
    app.include_router(telemetry_router)
    app.include_router(omada_telemetry_router)

    # VIGI camera Alarm Server push: unprefixed like /telemetry/omada; the
    # secret path segment is the credential (Prompt 131 T4)
    app.include_router(vigi_router)

    # Routers below enforce auth per-route via Depends(require_auth/require_admin).
    # No router-level dependencies= is applied here — check the route, not this comment.
    app.include_router(alert_router)
    app.include_router(beacon_router)
    app.include_router(building_router)
    app.include_router(floor_router)
    app.include_router(health_router)
    app.include_router(zone_router)
    app.include_router(report_router)
    app.include_router(safety_settings_router)
    app.include_router(user_router)
    app.include_router(simulation_router)

    return app


app = create_app()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=settings.PORT, reload=settings.DEBUG)
