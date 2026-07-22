"""
events.py — Work permits, shift changes, maintenance events.

This is the layer that killed 8 people at Vizag.
Gas readings existed. But nobody connected them to:
  - The active maintenance permit in that zone
  - The shift changeover happening at the same time
  - The confined space entry that had just been approved

We simulate all of these as timestamped events.
"""

import random
from dataclasses import dataclass, field
from enum import Enum
from typing import List, Optional
from datetime import datetime, timedelta


# ─────────────────────────────────────────────
# PERMIT TYPES
# ─────────────────────────────────────────────

class PermitType(Enum):
    COLD_WORK       = "Cold Work"       # General maintenance, low risk
    HOT_WORK        = "Hot Work"        # Welding, cutting — ignition risk
    CONFINED_SPACE  = "Confined Space"  # Entry into enclosed spaces
    ELECTRICAL      = "Electrical"      # High voltage work
    HEIGHT_WORK     = "Work at Height"  # >2 metres above ground


class PermitStatus(Enum):
    PENDING   = "pending"    # Applied for, not yet approved
    ACTIVE    = "active"     # Approved, work in progress
    SUSPENDED = "suspended"  # Temporarily halted (e.g., gas alarm)
    CLOSED    = "closed"     # Work complete


class ShiftType(Enum):
    MORNING   = "Morning"    # 06:00 – 14:00
    AFTERNOON = "Afternoon"  # 14:00 – 22:00
    NIGHT     = "Night"      # 22:00 – 06:00


# ─────────────────────────────────────────────
# PERMIT TO WORK
# ─────────────────────────────────────────────

@dataclass
class WorkPermit:
    """
    A Permit to Work (PTW) — the official authorisation to do
    dangerous work. In theory, these should NEVER be approved
    when sensor readings are elevated. In practice, they often are.
    """
    id: str
    permit_type: PermitType
    zone_id: str
    worker_ids: List[str]
    description: str
    status: PermitStatus = PermitStatus.PENDING
    issued_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None

    # Risk flags set by the risk engine
    gas_level_at_issue: float = 0.0   # What was the gas reading when this was approved?
    issued_despite_warning: bool = False  # Was a warning active when this was approved?

    @property
    def is_high_risk_type(self) -> bool:
        """Hot work and confined space permits are the deadliest combinations."""
        return self.permit_type in (PermitType.HOT_WORK, PermitType.CONFINED_SPACE)

    def activate(self, current_gas_level: float = 0.0, warning_active: bool = False, event_bus=None):
        self.status = PermitStatus.ACTIVE
        self.issued_at = datetime.now()
        self.expires_at = datetime.now() + timedelta(hours=8)
        self.gas_level_at_issue = current_gas_level
        self.issued_despite_warning = warning_active
        if event_bus:
            from schemas import PermitEventUpdate
            event_bus.publish("permit_updates", PermitEventUpdate(
                permit_id=self.id, permit_type=self.permit_type.value, zone_id=self.zone_id, status=self.status.value
            ))

    def suspend(self, event_bus=None):
        self.status = PermitStatus.SUSPENDED
        if event_bus:
            from schemas import PermitEventUpdate
            event_bus.publish("permit_updates", PermitEventUpdate(
                permit_id=self.id, permit_type=self.permit_type.value, zone_id=self.zone_id, status=self.status.value
            ))

    def close(self, event_bus=None):
        self.status = PermitStatus.CLOSED
        if event_bus:
            from schemas import PermitEventUpdate
            event_bus.publish("permit_updates", PermitEventUpdate(
                permit_id=self.id, permit_type=self.permit_type.value, zone_id=self.zone_id, status=self.status.value
            ))

    def summary(self) -> str:
        warning_flag = " ⚠️ ISSUED DESPITE WARNING" if self.issued_despite_warning else ""
        return (
            f"[{self.id}] {self.permit_type.value} | Zone: {self.zone_id} | "
            f"Status: {self.status.value.upper()} | Workers: {len(self.worker_ids)}"
            f"{warning_flag}"
        )


# ─────────────────────────────────────────────
# SHIFT CHANGEOVER
# ─────────────────────────────────────────────

@dataclass
class ShiftChangeover:
    """
    The 15 minutes when one shift hands over to another.
    This is statistically the most dangerous time in any plant.
    Communication breaks down. Warnings get lost.
    """
    id: str
    outgoing_shift: ShiftType
    incoming_shift: ShiftType
    zone_ids: List[str]        # zones being handed over
    started_at: datetime = field(default_factory=datetime.now)
    completed: bool = False
    handover_notes: str = ""   # what the outgoing shift said (often incomplete)

    @property
    def is_active(self) -> bool:
        return not self.completed

    def complete(self, notes: str = ""):
        self.completed = True
        self.handover_notes = notes


# ─────────────────────────────────────────────
# MAINTENANCE EVENT
# ─────────────────────────────────────────────

