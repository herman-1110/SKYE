import math
from typing import Annotated, List, Optional
from pydantic import AfterValidator, BaseModel, Field


class ZonePoint(BaseModel):
    x: float = Field(allow_inf_nan=False)
    y: float = Field(allow_inf_nan=False)


def _not_on_one_line(points: List[ZonePoint]) -> List[ZonePoint]:
    """Refuse corners that are all within 5 cm of one line (a corner clicked
    twice, a pixel apart, and one more): nothing to stand in, or to see. The zone editor
    checks the same before saving (isFlat in frontend/utils/zoneShape.ts)."""
    a = points[0]
    b = max(points, key=lambda p: math.hypot(p.x - a.x, p.y - a.y))
    length = math.hypot(b.x - a.x, b.y - a.y)
    if length == 0 or all(abs((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)) < 0.05 * length for p in points):
        raise ValueError("A zone needs at least three corners that aren't all on one line.")
    return points


# A zone's outline as drawn, in metres. When sent, the box is worked out from it.
Outline = Annotated[List[ZonePoint], Field(min_length=3, max_length=200), AfterValidator(_not_on_one_line)]


class ZoneCreateRequest(BaseModel):
    name: str
    color: str = "#3b82f633"
    is_high_risk: bool = False
    risk_level: str = "moderate"
    x_min: float
    x_max: float
    y_min: float
    y_max: float
    points: Optional[Outline] = None


class ZoneUpdateRequest(BaseModel):
    name: Optional[str] = None
    color: Optional[str] = None
    is_high_risk: Optional[bool] = None
    risk_level: Optional[str] = None
    x_min: Optional[float] = None
    x_max: Optional[float] = None
    y_min: Optional[float] = None
    y_max: Optional[float] = None
    points: Optional[Outline] = None
