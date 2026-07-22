"""
simulation.py — Bridges the AI logic and Pygame visuals using config.
"""

from plant import SteelPlant, Zone, Worker as LogicalWorker, HazardClass, WorkerStatus
from sensors import Sensor
from config.factory_config import ZONES_CONFIG, WORKERS_CONFIG
from worker import VisualWorker, WorkerRole, WorkerManager
from world import World
from map import FactoryMap
from camera import Camera

class DigitalTwinPlant(SteelPlant):
    """Subclass to securely override hardcoded plant logic with config."""
    def _build_plant(self):
        # Override the hardcoded zones and workers with the config
        self.name = "SafeGuard Digital Twin Plant"
        
        # Build Zones
        for z_data in ZONES_CONFIG:
            h_class = getattr(HazardClass, z_data["hazard"], HazardClass.MEDIUM)
            zone = Zone(
                id=z_data["id"],
                name=z_data["name"],
                hazard_class=h_class,
                x=z_data["x"],
                y=z_data["y"],
                is_confined_space=z_data["confined"],
                adjacent_zone_ids=[] # Assuming handling adjacency later or leaving empty
            )
            self.zones[z_data["id"]] = zone
            
        # Build Logical Workers (to keep RiskEngine happy)
        for w_data in WORKERS_CONFIG:
            lw = LogicalWorker(
                id=w_data["id"],
                name=w_data["name"],
                zone_id=w_data["zone_id"],
                status=WorkerStatus.WORKING
            )
            self.workers[lw.id] = lw
            self.zones[lw.zone_id].workers.append(lw)


class SimulationController:
    """The central hub coordinating everything."""
    def __init__(self, risk_engine, event_bus=None, headless=False):
        self.risk_engine = risk_engine
        self.event_bus = event_bus
        self.headless = headless
        self.world = World(ZONES_CONFIG)
        
        if not self.headless:
            self.map = FactoryMap(4000, 2500, ZONES_CONFIG)
            self.camera = Camera(1100, 750, 4000, 2500)
        
        self.worker_manager = WorkerManager()
        self._init_ai_workers()
        self._init_sensors()

    def _init_ai_workers(self):
        for w_data in WORKERS_CONFIG:
            start_pos = self.world.get_random_point_in_zone(w_data["zone_id"])
            vw = VisualWorker(
                id=w_data["id"],
                name=w_data["name"],
                role=WorkerRole(w_data["role"]),
                zone_id=w_data["zone_id"],
                x=start_pos[0],
                y=start_pos[1],
                target_x=start_pos[0],
                target_y=start_pos[1],
                skills=w_data.get("skills", []),
                personality_traits=w_data.get("traits", [])
            )
            self.worker_manager.add_worker(vw)

    def _init_sensors(self):
        """Inject generic sensors for new zones that sensors.py missed."""
        for z_data in ZONES_CONFIG:
            if z_data["id"] not in self.risk_engine.sensors:
                self.risk_engine.sensors[z_data["id"]] = [
                    Sensor(
                        id=f"S_{z_data['id']}_CO", name=f"CO Level — {z_data['name']}",
                        zone_id=z_data["id"], unit="ppm",
                        baseline=10.0, warning_threshold=30.0,
                        danger_threshold=80.0, critical_threshold=150.0
                    )
                ]

    def update(self, dt: float, global_status: dict):
        self.worker_manager.update_all(dt, global_status, event_bus=self.event_bus)
        if not self.headless:
            self.camera.update(dt)
        
        # Sync Pygame Worker AI positions back into the Logic Worker so RiskEngine knows
        for vw in self.worker_manager.workers.values():
            logical = self.risk_engine.plant.workers[vw.id]
            # If the AI moved the worker to a new zone
            if logical.zone_id != vw.zone_id:
                self.risk_engine.plant.move_worker(logical.id, vw.zone_id, event_bus=self.event_bus)
