"""
risk_engine.py — The compound risk detection brain.

This is the core innovation of SafeGuard.
A single gas sensor reading 40ppm CO = Warning.
A gas sensor reading 40ppm CO + active confined space entry + shift changeover = IMMINENT DISASTER.

The risk engine looks at combinations — not individual readings.
It's structured as a list of RiskRules, each checking multiple conditions.
When multiple rules fire at once, the risk compounds multiplicatively.

Think of it as a decision tree that runs every tick and outputs:
  - A risk score (0-100) per zone
  - A list of active risk alerts with explanations
  - A predicted time-to-incident if current trend continues
"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List, Optional, Callable
from sensors import Sensor, SensorLevel, create_sensors_for_plant
from events import EventManager, WorkPermit, PermitType
from plant import SteelPlant, Zone


# ─────────────────────────────────────────────
# RISK ALERT — what the engine outputs
# ─────────────────────────────────────────────

class AlertSeverity(Enum):
    INFO     = 1
    LOW      = 2
    MEDIUM   = 3
    HIGH     = 4
    CRITICAL = 5


@dataclass
class RiskAlert:
    """A single detected risk condition."""
    zone_id: str
    severity: AlertSeverity
    rule_id: str
    title: str
    explanation: str          # Plain English: what is wrong and why it matters
    contributing_factors: List[str] = field(default_factory=list)
    recommended_action: str = ""
    risk_score_contribution: float = 0.0

    def display(self) -> str:
        severity_icons = {
            AlertSeverity.INFO: "ℹ️ ",
            AlertSeverity.LOW: "🟡",
            AlertSeverity.MEDIUM: "🟠",
            AlertSeverity.HIGH: "🔴",
            AlertSeverity.CRITICAL: "🚨",
        }
        icon = severity_icons[self.severity]
        lines = [
            f"\n  {icon} [{self.severity.name}] {self.title} (Zone {self.zone_id})",
            f"     WHY: {self.explanation}",
        ]
        if self.contributing_factors:
            lines.append(f"     FACTORS: {' | '.join(self.contributing_factors)}")
        if self.recommended_action:
            lines.append(f"     ACTION: {self.recommended_action}")
        return "\n".join(lines)


# ─────────────────────────────────────────────
# ZONE RISK PROFILE — per-zone output
# ─────────────────────────────────────────────

@dataclass
class ZoneRiskProfile:
    zone_id: str
    zone_name: str
    risk_score: float              # 0 = safe, 100 = imminent incident
    alerts: List[RiskAlert] = field(default_factory=list)
    estimated_minutes_to_incident: Optional[float] = None

    @property
    def risk_level(self) -> str:
        if self.risk_score >= 80:   return "CRITICAL"
        elif self.risk_score >= 60: return "HIGH"
        elif self.risk_score >= 40: return "MEDIUM"
        elif self.risk_score >= 20: return "LOW"
        return "SAFE"

    @property
    def risk_color(self) -> str:
        colors = {"CRITICAL": "🔴", "HIGH": "🟠", "MEDIUM": "🟡", "LOW": "🔵", "SAFE": "🟢"}
        return colors[self.risk_level]


# ─────────────────────────────────────────────
# THE RISK ENGINE
# ─────────────────────────────────────────────

class RiskEngine:
    """
    Evaluates compound risk across the plant every tick.
    
    Architecture:
      1. Gather: pull latest sensor readings, active permits, worker positions
      2. Evaluate: run each rule against the data
      3. Score: combine rule outputs into a zone risk score
      4. Alert: output RiskAlerts sorted by severity
      5. Predict: extrapolate current trend → estimated time to incident
    """

    def __init__(self, plant: SteelPlant, event_manager: EventManager, event_bus=None):
        self.plant = plant
        self.event_manager = event_manager
        self.event_bus = event_bus
        self.sensors: Dict[str, List[Sensor]] = create_sensors_for_plant()
        self.tick_history: List[Dict[str, ZoneRiskProfile]] = []

    # ─── Tick ─────────────────────────────────────────────────────────────

    def tick(self, scenario: Optional[str] = None) -> Dict[str, ZoneRiskProfile]:
        """
        Run one evaluation cycle.
        scenario: optional name like "vizag_replay" to force specific sensor values.
        """

        # 1. Advance sensors
        for zone_id, zone_sensors in self.sensors.items():
            for sensor in zone_sensors:
                # Confined spaces escalate faster
                multiplier = 1.8 if self.plant.zones[zone_id].is_confined_space else 1.0
                sensor.tick(pressure_multiplier=multiplier, event_bus=self.event_bus)

        # 2. Advance events
        self.event_manager.tick()

        # 3. Apply scenario overrides
        if scenario == "vizag_replay":
            self._apply_vizag_scenario()

        # 4. Evaluate all rules for each zone
        profiles: Dict[str, ZoneRiskProfile] = {}
        for zone_id, zone in self.plant.zones.items():
            profile = self._evaluate_zone(zone_id, zone)
            profiles[zone_id] = profile

        self.tick_history.append(profiles)
        return profiles

    # ─── Scenario scripts ──────────────────────────────────────────────────

    def _apply_vizag_scenario(self):
        """
        Force sensors toward the Vizag conditions:
        - Gas pressure rising in east battery
        - CO building in confined pit
        - Workers inside with active permits
        """
        for s in self.sensors.get("Z1", []):
            if "PRESS" in s.id:
                s.tick(force_spike=True, pressure_multiplier=3.0)
        for s in self.sensors.get("Z3", []):
            s.tick(pressure_multiplier=4.0)

    # ─── Zone Evaluation ──────────────────────────────────────────────────

    def _evaluate_zone(self, zone_id: str, zone: Zone) -> ZoneRiskProfile:
        alerts: List[RiskAlert] = []
        base_score = 0.0

        zone_sensors = self.sensors.get(zone_id, [])
        permits = self.event_manager.get_permits_in_zone(zone_id)
        maintenance = self.event_manager.get_maintenance_in_zone(zone_id)
        changeovers = self.event_manager.active_changeovers
        workers_here = zone.workers

        # ── RULE 1: Sensor threshold breach ──────────────────────────────
        for sensor in zone_sensors:
            if sensor.level == SensorLevel.CRITICAL:
                alerts.append(RiskAlert(
                    zone_id=zone_id,
                    severity=AlertSeverity.CRITICAL,
                    rule_id="R001",
                    title=f"CRITICAL: {sensor.name}",
                    explanation=f"{sensor.name} has reached {sensor.current_value:.1f} {sensor.unit} — "
                                f"above critical threshold of {sensor.critical_threshold} {sensor.unit}.",
                    contributing_factors=[f"{sensor.id}={sensor.current_value:.1f}{sensor.unit}"],
                    recommended_action="Immediate evacuation. Do not enter zone.",
                    risk_score_contribution=40.0
                ))
                base_score += 40.0

            elif sensor.level == SensorLevel.DANGER:
                alerts.append(RiskAlert(
                    zone_id=zone_id,
                    severity=AlertSeverity.HIGH,
                    rule_id="R001",
                    title=f"Danger Level: {sensor.name}",
                    explanation=f"{sensor.name} reading {sensor.current_value:.1f} {sensor.unit} — "
                                f"danger threshold is {sensor.danger_threshold} {sensor.unit}.",
                    contributing_factors=[f"{sensor.id}={sensor.current_value:.1f}{sensor.unit}"],
                    recommended_action="Alert workers. Suspend non-essential activity.",
                    risk_score_contribution=25.0
                ))
                base_score += 25.0

            elif sensor.level == SensorLevel.WARNING:
                base_score += 10.0

        # ── RULE 2: COMPOUND — Gas elevation + active confined space entry ──
        gas_sensors_elevated = [
            s for s in zone_sensors
            if s.level in (SensorLevel.WARNING, SensorLevel.DANGER, SensorLevel.CRITICAL)
        ]
        confined_permits = [p for p in permits if p.permit_type == PermitType.CONFINED_SPACE]

        if gas_sensors_elevated and confined_permits and zone.is_confined_space:
            workers_at_risk = [w for w in workers_here]
            alerts.append(RiskAlert(
                zone_id=zone_id,
                severity=AlertSeverity.CRITICAL,
                rule_id="R002",
                title="⚡ COMPOUND RISK: Elevated Gas + Confined Space Entry",
                explanation=(
                    f"Workers are inside a confined space ({zone.name}) while gas levels are elevated. "
                    f"This is the exact condition that preceded the Vizag fatalities. "
                    f"Gas cannot disperse in confined spaces — concentrations build rapidly. "
                    f"{len(workers_at_risk)} worker(s) at immediate risk."
                ),
                contributing_factors=[
                    f"Elevated: {', '.join(s.id for s in gas_sensors_elevated)}",
                    f"Active CSE permit: {confined_permits[0].id}",
                    f"Workers inside: {[w.name for w in workers_at_risk]}",
                ],
                recommended_action=(
                    "IMMEDIATELY suspend confined space permit. "
                    "Evacuate workers. Do not re-enter until all readings are NORMAL for 30+ minutes."
                ),
                risk_score_contribution=35.0
            ))
            base_score += 35.0

        # ── RULE 3: COMPOUND — Hot work near elevated gas ──────────────────
        hot_permits = [p for p in permits if p.permit_type == PermitType.HOT_WORK]
        adjacent_zone_ids = zone.adjacent_zone_ids

        for adj_id in adjacent_zone_ids:
            adj_sensors = self.sensors.get(adj_id, [])
            adj_gas_elevated = [
                s for s in adj_sensors
                if "CO" in s.id or "CH4" in s.id or "H2S" in s.id
                if s.level in (SensorLevel.WARNING, SensorLevel.DANGER, SensorLevel.CRITICAL)
            ]
            adj_hot_permits = self.event_manager.get_permits_in_zone(adj_id)
            adj_hot_work = [p for p in adj_hot_permits if p.permit_type == PermitType.HOT_WORK]

            if adj_gas_elevated and hot_permits:
                alerts.append(RiskAlert(
                    zone_id=zone_id,
                    severity=AlertSeverity.HIGH,
                    rule_id="R003",
                    title="⚡ COMPOUND: Hot Work Near Elevated Flammable Gas",
                    explanation=(
                        f"Hot work (welding/cutting) is active in zone {zone_id} while gas sensors "
                        f"in adjacent zone {adj_id} show elevated flammable gas readings. "
                        f"Gas can travel between zones and ignite from welding sparks."
                    ),
                    contributing_factors=[
                        f"Hot work permit: {hot_permits[0].id}",
                        f"Adjacent gas reading: {adj_gas_elevated[0].id}={adj_gas_elevated[0].current_value:.1f}",
                    ],
                    recommended_action=(
                        "Suspend hot work permit immediately. "
                        "Verify gas isolation before resuming any ignition source."
                    ),
                    risk_score_contribution=30.0
                ))
                base_score += 30.0

        # ── RULE 4: COMPOUND — Maintenance + workers + gas elevation ────────
        if maintenance and gas_sensors_elevated and workers_here:
            alerts.append(RiskAlert(
                zone_id=zone_id,
                severity=AlertSeverity.HIGH,
                rule_id="R004",
                title="⚡ COMPOUND: Maintenance During Elevated Gas",
                explanation=(
                    f"Maintenance work on equipment in {zone.name} is ongoing while gas sensors "
                    f"show elevated readings. Maintenance often involves opening equipment — "
                    f"creating additional gas release pathways."
                ),
                contributing_factors=[
                    f"Maintenance event: {maintenance[0].id} on {maintenance[0].equipment_id}",
                    f"Elevated sensors: {[s.id for s in gas_sensors_elevated]}",
                ],
                recommended_action="Pause maintenance. Check all gas isolations before continuing.",
                risk_score_contribution=20.0
            ))
            base_score += 20.0

        # ── RULE 5: Shift changeover with active high-risk permits ───────────
        if changeovers and [p for p in permits if p.is_high_risk_type]:
            alerts.append(RiskAlert(
                zone_id=zone_id,
                severity=AlertSeverity.MEDIUM,
                rule_id="R005",
                title="⚠️ Shift Changeover: High-Risk Permit Active",
                explanation=(
                    f"A shift changeover is occurring while high-risk permits are active in zone {zone_id}. "
                    f"Changeovers are statistically the highest-risk period — incoming shift may not "
                    f"be fully briefed on current conditions."
                ),
                contributing_factors=[
                    f"Changeover: {changeovers[0].outgoing_shift.value} → {changeovers[0].incoming_shift.value}",
                    f"Active permits: {[p.id for p in permits if p.is_high_risk_type]}",
                ],
                recommended_action="Mandatory in-person handover. New shift to verify all sensor readings before proceeding.",
                risk_score_contribution=15.0
            ))
            base_score += 15.0

        # ── RULE 6: Workers without gas monitors in elevated-gas zone ────────
        unmonitored_workers = [w for w in workers_here if not w.has_gas_monitor]
        if unmonitored_workers and gas_sensors_elevated:
            alerts.append(RiskAlert(
                zone_id=zone_id,
                severity=AlertSeverity.HIGH,
                rule_id="R006",
                title="Worker Without Gas Monitor in Elevated-Gas Zone",
                explanation=(
                    f"{len(unmonitored_workers)} worker(s) in {zone.name} do not have personal gas monitors "
                    f"while zone gas sensors show elevated readings. They will receive no personal warning."
                ),
                contributing_factors=[f"Workers: {[w.name for w in unmonitored_workers]}"],
                recommended_action="Immediately equip workers with gas monitors or evacuate them.",
                risk_score_contribution=20.0
            ))
            base_score += 20.0

        # ── RULE 7: Overdue maintenance on safety-critical equipment ─────────
        for zone_equip in zone.equipment:
            if zone_equip.is_overdue_maintenance:
                alerts.append(RiskAlert(
                    zone_id=zone_id,
                    severity=AlertSeverity.MEDIUM,
                    rule_id="R007",
                    title=f"Maintenance Overdue: {zone_equip.name}",
                    explanation=(
                        f"{zone_equip.name} is {zone_equip.maintenance_overdue_by:.0f} hours past "
                        f"its maintenance schedule. Degraded equipment in high-hazard zones significantly "
                        f"increases failure probability."
                    ),
                    contributing_factors=[f"Overdue by: {zone_equip.maintenance_overdue_by:.0f}h"],
                    recommended_action="Schedule immediate maintenance inspection.",
                    risk_score_contribution=10.0
                ))
                base_score += 10.0

        # ── Cap score at 100 and build profile ───────────────────────────────
        final_score = min(100.0, base_score)

        # Estimate time to incident based on current score and trend
        eta = self._estimate_time_to_incident(zone_id, final_score)

        if self.event_bus:
            import time
            from schemas import RiskAlertEvent, ZoneRiskProfileEvent, IncidentEvent
            
            for alert in alerts:
                self.event_bus.publish("risk_alerts", RiskAlertEvent(
                    zone_id=zone_id,
                    severity=alert.severity.name,
                    rule_id=alert.rule_id,
                    title=alert.title,
                    explanation=alert.explanation,
                    risk_score_contribution=alert.risk_score_contribution
                ))
                
            self.event_bus.publish("zone_risk_profiles", ZoneRiskProfileEvent(
                zone_id=zone_id,
                risk_score=final_score,
                severity=ZoneRiskProfile(zone_id, zone.name, final_score).risk_level,
                active_alert_count=len(alerts),
                worker_count=len(workers_here)
            ))
            
            if final_score >= 80.0:
                factors = [a.title for a in alerts]
                self.event_bus.publish("incidents", IncidentEvent(
                    incident_id=f"INC-{zone_id}-{int(time.time())}",
                    zone_id=zone_id,
                    severity="CRITICAL",
                    contributing_factors=factors,
                    recommended_actions="Immediate evacuation and shutdown."
                ))

        return ZoneRiskProfile(
            zone_id=zone_id,
            zone_name=zone.name,
            risk_score=round(final_score, 1),
            alerts=sorted(alerts, key=lambda a: a.severity.value, reverse=True),
            estimated_minutes_to_incident=eta
        )

    def _estimate_time_to_incident(self, zone_id: str, current_score: float) -> Optional[float]:
        """
        Simple linear extrapolation using last 3 ticks.
        If score is rising toward 100, estimate when it'll get there.
        """
        if len(self.tick_history) < 2:
            return None
        if current_score < 40:
            return None

        # Get last few scores for this zone
        past_scores = []
        for past in self.tick_history[-3:]:
            if zone_id in past:
                past_scores.append(past[zone_id].risk_score)

        if len(past_scores) < 2:
            return None

        trend = past_scores[-1] - past_scores[0]  # score change over last N ticks
        if trend <= 0:
            return None  # improving — no ETA

        remaining = 100.0 - current_score
        ticks_to_incident = remaining / (trend / len(past_scores))
        return round(ticks_to_incident * 30, 1)  # assume 30 seconds per tick


# ─────────────────────────────────────────────
# Quick test
# ─────────────────────────────────────────────
if __name__ == "__main__":
    plant = SteelPlant()
    events = EventManager()
    engine = RiskEngine(plant, events)

    print("\n" + "="*60)
    print("  SafeGuard — Risk Engine Test (5 ticks)")
    print("="*60)

    for tick_num in range(1, 6):
        print(f"\n{'─'*60}")
        print(f"  TICK {tick_num}")
        print(f"{'─'*60}")

        profiles = engine.tick()

        for zone_id, profile in sorted(profiles.items()):
            if profile.risk_score > 0:
                eta_str = f" | ETA: {profile.estimated_minutes_to_incident:.0f}min" \
                          if profile.estimated_minutes_to_incident else ""
                print(f"\n  {profile.risk_color} {profile.zone_name}")
                print(f"     Risk Score: {profile.risk_score:.1f}/100 [{profile.risk_level}]{eta_str}")
                for alert in profile.alerts[:2]:  # show top 2 alerts per zone
                    print(alert.display())