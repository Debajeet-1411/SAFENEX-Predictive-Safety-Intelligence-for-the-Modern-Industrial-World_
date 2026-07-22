"""
sensors.py — Simulated industrial sensors.

Real sensors drift, spike, and give warning signs before disasters.
That's exactly what happened at Vizag — the signals WERE there.
We simulate that pattern: slow drift → warning threshold → danger threshold.

Each sensor has:
  - A baseline (normal operating value)
  - Random drift (slow change over time, like real sensors)
  - Occasional spikes (sudden events)
  - Thresholds: WARNING and DANGER levels
"""

import random
import math
import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Optional


# ─────────────────────────────────────────────
# SENSOR STATUS
# ─────────────────────────────────────────────

class SensorLevel(Enum):
    NORMAL  = "NORMAL"
    WARNING = "WARNING"
    DANGER  = "DANGER"
    CRITICAL= "CRITICAL"   # past danger — immediate action required


# ─────────────────────────────────────────────
# BASE SENSOR
# ─────────────────────────────────────────────

@dataclass
class Sensor:
    """
    A single simulated sensor.
    
    drift_rate: how fast the value wanders each tick (simulates slow buildup)
    spike_probability: chance of a sudden jump each tick (0.0 to 1.0)
    """
    id: str
    name: str
    zone_id: str
    unit: str                        # e.g., "ppm", "°C", "bar"
    baseline: float                  # normal operating value
    warning_threshold: float         # first alert level
    danger_threshold: float          # serious alert level
    critical_threshold: float        # emergency level
    drift_rate: float = 0.5          # units per tick, max random drift
    spike_probability: float = 0.02  # 2% chance of spike per tick
    spike_magnitude: float = 10.0    # how big a spike can be

    # runtime state — changes each tick
    current_value: float = field(init=False)
    _trend: float = field(init=False, default=0.0)  # current drift direction

    def __post_init__(self):
        # Start near baseline with small random noise
        self.current_value = self.baseline + random.uniform(-2, 2)
        self._trend = 0.0

    @property
    def level(self) -> SensorLevel:
        if self.current_value >= self.critical_threshold:
            return SensorLevel.CRITICAL
        elif self.current_value >= self.danger_threshold:
            return SensorLevel.DANGER
        elif self.current_value >= self.warning_threshold:
            return SensorLevel.WARNING
        return SensorLevel.NORMAL

    @property
    def percent_to_danger(self) -> float:
        """How far are we toward danger threshold? 0% = baseline, 100% = danger."""
        span = self.danger_threshold - self.baseline
        if span <= 0:
            return 0.0
        return min(100.0, max(0.0, (self.current_value - self.baseline) / span * 100))

    def tick(self, force_spike: bool = False, pressure_multiplier: float = 1.0, event_bus=None):
        """
        Advance the sensor by one time step.
        pressure_multiplier > 1.0 makes things escalate faster (simulating a developing incident).
        """
        # Slow random drift — sensors don't jump, they creep
        self._trend += random.uniform(-0.3, 0.3)
        self._trend = max(-1.0, min(1.0, self._trend))  # clamp trend
        drift = self._trend * self.drift_rate * pressure_multiplier
        self.current_value += drift

        # Random spike event
        if force_spike or random.random() < self.spike_probability * pressure_multiplier:
            spike = random.uniform(self.spike_magnitude * 0.5, self.spike_magnitude)
            self.current_value += spike

        # Don't go below 0 (physical sensors can't read negative gas concentration)
        self.current_value = max(0.0, self.current_value)

        if event_bus:
            from schemas import SensorReadingEvent
            event_bus.publish("sensor_readings", SensorReadingEvent(
                sensor_id=self.id,
                zone_id=self.zone_id,
                value=self.current_value,
                unit=self.unit,
                level=self.level.value
            ))

    def force_to_level(self, level: SensorLevel):
        """Force a sensor reading to a specific level — used to script scenarios."""
        targets = {
            SensorLevel.NORMAL:   self.baseline,
            SensorLevel.WARNING:  self.warning_threshold + 5,
            SensorLevel.DANGER:   self.danger_threshold + 10,
            SensorLevel.CRITICAL: self.critical_threshold + 20,
        }
        self.current_value = targets[level]

    def reading_str(self) -> str:
        bar_len = 20
        filled = int(self.percent_to_danger / 100 * bar_len)
        bar = "█" * filled + "░" * (bar_len - filled)
        return (
            f"  {self.name:<35} | "
            f"{self.current_value:>7.2f} {self.unit:<5} | "
            f"[{bar}] {self.percent_to_danger:>5.1f}% | "
            f"{self.level.value}"
        )


# ─────────────────────────────────────────────
# SENSOR FACTORY — creates the right sensors for each zone
# ─────────────────────────────────────────────

