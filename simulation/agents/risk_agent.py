"""
risk_agent.py — Evaluates plant-wide risk and triggers global states.
"""

from typing import Dict, Any

class RiskAgent:
    def __init__(self, alert_manager):
        self.alert_manager = alert_manager
        self.global_emergency = False
        self.emergency_zone = None

    def evaluate(self):
        """Analyzes active alerts to determine if global emergency must be declared."""
        criticals = self.alert_manager.get_critical_alerts()
        
        if len(criticals) > 0:
            self.global_emergency = True
            # For simplicity, focus emergency on the first critical zone
            self.emergency_zone = criticals[0]["zone_id"]
        else:
            self.global_emergency = False
            self.emergency_zone = None
            
    def get_status(self) -> Dict[str, Any]:
        return {
            "is_emergency": self.global_emergency,
            "emergency_zone": self.emergency_zone
        }
