export interface ZoneRecord {
  id: string;
  floor_id: string;
  name: string;
  color: string;          // hex with alpha e.g. "#ef444433"
  is_high_risk: boolean;
  risk_level: "high" | "moderate" | "low";
  x_min: number;
  x_max: number;
  y_min: number;
  y_max: number;
  /** The outline as drawn, in metres; the box above is its bounds. Absent or
   *  null: the zone is the box (AI zones, and zones saved before Prompt 149). */
  points?: { x: number; y: number }[] | null;
  created_at: string;
  created_by: string;
}
