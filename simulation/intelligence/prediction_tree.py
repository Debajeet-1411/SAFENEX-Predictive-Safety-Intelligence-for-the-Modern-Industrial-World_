"""
prediction_tree.py — Multi-Branch Trajectory Prediction & Lead Time Engine

Projects future branching trajectories based on the current state of the industrial facility.
Evaluates time-to-breach, probability distributions, and preventative interventions across branches.
"""

from typing import Dict, Any, List

class PredictionTreeEngine:
    def __init__(self):
        pass

    def evaluate_branches(self, timeline_state: Dict[str, Any]) -> Dict[str, Any]:
        """
        Projects 3 distinct forward branches (Nominal, Escalating, Critical) from the current minute.
        Returns probabilities, lead times, and specific interventions to intercept the critical trajectory.
        """
        minute = timeline_state.get("minute", 0.0)
        z1_data = timeline_state.get("zone_telemetry", {}).get("Z1", {})
        z3_data = timeline_state.get("zone_telemetry", {}).get("Z3", {})
        
        co_val = z1_data.get("CO", 12.0)
        ch4_val = z1_data.get("CH4", 0.2)
        h2s_val = z3_data.get("H2S", 1.5)
        permits = timeline_state.get("active_permits", [])
        
        has_hot_work = any(p["permit_type"] == "Hot Work" and "ACTIVE" in p["status"] for p in permits)
        has_confined = any(p["permit_type"] == "Confined Space" and "ACTIVE" in p["status"] for p in permits)

        # Calculate time-to-breach based on current trajectory
        # Critical CO threshold = 150 ppm, Danger threshold = 80 ppm
        # Critical H2S threshold = 50 ppm
        slope_co = 1.8 if minute >= 30.0 else (0.9 if minute >= 15.0 else 0.1)
        slope_h2s = 1.0 if minute >= 30.0 else (0.5 if minute >= 15.0 else 0.05)

        time_to_co_danger = max(0.0, (80.0 - co_val) / slope_co) if co_val < 80.0 else 0.0
        time_to_co_critical = max(0.0, (150.0 - co_val) / slope_co) if co_val < 150.0 else 0.0
        time_to_h2s_critical = max(0.0, (50.0 - h2s_val) / slope_h2s) if h2s_val < 50.0 else 0.0

        # Branch probabilities change based on compound factors and timeline progress
        if minute < 15.0:
            prob_a, prob_b, prob_c = 0.85, 0.12, 0.03
            active_branch_id = "branch_a"
        elif minute < 30.0:
            prob_a, prob_b, prob_c = 0.45, 0.45, 0.10
            active_branch_id = "branch_b" if has_hot_work else "branch_a"
        elif minute < 45.0:
            prob_a, prob_b, prob_c = 0.15, 0.50, 0.35
            active_branch_id = "branch_c" if (has_hot_work and has_confined) else "branch_b"
        else:
            prob_a, prob_b, prob_c = 0.05, 0.25, 0.70
            active_branch_id = "branch_c"

        branches = [
            {
                "branch_id": "branch_a",
                "name": "Branch A: Nominal & Controlled Recovery",
                "status": "SAFE",
                "probability": round(prob_a * 100, 1),
                "description": "Exhaust fan damper maintenance completes on schedule; ventilation clears accumulated CO and CH4. Hot work finishes without spark ignition.",
                "projected_co_ppm": round(max(10.0, co_val - 15.0), 1),
                "lead_time_minutes": None,
                "risk_score": 18.0,
                "interventions_required": ["Continue normal supervisory monitoring of Shift B->C handoff."]
            },
            {
                "branch_id": "branch_b",
                "name": "Branch B: Escalating Gas Accumulation & Maintenance Overlap",
                "status": "WARNING",
                "probability": round(prob_b * 100, 1),
                "description": f"Exhaust fan damper remains restricted. CO rises at {round(slope_co,1)} ppm/min in Zone Z1 while Hot Work permit PTW-8834 introduces ignition sources.",
                "projected_co_ppm": round(co_val + (slope_co * 15.0), 1),
                "lead_time_minutes": round(time_to_co_danger, 1) if time_to_co_danger > 0 else 0.0,
                "risk_score": 68.0,
                "interventions_required": [
                    "Immediately suspend Hot Work permit PTW-8834 in Zone Z1.",
                    "Increase supplementary blower fan speed to 100% in Coke Oven Battery West.",
                    "Alert shift supervisor regarding supervisory gap during Shift C handoff."
                ]
            },
            {
                "branch_id": "branch_c",
                "name": "Branch C: Critical Explosion & Confined Space Entrapment",
                "status": "CRITICAL",
                "probability": round(prob_c * 100, 1),
                "description": f"Compound disaster trajectory: Hot work welding sparks ignite pocket of methane/CO ({round(ch4_val,2)}% CH4) in Zone Z1 while H2S ({round(h2s_val,1)} ppm) entraps workers inside By-Product Pit Z3.",
                "projected_co_ppm": round(co_val + (slope_co * 25.0), 1),
                "lead_time_minutes": round(time_to_co_critical, 1) if time_to_co_critical > 0 else 0.0,
                "risk_score": 96.0,
                "interventions_required": [
                    "TRIGGER EMERGENCY PROTOCOL: Initiate immediate evacuation of Zone Z1 and Z3.",
                    "Auto-revoke all active Hot Work and Confined Space permits across Coke Oven area.",
                    "Dispatch Emergency Responder W30 (Chetan Bhagat) to By-Product Pit Z3 with SCBA breathing gear.",
                    "Engage automatic deluge fire suppression interlocks."
                ]
            }
        ]

        # Determine overall prediction summary
        if active_branch_id == "branch_c":
            summary = f"🚨 CRITICAL ALERT: Plant is currently traversing Branch C. Lead time to explosive gas threshold is {round(time_to_co_critical, 1)} minutes. Immediate permit revocation required."
        elif active_branch_id == "branch_b":
            summary = f"⚠️ WARNING: Plant is traversing Branch B. Gas levels accumulating due to damper maintenance during shift changeover. Lead time to danger threshold is {round(time_to_co_danger, 1)} minutes."
        else:
            summary = "✅ NOMINAL: Plant is on safe Branch A trajectory. Gas levels and permit activities within safe margins."

        return {
            "current_minute": minute,
            "active_branch_id": active_branch_id,
            "prediction_summary": summary,
            "lead_time_to_critical_incident": round(time_to_co_critical, 1),
            "branches": branches
        }
