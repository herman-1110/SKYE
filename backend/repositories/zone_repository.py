from typing import Any, Dict, List, Optional

from firebase_admin import firestore

from models.zone import ZoneRecord, smallest_first


class ZoneRepository:
    _BUILDINGS = "buildings"
    _FLOORS = "floors"
    _ZONES = "zones"

    def _db(self):
        return firestore.client()

    def _col(self, building_id: str, floor_id: str):
        return (
            self._db()
            .collection(self._BUILDINGS)
            .document(building_id)
            .collection(self._FLOORS)
            .document(floor_id)
            .collection(self._ZONES)
        )

    def save(self, building_id: str, floor_id: str, zone: ZoneRecord) -> ZoneRecord:
        # A zone that is its box gets no points field, as before Prompt 149:
        # a backend from before skips a document that has one.
        data = {k: v for k, v in zone.__dict__.items() if k != "points" or v}
        self._col(building_id, floor_id).document(zone.id).set(data)
        return zone

    def get_all(self, building_id: str, floor_id: str) -> List[ZoneRecord]:
        """The floor's zones, smallest first: whoever looks for the zone a
        position is in takes the first that holds it."""
        docs = self._col(building_id, floor_id).stream()
        results = []
        for doc in docs:
            data = doc.to_dict()
            try:
                zone = ZoneRecord(**data)
                zone.area   # raises when a bound or a corner isn't a number
                results.append(zone)
            except (KeyError, TypeError):
                pass
        return smallest_first(results)

    def update(
        self,
        building_id: str,
        floor_id: str,
        zone_id: str,
        fields: Dict[str, Any],
    ) -> Optional[ZoneRecord]:
        ref = self._col(building_id, floor_id).document(zone_id)
        ref.update(fields)
        doc = ref.get()
        return ZoneRecord(**doc.to_dict()) if doc.exists else None

    def delete(self, building_id: str, floor_id: str, zone_id: str) -> None:
        self._col(building_id, floor_id).document(zone_id).delete()


zone_repository = ZoneRepository()
