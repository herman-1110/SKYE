from dataclasses import dataclass, field
from itertools import combinations
from typing import Dict, Iterable, List, Optional

# Zones whose areas differ by no more than this count as equal (a 10 cm
# square): a recalibration rounds the corners to 0.1 mm, which mustn't swap two.
_EQUAL_AREA_M2 = 0.01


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

    @property
    def area(self) -> float:
        """The area contains() covers, in m2. The usual shoelace formula won't
        do for an outline that crosses itself: a bow-tie's halves cancel out.
        Between two heights where no edge ends or crosses another, the inside
        is a row of trapezoids, so its width halfway up times the height is exact."""
        if not self.points or len(self.points) < 3:
            return (self.x_max - self.x_min) * (self.y_max - self.y_min)
        edges = [(a["x"], a["y"], b["x"], b["y"])
                 for a, b in zip(self.points, self.points[1:] + self.points[:1]) if a["y"] != b["y"]]
        heights = {y for _, ay, _, by in edges for y in (ay, by)}
        for (ax, ay, bx, by), (cx, cy, dx, dy) in combinations(edges, 2):
            den = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx)
            if den:
                t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / den
                u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den
                if 0 < t < 1 and 0 < u < 1:
                    heights.add(ay + t * (by - ay))
        rows, total = sorted(heights), 0.0
        for low, high in zip(rows, rows[1:]):
            y = (low + high) / 2
            xs = sorted(ax + (y - ay) * (bx - ax) / (by - ay) for ax, ay, bx, by in edges if (ay > y) != (by > y))
            total += (high - low) * (sum(xs[1::2]) - sum(xs[::2]))
        return total


def smallest_first(zones: Iterable[ZoneRecord]) -> List[ZoneRecord]:
    """Zones by area, smallest first. Where some overlap, the first that holds
    a position names it, and the maps draw it on top (drawOrder in
    frontend/utils/zoneShape.ts). Of zones with equal areas the one created
    first comes first, then the lower id, so the order never changes by itself."""
    groups: List[List[ZoneRecord]] = []
    start = 0.0
    for area, zone in sorted(((z.area, z) for z in zones), key=lambda pair: pair[0]):
        if not groups or area - start > _EQUAL_AREA_M2:
            groups.append([])
            start = area
        groups[-1].append(zone)
    return [z for group in groups for z in sorted(group, key=lambda z: (str(z.created_at), z.id))]
