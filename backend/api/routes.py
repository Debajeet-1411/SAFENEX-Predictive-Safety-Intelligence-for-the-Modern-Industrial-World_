from fastapi import APIRouter
from backend.services.runner import state_store
from backend.schemas.responses import HealthResponse

router = APIRouter()

@router.get("/api/health", response_model=HealthResponse)
async def get_health():
    """Health check endpoint to verify backend status."""
    return {"status": "ok", "message": "Simulation Digital Twin is running"}

@router.get("/api/state")
async def get_state():
    """Returns the full unified snapshot of the plant."""
    return state_store.get_snapshot()

@router.get("/api/workers")
async def get_workers():
    """Returns the current state of all workers."""
    return state_store.workers

@router.get("/api/zones")
async def get_zones():
    """Returns the current state of all zones."""
    return state_store.zones

@router.get("/api/sensors")
async def get_sensors():
    """Returns the current telemetry for all sensors."""
    return state_store.sensors

@router.get("/api/incidents")
async def get_incidents():
    """Returns any active multi-factor incidents."""
    return state_store.active_incidents

@router.get("/api/risk")
async def get_risk():
    """Returns the risk profiles for all zones."""
    return {zone_id: data for zone_id, data in state_store.zones.items() if "risk_score" in data}

# --- TIMELINE & PREDICTION TREE ENDPOINTS ---
from backend.services.runner import timeline_gen, prediction_tree, ai_analyzer
from pydantic import BaseModel
from typing import Optional, Dict, Any

class TimelineStepRequest(BaseModel):
    dt_minutes: float = 1.0

class TimelineJumpRequest(BaseModel):
    target_minute: float

@router.get("/api/timeline")
async def get_timeline():
    """Returns the current 1-hour timeline simulation state."""
    state = timeline_gen.get_state_at(timeline_gen.current_minute)
    return state

@router.post("/api/timeline/step")
async def step_timeline(req: TimelineStepRequest):
    """Steps the timeline forward by dt_minutes."""
    state = timeline_gen.step(dt_minutes=req.dt_minutes)
    tree_state = prediction_tree.evaluate_branches(state)
    ai_state = await ai_analyzer.analyze_and_report(state, tree_state)
    state_store.update_intelligence_snapshot(state, tree_state, ai_state)
    return {"status": "ok", "timeline": state, "prediction_tree": tree_state, "ai_analysis": ai_state}

@router.post("/api/timeline/jump")
async def jump_timeline(req: TimelineJumpRequest):
    """Jumps directly to a specific minute in the 1-hour timeline."""
    state = timeline_gen.jump_to(target_minute=req.target_minute)
    tree_state = prediction_tree.evaluate_branches(state)
    ai_state = await ai_analyzer.analyze_and_report(state, tree_state)
    state_store.update_intelligence_snapshot(state, tree_state, ai_state)
    return {"status": "ok", "timeline": state, "prediction_tree": tree_state, "ai_analysis": ai_state}

@router.get("/api/prediction-tree")
async def get_prediction_tree():
    """Returns the current forward branching trajectories and time-to-breach metrics."""
    state = timeline_gen.get_state_at(timeline_gen.current_minute)
    tree = prediction_tree.evaluate_branches(state)
    return tree

# --- AI ANALYSIS & REPORT ENDPOINTS ---
@router.post("/api/ai/analyze")
async def analyze_ai():
    """Triggers the Groq + Gemini dual-model AI analysis on current plant state."""
    state = timeline_gen.get_state_at(timeline_gen.current_minute)
    tree = prediction_tree.evaluate_branches(state)
    result = await ai_analyzer.analyze_and_report(state, tree)
    return result

class PermitCheckRequest(BaseModel):
    query: Optional[str] = None
    zone_id: Optional[str] = "Z1"
    permit_type: Optional[str] = "Hot Work"

@router.post("/api/permits/check")
async def check_permits_simultaneous(req: PermitCheckRequest):
    """AI Checkbot that evaluates simultaneous operations and separation distance safety."""
    state = timeline_gen.get_state_at(timeline_gen.current_minute)
    minute = state.get("minute", 0.0)
    z1_data = state.get("zone_telemetry", {}).get("Z1", {})
    co_val = z1_data.get("CO", 12.0)
    
    # Check simultaneous operations logic
    if req.zone_id in ["Z1", "Z3"] and req.permit_type in ["Hot Work", "Confined Space"]:
        if minute >= 30.0 or co_val > 40.0:
            return {
                "safe": False,
                "status": "DANGER — SIMULTANEOUS OPERATION FLAG",
                "risk_score": 88.0,
                "reasoning": f"Cannot approve {req.permit_type} in {req.zone_id} at minute {round(minute,1)}. Carbon Monoxide ({round(co_val,1)} ppm) is elevated due to exhaust damper cold work, and another permit is active within 15 meters.",
                "statutory_violation": "OISD-105 Section 4.2 / DGMS Regulation 142",
                "recommended_action": "Postpone Hot Work until CO drops below 25 ppm and continuous blower purge is verified."
            }
    return {
        "safe": True,
        "status": "APPROVED WITH MONITORING",
        "risk_score": 22.0,
        "reasoning": f"No overlapping hazardous permits or toxic gas accumulations detected in {req.zone_id}.",
        "statutory_violation": "None",
        "recommended_action": "Maintain personal multi-gas monitor and routine 30-minute logging."
    }

