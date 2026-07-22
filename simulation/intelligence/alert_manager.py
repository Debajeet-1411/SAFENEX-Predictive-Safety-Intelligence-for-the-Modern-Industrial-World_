"""
alert_manager.py — Centralized Alert Coordinator

Filters, aggregates, and prioritizes alerts from the Risk Engine.
"""

from typing import List, Dict, Any

class AlertManager:
    def __init__(self):
        self.active_alerts: List[Dict[str, Any]] = []
        self.archived_alerts: List[Dict[str, Any]] = []

    def process_risk_profiles(self, profiles: Dict[str, Any]):
        """Receives profiles from RiskEngine.tick() and extracts critical events."""
        self.active_alerts.clear()
        
        for zone_id, profile in profiles.items():
            for alert in profile.alerts:
                # We only want to bubble up medium/high/critical alerts to the HUD
                if alert.severity.name in ("HIGH", "CRITICAL"):
                    self.active_alerts.append({
                        "zone_id": zone_id,
                        "title": alert.title,
                        "severity": alert.severity.name,
                        "explanation": alert.explanation,
                        "action": alert.recommended_action
                    })

    def get_critical_alerts(self) -> List[Dict[str, Any]]:
        return [a for a in self.active_alerts if a["severity"] == "CRITICAL"]
        
    def get_high_alerts(self) -> List[Dict[str, Any]]:
        return [a for a in self.active_alerts if a["severity"] == "HIGH"]
