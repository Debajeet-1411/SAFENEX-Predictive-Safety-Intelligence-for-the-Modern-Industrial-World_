"""
worker.py — Autonomous Worker AI System

Implements the AI state machine, personality, tasks, and behaviors for workers.
"""

from enum import Enum
from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any
import random
import math
import time

class WorkerState(Enum):
    IDLE = "IDLE"
    WALKING = "WALKING"
    OPERATING = "OPERATING"
    INSPECTING = "INSPECTING"
    TRANSPORTING = "TRANSPORTING"
    REPAIRING = "REPAIRING"
    RESTING = "RESTING"
    EMERGENCY_EVACUATION = "EMERGENCY_EVACUATION"

class WorkerRole(Enum):
    PRODUCTION_OPERATOR = "Production Operator"
    MATERIAL_HANDLER = "Material Handler"
    SMELTER_TECHNICIAN = "Smelter Technician"
    MAINTENANCE_TECHNICIAN = "Maintenance Technician"
    ELECTRICAL_ENGINEER = "Electrical Engineer"
    CONTROL_ROOM_OPERATOR = "Control Room Operator"
    WAREHOUSE_STAFF = "Warehouse Staff"
    RAIL_OPERATOR = "Rail Operator"
    SECURITY_OFFICER = "Security Officer"
    SAFETY_INSPECTOR = "Safety Inspector"
    EMERGENCY_RESPONDER = "Emergency Responder"

@dataclass
class WorkerTask:
    name: str
    target_zone: str
    duration: float  # seconds to complete
    priority: int    # higher is more important
    interruptible: bool = True
    start_time: float = 0.0

