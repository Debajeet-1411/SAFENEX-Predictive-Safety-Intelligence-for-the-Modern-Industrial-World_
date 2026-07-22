from typing import Dict, Any
from event_bus import EventBus
from schemas import (
    WorkerMovementEvent, WorkerFatigueEvent, SensorReadingEvent,
    PermitEventUpdate, MaintenanceEventUpdate, RiskAlertEvent,
    ZoneRiskProfileEvent, IncidentEvent
)

class StateStore:
    """
    Subscribes to all simulation events and maintains the current snapshot of the plant.
    This snapshot acts as the "source of truth" for the FastAPI REST endpoints.
    """
    def __init__(self, event_bus: EventBus):
        self.event_bus = event_bus
        
        # State containers
        self.workers: Dict[str, Any] = {}
        self.sensors: Dict[str, Any] = {}
        self.permits: Dict[str, Any] = {}
        self.maintenance: Dict[str, Any] = {}
        self.zones: Dict[str, Any] = {}
        self.active_incidents: Dict[str, Any] = {}
        
        # Subscribe to topics
        self.event_bus.subscribe("worker_movement", self._on_worker_movement)
        self.event_bus.subscribe("worker_fatigue", self._on_worker_fatigue)
        self.event_bus.subscribe("sensor_readings", self._on_sensor_reading)
        self.event_bus.subscribe("permit_updates", self._on_permit_update)
        self.event_bus.subscribe("maintenance_updates", self._on_maintenance_update)
        self.event_bus.subscribe("risk_alerts", self._on_risk_alert)
        self.event_bus.subscribe("zone_risk_profiles", self._on_zone_risk_profile)
        self.event_bus.subscribe("incidents", self._on_incident)

    def _on_worker_movement(self, event: WorkerMovementEvent):
        if event.worker_id not in self.workers:
            self.workers[event.worker_id] = {}
        self.workers[event.worker_id].update({
            "zone_id": event.zone_id,
            "x": event.x,
            "y": event.y,
            "status": event.status,
            "task_name": event.task_name,
            "last_updated": event.timestamp
        })

    def _on_worker_fatigue(self, event: WorkerFatigueEvent):
        if event.worker_id not in self.workers:
            self.workers[event.worker_id] = {}
        self.workers[event.worker_id].update({
            "fatigue_level": event.fatigue_level,
            "state": event.state,
            "last_updated": event.timestamp
        })

    def _on_sensor_reading(self, event: SensorReadingEvent):
        self.sensors[event.sensor_id] = {
            "zone_id": event.zone_id,
            "value": event.value,
            "unit": event.unit,
            "level": event.level,
            "last_updated": event.timestamp
        }

    def _on_permit_update(self, event: PermitEventUpdate):
        self.permits[event.permit_id] = {
            "permit_type": event.permit_type,
            "zone_id": event.zone_id,
            "status": event.status,
            "last_updated": event.timestamp
        }

    def _on_maintenance_update(self, event: MaintenanceEventUpdate):
        self.maintenance[event.maintenance_id] = {
            "equipment_id": event.equipment_id,
            "zone_id": event.zone_id,
            "status": event.status,
            "last_updated": event.timestamp
        }

    def _on_risk_alert(self, event: RiskAlertEvent):
        # We can store alerts by zone_id
        if event.zone_id not in self.zones:
            self.zones[event.zone_id] = {"alerts": []}
        
        # For simplicity in this state store, keep the latest 10 alerts per zone
        alerts = self.zones[event.zone_id].get("alerts", [])
        alerts.insert(0, {
            "severity": event.severity,
            "rule_id": event.rule_id,
            "title": event.title,
            "explanation": event.explanation,
            "timestamp": event.timestamp
        })
        self.zones[event.zone_id]["alerts"] = alerts[:10]

    def _on_zone_risk_profile(self, event: ZoneRiskProfileEvent):
        if event.zone_id not in self.zones:
            self.zones[event.zone_id] = {}
        self.zones[event.zone_id].update({
            "risk_score": event.risk_score,
            "severity": event.severity,
            "active_alert_count": event.active_alert_count,
            "worker_count": event.worker_count,
            "last_updated": event.timestamp
        })

    def _on_incident(self, event: IncidentEvent):
        self.active_incidents[event.incident_id] = {
            "zone_id": event.zone_id,
            "severity": event.severity,
            "contributing_factors": event.contributing_factors,
            "recommended_actions": event.recommended_actions,
            "timestamp": event.timestamp
        }

    def update_intelligence_snapshot(self, timeline_state: Dict[str, Any], prediction_tree: Dict[str, Any], ai_analysis: Dict[str, Any]):
        """Updates the stored timeline and AI intelligence snapshots."""
        self.timeline_state = timeline_state
        self.prediction_tree = prediction_tree
        self.ai_analysis = ai_analysis

    def get_snapshot(self) -> Dict[str, Any]:
        """Returns the complete current state of the digital twin."""
        return {
            "workers": self.workers,
            "sensors": self.sensors,
            "permits": self.permits,
            "maintenance": self.maintenance,
            "zones": self.zones,
            "active_incidents": self.active_incidents,
            "timeline_state": getattr(self, "timeline_state", {}),
            "prediction_tree": getattr(self, "prediction_tree", {}),
            "ai_analysis": getattr(self, "ai_analysis", {})
        }