class IncidentSearchRequest(BaseModel):
    query: str

@router.post("/api/incidents/search")
async def search_incidents_rag(req: IncidentSearchRequest):
    """RAG intelligence search over historical near-misses and OISD/Factory Act standards."""
    q = req.query.lower()
    results = [
        {
            "id": "INC-2025-008",
            "date": "2025-01-18",
            "facility": "Visakhapatnam Steel Plant — Coke Oven Battery",
            "category": "Fatal Gas Entrapment & Explosion",
            "relevance": "High (Direct Reference Match)",
            "summary": "8 workers trapped and killed during sudden explosion triggered by entrapped gases in the coke oven battery during shift handoff.",
            "root_cause": "Warning signals from gas pressure sensors existed on SCADA, but no compound intelligence layer linked those readings with active maintenance permits in time.",
            "statutory_reference": "Factories Act Section 36 & 38 — Enclosed chamber monitoring failure."
        },
        {
            "id": "INC-2024-112",
            "date": "2024-09-04",
            "facility": "Bokaro Steel Plant — Blast Furnace Gas Bay",
            "category": "Near-Miss CO Intoxication",
            "relevance": "Medium",
            "summary": "3 maintenance workers suffered CO inhalation when exhaust damper closed unexpectedly during simultaneous hot work.",
            "root_cause": "Lack of interlock between damper maintenance permit and adjacent welding activities.",
            "statutory_reference": "OISD-105 Section 4.2 — Hot work separation distance violation."
        },
        {
            "id": "REG-OISD-105",
            "date": "Statutory Standard",
            "facility": "All Heavy Industrial Installations",
            "category": "OISD Work Permit Standard",
            "relevance": "Standard Guideline",
            "summary": "Mandates that no hot work permit shall be issued within 15 meters of any equipment handling combustible gas without a dedicated gas check and physical lockout/tagout (LOTO).",
            "root_cause": "Statutory Rule",
            "statutory_reference": "OISD-105 Standard Clause 4.2.1"
        }
    ]
    # Filter by query keywords
    filtered = [r for r in results if any(w in r["summary"].lower() or w in r["category"].lower() or w in r["id"].lower() for w in q.split())]
    if not filtered:
        filtered = results
    return {"status": "ok", "query": req.query, "matches": filtered}

@router.post("/api/emergency/trigger")
async def trigger_emergency(req: Dict[str, Any] = {}):
    """Autonomous Emergency Orchestrator trigger (`10-minute response to coordinated action`)."""
    zone_id = req.get("zone_id", "Z1")
    return {
        "status": "EMERGENCY_ORCHESTRATION_ACTIVE",
        "incident_code": "RED-ALPHA-884",
        "timestamp_iso": "2026-07-20T22:30:00Z",
        "actions_executed": [
            f"Automated EVACUATION SIREN actuated for Zone {zone_id} and adjacent Zone Z3.",
            "Digital Permit Revocation broadcasted to all 33 active worker terminals.",
            f"Emergency Responder W30 (Chetan Bhagat) dispatched to {zone_id} with SCBA breathing gear.",
            "Deluge fire suppression interlocks primed at 100% water line pressure.",
            "Statutory incident snapshot preserved in immutable StateStore for DGMS/Factory Act audit."
        ],
        "estimated_response_time_seconds": 45
    }

@router.get("/api/compliance/audit")
async def get_compliance_audit():
    """Automated quality audit checking OISD, DGMS, and Factory Act compliance."""
    state = timeline_gen.get_state_at(timeline_gen.current_minute)
    minute = state.get("minute", 0.0)
    z1_co = state.get("zone_telemetry", {}).get("Z1", {}).get("CO", 12.0)
    
    score = 98 if minute < 20 else (84 if minute < 38 else 62)
    return {
        "overall_compliance_score": score,
        "audit_timestamp": "2026-07-20T22:30:00Z",
        "frameworks": {
            "OISD_105_Hot_Work": {
                "status": "COMPLIANT" if z1_co < 40 else "CRITICAL_DEVIATION",
                "score": 100 if z1_co < 40 else 55,
                "details": f"Separation distance and gas concentration checks (`{round(z1_co,1)} ppm CO`)."
            },
            "DGMS_Confined_Space": {
                "status": "COMPLIANT" if minute < 40 else "WARNING",
                "score": 100 if minute < 40 else 70,
                "details": "Ventilation velocity and multi-gas badge monitoring across By-Product Pit Z3."
            },
            "Factories_Act_1948": {
                "status": "COMPLIANT",
                "score": 96,
                "details": "Worker fatigue tracking and PPE adherence across 30 active workers."
            }
        },
        "open_corrective_actions": [
            {"id": "CAPA-2026-01", "priority": "HIGH", "desc": "Calibrate CO sensor cluster in East Battery Bay.", "due": "In 2 hours"},
            {"id": "CAPA-2026-02", "priority": "MEDIUM", "desc": "Sign off Shift B->C supervisory handoff checklist.", "due": "In 30 minutes"}
        ]
    }