@dataclass
class VisualWorker:
    """Wraps the physical visual aspect and logical AI parameters for Pygame."""
    id: str
    name: str
    role: WorkerRole
    zone_id: str
    x: float
    y: float
    target_x: float
    target_y: float
    
    # AI System Parameters
    skills: List[str] = field(default_factory=list)
    personality_traits: List[str] = field(default_factory=list)
    risk_tolerance: float = 0.5  # 0 to 1
    fatigue_rate: float = 0.05
    fatigue_level: float = 0.0   # 0 to 100
    reaction_speed: float = 1.0  # Multiplier
    
    # State
    state: WorkerState = WorkerState.IDLE
    current_task: Optional[WorkerTask] = None
    task_queue: List[WorkerTask] = field(default_factory=list)

    # Rendering details
    color: tuple = (200, 200, 200)
    helmet_color: tuple = (255, 220, 0)
    
    def update(self, dt: float, factory_status: Dict[str, Any], event_bus=None):
        """Tick the worker AI state machine."""
        
        # 1. Update Fatigue
        self.fatigue_level += self.fatigue_rate * dt
        if self.fatigue_level > 90.0 and self.state not in (WorkerState.EMERGENCY_EVACUATION, WorkerState.RESTING):
            if not self.current_task or self.current_task.interruptible:
                self.set_state(WorkerState.RESTING)
                self.fatigue_level = 90.0 # Cap to force rest logic

        # 2. Check for Emergency
        is_emergency = factory_status.get("is_emergency", False)
        emergency_zone = factory_status.get("emergency_zone", None)
        
        if is_emergency:
            if self.role == WorkerRole.EMERGENCY_RESPONDER:
                if self.state != WorkerState.WALKING and emergency_zone:
                    self.task_queue.insert(0, WorkerTask("Respond to Emergency", emergency_zone, 10.0, 100, False))
            else:
                if emergency_zone == self.zone_id:
                    self.set_state(WorkerState.EMERGENCY_EVACUATION)

        # 3. Process State Machine
        if self.state == WorkerState.EMERGENCY_EVACUATION:
            self._handle_evacuation(dt)
            return

        if self.state == WorkerState.RESTING:
            self.fatigue_level -= 5.0 * dt
            if self.fatigue_level <= 10.0:
                self.fatigue_level = 0.0
                self.set_state(WorkerState.IDLE)
            return

        if self.state == WorkerState.IDLE:
            if self.task_queue:
                self.current_task = self.task_queue.pop(0)
                self.current_task.start_time = time.time()
                self._begin_task()
            else:
                self._find_new_task()

        elif self.state == WorkerState.WALKING:
            self._move_towards_target(dt)

        elif self.state in (WorkerState.OPERATING, WorkerState.INSPECTING, WorkerState.TRANSPORTING, WorkerState.REPAIRING):
            self._process_current_task(dt)

        if event_bus:
            from schemas import WorkerMovementEvent, WorkerFatigueEvent
            current_time = time.time()
            task_name = self.current_task.name if self.current_task else "None"

            if not hasattr(self, '_last_emit_time'):
                self._last_emit_time = 0.0
                self._last_zone = self.zone_id
                self._last_state = self.state
                self._last_task = task_name
                self._last_fatigue = self.fatigue_level

            should_emit = False
            if self.zone_id != self._last_zone:
                should_emit = True
            elif self.state != self._last_state:
                should_emit = True
            elif task_name != self._last_task:
                should_emit = True
            elif current_time - self._last_emit_time >= 5.0:
                should_emit = True

            if should_emit:
                event_bus.publish("worker_movement", WorkerMovementEvent(
                    worker_id=self.id, zone_id=self.zone_id, x=self.x, y=self.y,
                    status=self.state.value, task_name=task_name
                ))
                self._last_emit_time = current_time
                self._last_zone = self.zone_id
                self._last_state = self.state
                self._last_task = task_name

            if abs(self.fatigue_level - self._last_fatigue) > 10.0:
                event_bus.publish("worker_fatigue", WorkerFatigueEvent(
                    worker_id=self.id, fatigue_level=self.fatigue_level, state=self.state.value
                ))
                self._last_fatigue = self.fatigue_level

    def set_state(self, new_state: WorkerState):
        self.state = new_state

    def _begin_task(self):
        if not self.current_task: return
        
        if self.current_task.target_zone != self.zone_id:
            self.set_state(WorkerState.WALKING)
            # Navigation hook would set target_x, target_y here
        else:
            # Already in zone, start work
            if "repair" in self.current_task.name.lower():
                self.set_state(WorkerState.REPAIRING)
            elif "inspect" in self.current_task.name.lower() or "patrol" in self.current_task.name.lower():
                self.set_state(WorkerState.INSPECTING)
            elif "transport" in self.current_task.name.lower() or "move" in self.current_task.name.lower():
                self.set_state(WorkerState.TRANSPORTING)
            else:
                self.set_state(WorkerState.OPERATING)

    def _process_current_task(self, dt: float):
        if not self.current_task:
            self.set_state(WorkerState.IDLE)
            return
            
        elapsed = time.time() - self.current_task.start_time
        if elapsed >= self.current_task.duration:
            # Task complete
            self.current_task = None
            self.set_state(WorkerState.IDLE)

    def _find_new_task(self):
        """Auto-assign tasks based on role if queue is empty."""
        if random.random() > 0.05: return # Don't re-task every frame
        
        # Generic role-based behaviors
        if self.role == WorkerRole.PRODUCTION_OPERATOR:
            self.task_queue.append(WorkerTask("Monitor Machinery", self.zone_id, random.uniform(5, 15), 1))
        elif self.role == WorkerRole.MATERIAL_HANDLER:
            self.task_queue.append(WorkerTask("Transport Items", self.zone_id, random.uniform(3, 8), 1))
        elif self.role == WorkerRole.SAFETY_INSPECTOR:
            # Pick a random nearby zone to inspect
            self.task_queue.append(WorkerTask("Inspect Safety Compliance", self.zone_id, random.uniform(4, 10), 1))
        elif self.role == WorkerRole.SECURITY_OFFICER:
            self.task_queue.append(WorkerTask("Patrol Facility", self.zone_id, random.uniform(10, 20), 1))
        else:
            self.task_queue.append(WorkerTask("General Duties", self.zone_id, random.uniform(5, 10), 1))

    def _move_towards_target(self, dt: float):
        dx = self.target_x - self.x
        dy = self.target_y - self.y
        dist = math.hypot(dx, dy)
        
        speed = 40.0 * self.reaction_speed * dt
        if dist > speed:
            self.x += (dx / dist) * speed
            self.y += (dy / dist) * speed
        else:
            self.x = self.target_x
            self.y = self.target_y
            if self.current_task and self.current_task.target_zone == self.zone_id:
                self._begin_task()
            else:
                self.set_state(WorkerState.IDLE)

    def _handle_evacuation(self, dt: float):
        """Flee to muster point or randomly away from danger."""
        # Extremely simplified flee logic
        speed = 60.0 * dt
        # Move down/right generally as a generic "evac" direction if no specific target
        self.x += speed * random.uniform(0.5, 1.0)
        self.y += speed * random.uniform(0.5, 1.0)

class WorkerManager:
    """Orchestrates all autonomous workers in the simulation."""
    def __init__(self):
        self.workers: Dict[str, VisualWorker] = {}
        
    def add_worker(self, worker: VisualWorker):
        self.workers[worker.id] = worker
        
    def update_all(self, dt: float, factory_status: Dict[str, Any], event_bus=None):
        for worker in self.workers.values():
            worker.update(dt, factory_status, event_bus)
