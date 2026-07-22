"""
permit_agent.py — Manages dynamic work permits.
"""

from typing import Dict, Any, List

class PermitAgent:
    def __init__(self, event_manager):
        self.event_manager = event_manager

    def evaluate(self, risk_profiles: Dict[str, Any]):
        """Revokes permits if a zone becomes too dangerous."""
        for zone_id, profile in risk_profiles.items():
            if profile.risk_score > 70.0:
                # High risk: revoke hot work and confined space permits
                permits = self.event_manager.get_permits_in_zone(zone_id)
                for p in permits:
                    if p.is_high_risk_type:
                        self.event_manager.revoke_permit(p.id, "Auto-revoked by PermitAgent due to high risk.")
