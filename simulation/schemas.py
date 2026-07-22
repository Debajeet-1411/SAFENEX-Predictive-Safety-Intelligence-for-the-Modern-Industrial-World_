from dataclasses import dataclass, field
from datetime import datetime
from typing import List, Optional

@dataclass
class WorkerMovementEvent:
    worker_id: str
    zone_id: str
    x: float
    y: float
    status: str
    task_name: str
    timestamp: datetime = field(default_factory=datetime.now)

@dataclass
class WorkerFatigueEvent:
    worker_id: str
    fatigue_level: float
    state: str
    timestamp: datetime = field(default_factory=datetime.now)

@dataclass
class PPEViolationEvent:
    worker_id: str
    zone_id: str
    missing_ppe: List[str]
    timestamp: datetime = field(default_factory=datetime.now)

@dataclass
class SensorReadingEvent:
    sensor_id: str
    zone_id: str
    value: float
    unit: str
    level: str
    timestamp: datetime = field(default_factory=datetime.now)

@dataclass
class EquipmentHealthEvent:
    equipment_id: str
    zone_id: str
    status: str
    maintenance_overdue_by_hours: float
    timestamp: datetime = field(default_factory=datetime.now)

@dataclass
class MaintenanceEventUpdate:
    maintenance_id: str
    equipment_id: str
    zone_id: str
    status: str
    timestamp: datetime = field(default_factory=datetime.now)

@dataclass
class PermitEventUpdate:
    permit_id: str
    permit_type: str
    zone_id: str
    status: str
    timestamp: datetime = field(default_factory=datetime.now)

@dataclass
class RiskAlertEvent:
    zone_id: str
    severity: str
    rule_id: str
    title: str
    explanation: str
    risk_score_contribution: float
    timestamp: datetime = field(default_factory=datetime.now)

@dataclass
class ZoneRiskProfileEvent:
    zone_id: str
    risk_score: float
    severity: str
    active_alert_count: int
    worker_count: int
    timestamp: datetime = field(default_factory=datetime.now)

@dataclass
class IncidentEvent:
    incident_id: str
    zone_id: str
    severity: str
    contributing_factors: List[str]
    recommended_actions: str
    timestamp: datetime = field(default_factory=datetime.now)
