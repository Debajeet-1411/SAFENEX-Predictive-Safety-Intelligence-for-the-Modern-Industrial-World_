"""
timeline_generator.py — 1-Hour Industrial Safety Simulation Timeline Generator

Generates a 60-minute realistic timeline of operational events, shift handoffs, permit issuances,
and sensor drift across the 20 zones of the steel plant. Specifically models the compound risk
conditions (maintenance + hot work + shift changeover + gas drift) that precede industrial incidents.
"""

from typing import Dict, Any, List
import math

class TimelineGenerator:
    def __init__(self):
        self.current_minute = 0.0
        self.duration_minutes = 60.0
        self.shift_name = "Shift B (14:00 - 22:00)"
        self.active_events_log: List[Dict[str, Any]] = []
        self.reset()

    def reset(self):
        self.current_minute = 0.0
        self.shift_name = "Shift B (14:00 - 22:00)"
        self.active_events_log = [
            {"minute": 0.0, "type": "INFO", "zone_id": "GLOBAL", "title": "Shift B Operations Normal", "desc": "All 20 zones nominal. 30 workers active across production, utility, and maintenance bays."}
        ]

    def step(self, dt_minutes: float = 1.0) -> Dict[str, Any]:
        """Advances the timeline by dt_minutes and returns the state profile at that instant."""
        self.current_minute = min(self.duration_minutes, self.current_minute + dt_minutes)
        return self.get_state_at(self.current_minute)

    def jump_to(self, target_minute: float) -> Dict[str, Any]:
        """Jumps directly to a specific minute in the 1-hour timeline."""
        self.current_minute = max(0.0, min(self.duration_minutes, target_minute))
        return self.get_state_at(self.current_minute)

    def get_state_at(self, minute: float) -> Dict[str, Any]:
        """
        Returns the complete simulated operational profile at `minute` (0.0 to 60.0).
        """
        # Determine Shift State
        if minute < 20.0:
            self.shift_name = "Shift B (14:00 - 22:00)"
            shift_status = "Nominal Operations"
            fatigue_idx = 35.0 + (minute * 0.5)
        elif minute < 35.0:
            self.shift_name = "Shift Changeover (B -> C)"
            shift_status = "Shift Handoff in Progress — Supervisory gap possible"
            fatigue_idx = 65.0
        else:
            self.shift_name = "Shift C (22:00 - 06:00)"
            shift_status = "Night Shift Active"
            fatigue_idx = 50.0 + ((minute - 35.0) * 0.8)

        # Calculate dynamic sensor drift profiles per zone
        # Z1 (Coke Oven Battery East) & Z3 (By-Product Pit) experience compound drift
        z1_co = 12.0
        z1_ch4 = 0.2
        z3_co = 10.0
        z3_h2s = 1.5

        if minute >= 15.0 and minute < 30.0:
            # Exhaust damper maintenance begins; slight gas accumulation
            progress = (minute - 15.0) / 15.0
            z1_co = 12.0 + (28.0 * progress)    # Rises to 40 ppm (Warning)
            z1_ch4 = 0.2 + (0.8 * progress)     # Rises to 1.0%
            z3_co = 10.0 + (25.0 * progress)    # Rises to 35 ppm
            z3_h2s = 1.5 + (8.5 * progress)     # Rises to 10 ppm (Warning)
        elif minute >= 30.0 and minute < 45.0:
            # Maintenance hot work active during shift changeover; gas drift accelerates
            progress = (minute - 30.0) / 15.0
            z1_co = 40.0 + (45.0 * progress)    # Rises to 85 ppm (Danger threshold breached!)
            z1_ch4 = 1.0 + (1.2 * progress)     # Rises to 2.2%
            z3_co = 35.0 + (50.0 * progress)    # Rises to 85 ppm
            z3_h2s = 10.0 + (15.0 * progress)   # Rises to 25 ppm (Danger)
        elif minute >= 45.0:
            # Critical escalation without AI intervention
            progress = min(1.0, (minute - 45.0) / 15.0)
            z1_co = 85.0 + (85.0 * progress)    # Rises to 170 ppm (Critical!)
            z1_ch4 = 2.2 + (2.3 * progress)     # Rises to 4.5% (LEL approaching!)
            z3_co = 85.0 + (75.0 * progress)    # Rises to 160 ppm
            z3_h2s = 25.0 + (25.0 * progress)   # Rises to 50 ppm (Critical toxic hazard)

        # Active Permits Profile
        active_permits = []
        if minute >= 10.0 and minute < 55.0:
            active_permits.append({
                "id": "PTW-2026-8821",
                "permit_type": "Cold Work",
                "zone_id": "Z1",
                "status": "ACTIVE",
                "description": "Exhaust fan seal inspection and damper calibration"
            })
        if minute >= 25.0 and minute < 50.0:
            active_permits.append({
                "id": "PTW-2026-8834",
                "permit_type": "Hot Work",
                "zone_id": "Z1",
                "status": "ACTIVE" if minute < 45.0 else "SUSPENDED (AI Alert)",
                "description": "Structural bracket welding on top battery rail near Coke Oven East"
            })
        if minute >= 30.0 and minute < 55.0:
            active_permits.append({
                "id": "PTW-2026-8840",
                "permit_type": "Confined Space",
                "zone_id": "Z3",
                "status": "ACTIVE" if minute < 42.0 else "SUSPENDED (AI Alert)",
                "description": "Slag drainage valve replacement inside By-Product Recovery Pit"
            })

        # Generate Timeline Log Entry if milestone reached
        self._update_milestone_log(minute, z1_co, z3_h2s)

        return {
            "minute": round(minute, 1),
            "shift_name": self.shift_name,
            "shift_status": shift_status,
            "avg_worker_fatigue": round(fatigue_idx, 1),
            "zone_telemetry": {
                "Z1": {"CO": round(z1_co, 1), "CH4": round(z1_ch4, 2), "O2": 20.8},
                "Z2": {"CO": round(z1_co * 0.4, 1), "CH4": round(z1_ch4 * 0.3, 2), "O2": 20.9},
                "Z3": {"CO": round(z3_co, 1), "H2S": round(z3_h2s, 1), "O2": round(20.9 - (progress * 1.2 if minute >= 45 else 0), 1)},
                "Z7": {"CO": round(15.0 + math.sin(minute * 0.2) * 5.0, 1), "Press": 2.4, "O2": 20.9},
            },
            "active_permits": active_permits,
            "milestone_events": self.active_events_log
        }

    def _update_milestone_log(self, minute: float, z1_co: float, z3_h2s: float):
        # Add milestones as they are reached
        existing_minutes = [e["minute"] for e in self.active_events_log]
        
        if minute >= 15.0 and 15.0 not in existing_minutes:
            self.active_events_log.insert(0, {
                "minute": 15.0, "type": "WARNING", "zone_id": "Z1",
                "title": "Damper Maintenance Initiated",
                "desc": "Exhaust fan seals undergoing cold work inspection. Gas evacuation rate reduced by 35%."
            })
        if minute >= 25.0 and 25.0 not in existing_minutes:
            self.active_events_log.insert(0, {
                "minute": 25.0, "type": "WARNING", "zone_id": "Z1",
                "title": "Hot Work Permit PTW-8834 Approved",
                "desc": "Welding permitted on top battery rail near Coke Oven East right as Shift B->C handoff begins."
            })
        if minute >= 35.0 and 35.0 not in existing_minutes:
            self.active_events_log.insert(0, {
                "minute": 35.0, "type": "DANGER", "zone_id": "Z1/Z3",
                "title": "Compound Risk Threshold Crossed",
                "desc": f"CO levels hit {round(z1_co)} ppm in Z1 during active Hot Work permit and Confined Space entry in Z3."
            })
        if minute >= 45.0 and 45.0 not in existing_minutes:
            self.active_events_log.insert(0, {
                "minute": 45.0, "type": "CRITICAL", "zone_id": "Z1/Z3",
                "title": "Explosive Atmosphere Lead-Time Alert",
                "desc": "Without AI intervention, compound risk reaches 95%. Gas explosion & worker entrapment projected within 12 minutes."
            })