@dataclass
class MaintenanceEvent:
    """
    Scheduled or emergency maintenance on equipment.
    KEY RISK: maintenance often means equipment is in an abnormal state —
    valves open, systems depressurised, gas lines exposed.
    """
    id: str
    equipment_id: str
    zone_id: str
    maintenance_type: str       # "Routine", "Emergency", "Inspection"
    worker_ids: List[str]
    in_progress: bool = False
    started_at: Optional[datetime] = None

    def start(self, event_bus=None):
        self.in_progress = True
        self.started_at = datetime.now()
        if event_bus:
            from schemas import MaintenanceEventUpdate
            event_bus.publish("maintenance_updates", MaintenanceEventUpdate(
                maintenance_id=self.id, equipment_id=self.equipment_id, zone_id=self.zone_id, status="started"
            ))

    def complete(self, event_bus=None):
        self.in_progress = False
        if event_bus:
            from schemas import MaintenanceEventUpdate
            event_bus.publish("maintenance_updates", MaintenanceEventUpdate(
                maintenance_id=self.id, equipment_id=self.equipment_id, zone_id=self.zone_id, status="completed"
            ))


# ─────────────────────────────────────────────
# EVENT MANAGER — tracks all active events
# ─────────────────────────────────────────────

class EventManager:
    """
    Tracks all active permits, shift changeovers, and maintenance events.
    The risk engine queries this every tick.
    """

    def __init__(self, event_bus=None):
        self.event_bus = event_bus
        self.permits: List[WorkPermit] = []
        self.shift_changeovers: List[ShiftChangeover] = []
        self.maintenance_events: List[MaintenanceEvent] = []
        self.tick_count: int = 0
        self._setup_initial_events()

    def _setup_initial_events(self):
        """
        Pre-load some events that create the dangerous combination
        we're designed to detect. This mirrors the Vizag scenario:
          - Maintenance happening on gas pressure equipment
          - A confined space permit active at the same time
          - A shift changeover beginning
        """

        # Active confined space entry permit in the by-product pit
        cse_permit = WorkPermit(
            id="PTW-001",
            permit_type=PermitType.CONFINED_SPACE,
            zone_id="Z3",
            worker_ids=["W3", "W4"],
            description="Inspection of ammonia still base — routine check",
        )
        cse_permit.activate(current_gas_level=8.5, warning_active=False, event_bus=self.event_bus)
        self.permits.append(cse_permit)

        # Hot work permit in adjacent zone (EXTREMELY dangerous combo)
        hot_permit = WorkPermit(
            id="PTW-002",
            permit_type=PermitType.HOT_WORK,
            zone_id="Z1",
            worker_ids=["W1"],
            description="Welding repair on coke oven door mechanism",
        )
        hot_permit.activate(current_gas_level=28.0, warning_active=False, event_bus=self.event_bus)
        self.permits.append(hot_permit)

        # Maintenance on the gas pressure regulator
        maint = MaintenanceEvent(
            id="ME-001",
            equipment_id="EQ3",
            zone_id="Z2",
            maintenance_type="Routine",
            worker_ids=["W7"],
        )
        maint.start(event_bus=self.event_bus)
        self.maintenance_events.append(maint)

    def tick(self):
        """Advance time — trigger random events probabilistically."""
        self.tick_count += 1

        # 5% chance of a shift changeover starting each tick
        if random.random() < 0.05 and not self.active_changeovers:
            shifts = list(ShiftType)
            changeover = ShiftChangeover(
                id=f"SC-{self.tick_count:03d}",
                outgoing_shift=random.choice(shifts),
                incoming_shift=random.choice(shifts),
                zone_ids=["Z1", "Z2", "Z3"],
            )
            self.shift_changeovers.append(changeover)

        # Complete old changeovers after ~3 ticks
        for sc in self.shift_changeovers:
            if sc.is_active and random.random() < 0.3:
                sc.complete(notes="Handover done. Nothing unusual noted.")

    @property
    def active_permits(self) -> List[WorkPermit]:
        return [p for p in self.permits if p.status == PermitStatus.ACTIVE]

    @property
    def active_changeovers(self) -> List[ShiftChangeover]:
        return [sc for sc in self.shift_changeovers if sc.is_active]

    @property
    def active_maintenance(self) -> List[MaintenanceEvent]:
        return [m for m in self.maintenance_events if m.in_progress]

    def get_permits_in_zone(self, zone_id: str) -> List[WorkPermit]:
        return [p for p in self.active_permits if p.zone_id == zone_id]

    def get_maintenance_in_zone(self, zone_id: str) -> List[MaintenanceEvent]:
        return [m for m in self.active_maintenance if m.zone_id == zone_id]

    def summary(self) -> str:
        lines = ["\n--- ACTIVE EVENTS ---"]
        for p in self.active_permits:
            lines.append("  PERMIT:      " + p.summary())
        for m in self.active_maintenance:
            lines.append(f"  MAINTENANCE: [{m.id}] {m.maintenance_type} on {m.equipment_id} in {m.zone_id}")
        for sc in self.active_changeovers:
            lines.append(f"  SHIFT CHANGE: {sc.outgoing_shift.value} → {sc.incoming_shift.value} in zones {sc.zone_ids}")
        if not self.active_permits and not self.active_maintenance and not self.active_changeovers:
            lines.append("  (none)")
        return "\n".join(lines)


if __name__ == "__main__":
    em = EventManager()
    print(em.summary())