"""
plant.py — The simulated steel plant.

A steel plant is divided into ZONEs. Each zone has:
  - A hazard class (how dangerous it is by nature)
  - Equipment running inside it
  - Workers who move around

We model a coke oven battery plant (like Vizag) with 6 zones.
"""

import random
from dataclasses import dataclass, field
from enum import Enum
from typing import List, Optional


# ─────────────────────────────────────────────
# ENUMS — fixed categories used across the system
# ─────────────────────────────────────────────

class HazardClass(Enum):
    """How inherently dangerous a zone is (independent of current conditions)."""
    LOW    = 1   # Admin, control rooms
    MEDIUM = 2   # General workshop, storage
    HIGH   = 3   # Furnace areas, chemical storage
    EXTREME= 4   # Coke oven battery, confined spaces with gas risk


class WorkerStatus(Enum):
    IDLE        = "idle"
    WORKING     = "working"
    EVACUATING  = "evacuating"
    INJURED     = "injured"


class EquipmentStatus(Enum):
    NORMAL       = "normal"
    DEGRADED     = "degraded"      # Running but with known faults
    MAINTENANCE  = "maintenance"   # Taken offline for repair
    FAILED       = "failed"        # Unexpected breakdown


# ─────────────────────────────────────────────
# DATACLASSES — our core data structures
# ─────────────────────────────────────────────

@dataclass
class Equipment:
    """A piece of industrial equipment in a zone."""
    id: str
    name: str
    status: EquipmentStatus = EquipmentStatus.NORMAL
    last_maintenance_hours_ago: float = 0.0   # hours since last maintenance
    maintenance_due_hours: float = 720.0      # maintenance due every 720h (30 days)

    @property
    def is_overdue_maintenance(self) -> bool:
        return self.last_maintenance_hours_ago >= self.maintenance_due_hours

    @property
    def maintenance_overdue_by(self) -> float:
        """How many hours past due (0 if not overdue)."""
        return max(0.0, self.last_maintenance_hours_ago - self.maintenance_due_hours)


@dataclass
class Worker:
    """A worker in the plant."""
    id: str
    name: str
    zone_id: str                         # which zone they're currently in
    status: WorkerStatus = WorkerStatus.IDLE
    has_gas_monitor: bool = True         # personal gas detector
    permit_id: Optional[str] = None      # active work permit, if any


@dataclass
class Zone:
    """
    A physical zone in the plant.
    x, y are grid coordinates (for the heatmap later).
    """
    id: str
    name: str
    hazard_class: HazardClass
    x: int                               # position on plant grid (0-9)
    y: int
    equipment: List[Equipment] = field(default_factory=list)
    workers: List[Worker] = field(default_factory=list)
    is_confined_space: bool = False      # confined spaces = extra dangerous
    adjacent_zone_ids: List[str] = field(default_factory=list)  # neighbours

    @property
    def worker_count(self) -> int:
        return len(self.workers)

    @property
    def active_workers(self) -> List[Worker]:
        return [w for w in self.workers if w.status == WorkerStatus.WORKING]


# ─────────────────────────────────────────────
# PLANT — the main factory object
# ─────────────────────────────────────────────

