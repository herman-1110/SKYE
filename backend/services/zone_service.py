import uuid
from typing import Any, Dict, List

from models.zone import ZoneRecord
from repositories.floor_repository import floor_repository
from repositories.zone_repository import zone_repository
from utils.gemini_zone_detector import detect_zones_from_image
from utils.timestamp_utils import utcnow_iso


_BOX = ("x_min", "x_max", "y_min", "y_max")


def _bounds(points: List[Dict[str, float]]) -> Dict[str, float]:
    """The box around an outline."""
    xs = [p["x"] for p in points]
    ys = [p["y"] for p in points]
    return {"x_min": min(xs), "x_max": max(xs), "y_min": min(ys), "y_max": max(ys)}


class ZoneService:

    def get_zones(self, building_id: str, floor_id: str) -> List[ZoneRecord]:
        return zone_repository.get_all(building_id, floor_id)

    def create_zone(
        self,
        building_id: str,
        floor_id: str,
        data: Dict[str, Any],
        user_id: str,
    ) -> ZoneRecord:
        points = data.get("points")
        box = _bounds(points) if points else data
        zone = ZoneRecord(
            id=str(uuid.uuid4()),
            floor_id=floor_id,
            name=data["name"],
            color=data.get("color", "#3b82f633"),
            is_high_risk=bool(data.get("is_high_risk", False)),
            risk_level=str(data.get("risk_level", "moderate")),
            x_min=float(box["x_min"]),
            x_max=float(box["x_max"]),
            y_min=float(box["y_min"]),
            y_max=float(box["y_max"]),
            created_at=utcnow_iso(),
            created_by=user_id,
            points=points,
        )
        result = zone_repository.save(building_id, floor_id, zone)
        self._invalidate_positioning_cache()
        return result

    def update_zone(
        self,
        building_id: str,
        floor_id: str,
        zone_id: str,
        data: Dict[str, Any],
        user_id: str,
    ) -> ZoneRecord:
        fields = {k: v for k, v in data.items() if v is not None}
        # The outline and its box go together: new corners set the box, and a
        # box sent alone makes the zone that rectangle.
        if "points" in fields:
            fields.update(_bounds(fields["points"]))
        elif any(k in fields for k in _BOX):
            fields["points"] = None
        result = zone_repository.update(building_id, floor_id, zone_id, fields)
        if result is None:
            raise ValueError(f"Zone {zone_id} not found")
        self._invalidate_positioning_cache()
        return result

    def delete_zone(
        self,
        building_id: str,
        floor_id: str,
        zone_id: str,
        user_id: str,
    ) -> None:
        zone_repository.delete(building_id, floor_id, zone_id)
        self._invalidate_positioning_cache()

    def _invalidate_positioning_cache(self) -> None:
        # local import: keeps zone_service<->positioning_service decoupled at module-load time
        from services.positioning_service import positioning_service
        positioning_service.invalidate_scale_cache()

    def ai_detect_zones(self, building_id: str, floor_id: str) -> List[dict]:
        floor = floor_repository.get_by_id(building_id, floor_id)
        if not floor:
            raise ValueError("Floor not found")
        scale = floor.scale_pixels_per_meter
        if not scale:
            raise ValueError("Floor must be calibrated before AI detection")
        zones = detect_zones_from_image(floor.url, float(scale))
        # A suggestion is its box, which the editor moves and resizes. Corners
        # the model adds unasked would be in its own units, and would win.
        return [{k: v for k, v in zone.items() if k != "points"} for zone in zones]


zone_service = ZoneService()