def create_sensors_for_plant() -> Dict[str, List[Sensor]]:
    """
    Returns a dict: zone_id → list of sensors in that zone.
    
    Based on real sensor types used in Indian coke oven batteries:
    - CO (Carbon Monoxide) — most common killer gas
    - H2S (Hydrogen Sulphide) — toxic even in small amounts
    - CH4 (Methane) — explosive
    - Temperature — overheating = explosion risk
    - Gas Pressure — the exact sensor that had warnings at Vizag
    """

    sensors: Dict[str, List[Sensor]] = {}

    # ── ZONE 1: Coke Oven Battery East (EXTREME hazard) ──────────────────
    sensors["Z1"] = [
        Sensor(
            id="S1_CO", name="CO Level — East Battery",
            zone_id="Z1", unit="ppm",
            baseline=15.0, warning_threshold=35.0,
            danger_threshold=100.0, critical_threshold=200.0,
            drift_rate=1.2, spike_probability=0.03, spike_magnitude=25.0
        ),
        Sensor(
            id="S1_PRESS", name="Gas Pressure — East Regulator",
            zone_id="Z1", unit="mbar",
            baseline=50.0, warning_threshold=80.0,
            danger_threshold=110.0, critical_threshold=140.0,
            drift_rate=0.8, spike_probability=0.02, spike_magnitude=15.0
        ),
        Sensor(
            id="S1_TEMP", name="Oven Wall Temperature — East",
            zone_id="Z1", unit="°C",
            baseline=1150.0, warning_threshold=1250.0,
            danger_threshold=1350.0, critical_threshold=1400.0,
            drift_rate=2.0, spike_probability=0.01, spike_magnitude=30.0
        ),
    ]

    # ── ZONE 2: Coke Oven Battery West ────────────────────────────────────
    sensors["Z2"] = [
        Sensor(
            id="S2_CO", name="CO Level — West Battery",
            zone_id="Z2", unit="ppm",
            baseline=15.0, warning_threshold=35.0,
            danger_threshold=100.0, critical_threshold=200.0,
            drift_rate=1.0, spike_probability=0.03, spike_magnitude=20.0
        ),
        Sensor(
            id="S2_PRESS", name="Gas Pressure — West Regulator",
            zone_id="Z2", unit="mbar",
            baseline=50.0, warning_threshold=80.0,
            danger_threshold=110.0, critical_threshold=140.0,
            drift_rate=0.9, spike_probability=0.02, spike_magnitude=15.0
        ),
    ]

    # ── ZONE 3: By-Product Recovery CONFINED PIT ──────────────────────────
    # This is the most dangerous zone — confined space + H2S + CO
    sensors["Z3"] = [
        Sensor(
            id="S3_H2S", name="H2S Level — Confined Pit",
            zone_id="Z3", unit="ppm",
            baseline=1.0, warning_threshold=5.0,    # OSHA: 10ppm = danger
            danger_threshold=10.0, critical_threshold=20.0,
            drift_rate=0.4, spike_probability=0.04, spike_magnitude=8.0
        ),
        Sensor(
            id="S3_CO", name="CO Level — Confined Pit",
            zone_id="Z3", unit="ppm",
            baseline=10.0, warning_threshold=25.0,
            danger_threshold=80.0, critical_threshold=150.0,
            drift_rate=1.5, spike_probability=0.04, spike_magnitude=20.0
        ),
        Sensor(
            id="S3_O2", name="Oxygen Level — Confined Pit",
            zone_id="Z3", unit="%",
            baseline=20.9, warning_threshold=19.5,   # O2 is INVERSE — lower = danger
            danger_threshold=18.0, critical_threshold=16.0,
            drift_rate=0.1, spike_probability=0.02, spike_magnitude=0.5
        ),
    ]

    # ── ZONE 4: Coal Handling ─────────────────────────────────────────────
    sensors["Z4"] = [
        Sensor(
            id="S4_DUST", name="Coal Dust Concentration",
            zone_id="Z4", unit="mg/m³",
            baseline=10.0, warning_threshold=40.0,
            danger_threshold=70.0, critical_threshold=100.0,
            drift_rate=1.0, spike_probability=0.05, spike_magnitude=20.0
        ),
        Sensor(
            id="S4_CH4", name="Methane (CH4) Level",
            zone_id="Z4", unit="% LEL",    # % of Lower Explosive Limit
            baseline=5.0, warning_threshold=20.0,
            danger_threshold=40.0, critical_threshold=60.0,
            drift_rate=0.5, spike_probability=0.02, spike_magnitude=10.0
        ),
    ]

    # Zones 5 & 6 (Control Room, Workshop) — basic temp/smoke sensors
    sensors["Z5"] = [
        Sensor(
            id="S5_SMOKE", name="Smoke Detector — Control Room",
            zone_id="Z5", unit="ppm",
            baseline=2.0, warning_threshold=10.0,
            danger_threshold=25.0, critical_threshold=50.0,
            drift_rate=0.1, spike_probability=0.01, spike_magnitude=5.0
        ),
    ]

    sensors["Z6"] = [
        Sensor(
            id="S6_SMOKE", name="Smoke Detector — Workshop",
            zone_id="Z6", unit="ppm",
            baseline=3.0, warning_threshold=15.0,
            danger_threshold=30.0, critical_threshold=60.0,
            drift_rate=0.2, spike_probability=0.02, spike_magnitude=8.0
        ),
    ]

    return sensors


# ─────────────────────────────────────────────
# Quick test
# ─────────────────────────────────────────────
if __name__ == "__main__":
    sensors = create_sensors_for_plant()
    print("\n=== SENSOR READINGS (tick 0) ===")
    for zone_id, zone_sensors in sensors.items():
        print(f"\n  Zone {zone_id}:")
        for s in zone_sensors:
            print(s.reading_str())

    # Simulate 5 ticks and show how values drift
    print("\n=== SIMULATING 5 TICKS — watch Z3 (confined pit) drift ===")
    for tick in range(5):
        for zone_sensors in sensors.values():
            for s in zone_sensors:
                # Confined pit drifts faster — simulating gas buildup
                multiplier = 2.5 if s.zone_id == "Z3" else 1.0
                s.tick(pressure_multiplier=multiplier)

    for s in sensors["Z3"]:
        print(s.reading_str())