class SteelPlant:
    """
    Simulates a coke oven battery section of a steel plant.
    This is what we lost at Vizag — 8 workers, Jan 2025.
    """

    def __init__(self):
        self.name = "SafeGuard Demo Plant — Coke Oven Section"
        self.zones: dict[str, Zone] = {}
        self.workers: dict[str, Worker] = {}
        self._build_plant()

    def _build_plant(self):
        """
        Lay out 6 zones that mirror a real coke oven plant structure.
        Zones are on a 10x10 grid. Adjacent zones share gas/heat risks.
        """

        # --- Define zones ---
        zone_defs = [
            Zone(
                id="Z1", name="Coke Oven Battery — East",
                hazard_class=HazardClass.EXTREME,
                x=7, y=5, is_confined_space=False,
                adjacent_zone_ids=["Z2", "Z3"],
                equipment=[
                    Equipment("EQ1", "Gas Pressure Regulator #1", last_maintenance_hours_ago=680),
                    Equipment("EQ2", "Coke Oven Door Mechanism A", last_maintenance_hours_ago=200),
                ]
            ),
            Zone(
                id="Z2", name="Coke Oven Battery — West",
                hazard_class=HazardClass.EXTREME,
                x=3, y=5, is_confined_space=False,
                adjacent_zone_ids=["Z1", "Z4"],
                equipment=[
                    Equipment("EQ3", "Gas Pressure Regulator #2", last_maintenance_hours_ago=710),
                    Equipment("EQ4", "Coke Oven Door Mechanism B", last_maintenance_hours_ago=50),
                ]
            ),
            Zone(
                id="Z3", name="By-Product Recovery — Confined Pit",
                hazard_class=HazardClass.EXTREME,
                x=8, y=3, is_confined_space=True,
                adjacent_zone_ids=["Z1"],
                equipment=[
                    Equipment("EQ5", "Ammonia Still", last_maintenance_hours_ago=300),
                    Equipment("EQ6", "Tar Decanter", last_maintenance_hours_ago=450),
                ]
            ),
            Zone(
                id="Z4", name="Coal Handling Area",
                hazard_class=HazardClass.HIGH,
                x=2, y=7, is_confined_space=False,
                adjacent_zone_ids=["Z2", "Z5"],
                equipment=[
                    Equipment("EQ7", "Conveyor Belt System", last_maintenance_hours_ago=100),
                ]
            ),
            Zone(
                id="Z5", name="Control Room",
                hazard_class=HazardClass.LOW,
                x=1, y=9, is_confined_space=False,
                adjacent_zone_ids=["Z4"],
                equipment=[
                    Equipment("EQ8", "SCADA Terminal", last_maintenance_hours_ago=10),
                ]
            ),
            Zone(
                id="Z6", name="Maintenance Workshop",
                hazard_class=HazardClass.MEDIUM,
                x=5, y=9, is_confined_space=False,
                adjacent_zone_ids=["Z4", "Z1"],
                equipment=[
                    Equipment("EQ9", "Welding Station", last_maintenance_hours_ago=20),
                    Equipment("EQ10", "Tool Crib", last_maintenance_hours_ago=5),
                ]
            ),
        ]

        for z in zone_defs:
            self.zones[z.id] = z

        # --- Populate with workers ---
        worker_defs = [
            Worker("W1", "Rajan Kumar",    zone_id="Z1", status=WorkerStatus.WORKING),
            Worker("W2", "Priya Menon",    zone_id="Z1", status=WorkerStatus.WORKING),
            Worker("W3", "Arjun Singh",    zone_id="Z3", status=WorkerStatus.WORKING, has_gas_monitor=False),
            Worker("W4", "Deepak Rao",     zone_id="Z3", status=WorkerStatus.WORKING),
            Worker("W5", "Sunita Das",     zone_id="Z5", status=WorkerStatus.WORKING),
            Worker("W6", "Mohammed Faiz",  zone_id="Z6", status=WorkerStatus.IDLE),
            Worker("W7", "Lakshmi Iyer",   zone_id="Z2", status=WorkerStatus.WORKING),
            Worker("W8", "Chandan Bose",   zone_id="Z4", status=WorkerStatus.IDLE),
        ]

        for w in worker_defs:
            self.workers[w.id] = w
            self.zones[w.zone_id].workers.append(w)

    # ─── Utility methods ───────────────────────────────

    def get_zone(self, zone_id: str) -> Zone:
        return self.zones[zone_id]

    def move_worker(self, worker_id: str, new_zone_id: str, event_bus=None):
        """Move a worker from their current zone to a new one."""
        worker = self.workers[worker_id]
        old_zone = self.zones[worker.zone_id]
        new_zone = self.zones[new_zone_id]

        old_zone.workers = [w for w in old_zone.workers if w.id != worker_id]
        worker.zone_id = new_zone_id
        new_zone.workers.append(worker)

        if event_bus:
            # Check PPE Violation (entering high/extreme hazard without gas monitor)
            if not worker.has_gas_monitor and new_zone.hazard_class.value >= HazardClass.HIGH.value:
                from schemas import PPEViolationEvent
                event_bus.publish("ppe_violations", PPEViolationEvent(
                    worker_id=worker.id, zone_id=new_zone_id, missing_ppe=["gas_monitor"]
                ))

    def get_workers_in_zone(self, zone_id: str) -> List[Worker]:
        return self.zones[zone_id].workers

    def summary(self) -> str:
        lines = [f"\n{'='*50}", f"  {self.name}", f"{'='*50}"]
        for z in self.zones.values():
            lines.append(
                f"  [{z.id}] {z.name:<35} | "
                f"Hazard: {z.hazard_class.name:<7} | "
                f"Workers: {z.worker_count} | "
                f"{'CONFINED' if z.is_confined_space else ''}"
            )
        lines.append(f"{'='*50}\n")
        return "\n".join(lines)


# ─────────────────────────────────────────────
# Quick test — run this file directly
# ─────────────────────────────────────────────
if __name__ == "__main__":
    plant = SteelPlant()
    print(plant.summary())
    print("Workers in Z3 (Confined Pit):")
    for w in plant.get_workers_in_zone("Z3"):
        print(f"  → {w.name} | Gas monitor: {w.has_gas_monitor} | Status: {w.status.value}")