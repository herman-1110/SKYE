from dataclasses import dataclass, field
from typing import Dict, List, Optional


@dataclass
class ZoneRecord:
    id: str
    floor_id: str
    name: str
    color: str            # hex with alpha e.g. "#ef444433"
    is_high_risk: bool
    x_min: float
    x_max: float
    y_min: float
    y_max: float
    created_at: str
    created_by: str
    risk_level: str = field(default="moderate")   # "high" | "moderate" | "low"
    # The outline as drawn, [{x, y}, ...] in metres; the box above is then its
    # bounds. None: the zone is the box (AI zones, and zones saved before 149).
    points: Optional[List[Dict[str, float]]] = None

    def contains(self, x: float, y: float) -> bool:
        """True if (x, y) is inside the zone, its edges included. An outline
        that crosses itself follows the even-odd rule, as the maps draw it."""
        if not (self.x_min <= x <= self.x_max and self.y_min <= y <= self.y_max):
            return False
        if not self.points or len(self.points) < 3:
            return True
        inside = False
        prev = self.points[-1]
        for cur in self.points:
            ax, ay, bx, by = prev["x"], prev["y"], cur["x"], cur["y"]
            cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
            if abs(cross) <= 1e-9 and min(ax, bx) <= x <= max(ax, bx) and min(ay, by) <= y <= max(ay, by):
                return True
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
                inside = not inside
            prev = cur
        return inside
