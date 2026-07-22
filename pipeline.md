# SafeGuard / ZeroHarm Safety Intel: Data Pipeline & Workflow

## 1. End-to-End Pipeline Overview

The data pipeline transforms raw, high-frequency industrial signals into actionable safety interventions through a 5-stage processing pipeline:

```
[Stage 1: Ingestion] --> [Stage 2: State Normalization] --> [Stage 3: Compound Risk & Prediction Tree] --> [Stage 4: Dual-Model AI Analysis] --> [Stage 5: Autonomous Action & UI Sync]
```

---

## 2. Stage-by-Stage Breakdown

### Stage 1: Multi-Source Data Ingestion
The system ingests real-time and historical streams from across the plant:
* **IoT Sensor Telemetry (`sensor_readings`)**: Polled at $0.5\text{s}$ intervals across 20 zones ($Z_1 \dots Z_{20}$). Captures `CO (ppm)`, `CH4 (%)`, `H2S (ppm)`, `O2 (%)`, `Pressure (bar)`, and `Temperature (°C)`.
* **CCTV & Worker Tracking (`worker_movement`, `worker_fatigue`, `ppe_violations`)**: Coordinates $(x, y)$ of 30 workers ($W_1 \dots W_{33}$), fatigue index ($0\text{--}100\%$), and missing PPE items (helmet, safety boots, gas monitor).
* **Digital Permit-to-Work Logs (`permit_updates`)**: Real-time permit state changes (`PENDING`, `ACTIVE`, `SUSPENDED`, `CLOSED`) with precise spatial boundaries and permit type classifications (`Hot Work`, `Confined Space`, `Electrical`, `Cold Work`).
* **Shift & Maintenance Records (`maintenance_updates`)**: Equipment operational status (`RUNNING`, `MAINTENANCE`, `OFFLINE`, `FAULT`) and shift changeover schedules (`Shift A -> B -> C`).

---

### Stage 2: State Normalization (`EventBus` & `StateStore`)
All incoming events flow through a low-latency synchronous `EventBus` into the `StateStore` (`simulation/state_store.py`).
* **Single Source of Truth**: `StateStore` maintains an in-memory unified dictionary snapshot (`get_snapshot()`) containing exact positions, sensor readings, active permits, and active incidents.
* **WebSocket Bridge (`backend/websocket/streamer.py`)**: Subscribes to all `EventBus` topics, converts datetime objects to ISO strings, and broadcasts JSON payloads to connected web clients (`/ws/stream`) at up to 30 frames per second.

---

### Stage 3: Compound Risk & Prediction Tree Branching
Once normalized, the data enters the analytical engines:
1. **Rule Evaluation (`RiskEngine`)**:
   Runs multi-factor conditional checks across all zones. For example:
   $$\text{RiskScore}(Z_i) = f(\text{SensorLevel}_{Z_i}, \text{Permits}_{Z_i}, \text{ConfinedSpace}_{Z_i}, \text{Fatigue}_{Z_i})$$
   If $\text{RiskScore} \ge 80$, the zone is classified as `CRITICAL`.
2. **Timeline & Prediction Tree Projection (`PredictionTreeEngine`)**:
   At current timeline minute $T$, the engine evaluates linear regression slope $m = \frac{dy}{dt}$ of hazard buildup and generates forward trajectory branches:
   * **Branch Calculation**: Projects trajectories at $T+10\text{ min}$, $T+20\text{ min}$, and $T+30\text{ min}$.
   * **Time-to-Breach ($T_{\text{breach}}$)**: If $\text{slope} > 0$ and current value is below threshold:
     $$T_{\text{breach}} = \frac{\text{CriticalThreshold} - \text{CurrentValue}}{\text{slope}}$$

---

### Stage 4: Dual-Model AI Analysis (`Groq` + `Google Gemini`)
When a user requests deep investigation, steps through the timeline, or when a compound risk threshold (`RiskScore > 70`) is crossed, the dual-model AI pipeline activates:

```mermaid
sequenceDiagram
    participant UI as Web Command Center
    participant REST as FastAPI (/api/ai/analyze)
    participant Groq as Groq API (High-Speed Analysis)
    participant Gemini as Google Gemini API (Report Gen)
    participant Store as StateStore / Prediction Tree

    UI->>REST: POST /api/ai/analyze (minute=T)
    REST->>Store: Fetch Snapshot & Prediction Branches
    Store-->>REST: Return {sensors, permits, workers, branches}
    REST->>Groq: Prompt: Analyze compound risk & map active branch
    Groq-->>REST: Return structured analysis (confidence: 94%, active_branch: B, mishap: Gas Explosion)
    REST->>Gemini: Prompt: Synthesize executive safety & OISD/Factory Act compliance report from Groq analysis
    Gemini-->>REST: Return formatted markdown brief & corrective workflow
    REST-->>UI: Return {groq_analysis, gemini_report, timeline_state}
```

---

### Stage 5: Autonomous Intervention & Emergency Orchestration
When the AI or Risk Engine confirms a critical risk condition (`Severity: CRITICAL` or `Global Emergency`), the system initiates immediate automated workflows:
1. **Digital Permit Revocation (`PermitAgent`)**: Automatically issues suspension commands to any active `Hot Work` or `Confined Space` permit in zones where gas readings or compound risk scores exceed safe limits.
2. **Autonomous Emergency Response (`ResponseAgent` & Emergency Orchestrator)**:
   * Immediately sets zone workers' status to `EMERGENCY_EVACUATION`.
   * Dispatches Emergency Responder `W30 (Chetan Bhagat)` directly to the incident zone coordinates.
   * Preserves immutable sensor and CCTV snapshot evidence for statutory audit.
   * Generates a preliminary regulatory-compliant incident notification report (OISD / Factory Act Section 88) within 10 seconds of trigger.
