# SafeGuard / ZeroHarm Safety Intel: System Architecture

## 1. Executive Summary & Core Philosophy
The **ZeroHarm Safety Intel Platform** is an AI-powered industrial safety intelligence system built specifically to eliminate fatal workplace accidents in heavy industrial operations, such as steel plants, refineries, and mining complexes.

In industrial tragedies—like the Visakhapatnam Steel Plant coke oven explosion—sensor warnings (such as gas pressure and carbon monoxide readings) often exist prior to the incident. However, siloed systems fail because no unified intelligence layer correlates individual sensor readings with concurrent operational events (such as maintenance handoffs, active work permits, and shift changeovers) in real time.

ZeroHarm bridges this gap by fusing **IoT Telemetry, SCADA Systems, Permit-to-Work (PTW) logs, CCTV Worker Tracking, and Shift Records** into a dynamic **Compound Risk Prediction Engine** paired with a multi-branching **Prediction Tree** and a **Dual-Model AI Architecture (Groq + Google Gemini)**.

---

## 2. High-Level Architectural Diagram

```mermaid
graph TB
    subgraph DataSources["Data Sources & Edge Layer"]
        IOT["IoT / SCADA Sensors: CO, CH4, H2S, O2, Temp, Press"]
        PTW["Permit-to-Work Logs: Hot Work, Confined Space"]
        CCTV["CCTV / Worker Tracking: 30 Workers, PPE, Fatigue"]
        SHIFT["Shift & Maintenance Logs: Shift Changeover"]
    end

    subgraph SimulationEngine["Simulation & Digital Twin Engine"]
        TG["1-Hour Timeline Generator"]
        EB["Synchronous EventBus"]
        SS["StateStore Snapshot: Single Source of Truth"]
        RE["Compound Risk Engine: Multi-Factor Decision Rules"]
    end

    subgraph PredictiveAI["Predictive & AI Intelligence Layer"]
        PT["Prediction Tree Engine: Multi-Branch Forecast"]
        AI_GROQ["Groq Analytical Engine: Branch Mapping & Lead Time"]
        AI_GEMINI["Google Gemini Engine: Executive & Compliance Reports"]
        CHECK["Digital Permit AI Checkbot"]
        RAG["Incident Pattern Intelligence RAG"]
    end

    subgraph BackendLayer["Backend & Streamer (FastAPI)"]
        REST["FastAPI REST Endpoints: /api/state, /api/prediction-tree"]
        WS["Async WebSocket Streamer: /ws/stream (Real-Time 30fps)"]
    end

    subgraph WebUI["Web Command Center (React + Vite + Tailwind)"]
        CC["Command Center & Executive KPIs"]
        LSM["Live Interactive Plant Simulation"]
        INV["AI Risk Investigation & Scrubber"]
        PB["Digital Permit Board & Checkbot"]
        EMERG["Autonomous Emergency Orchestrator"]
        AUDIT["Compliance Center & Quality Audit"]
    end

    IOT --> EB
    PTW --> EB
    CCTV --> EB
    SHIFT --> EB
    TG --> EB

    EB --> SS
    EB --> RE
    RE --> PT
    SS --> PT

    PT --> AI_GROQ
    SS --> AI_GROQ
    AI_GROQ --> AI_GEMINI
    SS --> CHECK
    SS --> RAG

    SS --> REST
    PT --> REST
    AI_GROQ --> REST
    AI_GEMINI --> REST
    CHECK --> REST
    RAG --> REST

    EB --> WS

    REST --> CC
    REST --> LSM
    REST --> INV
    REST --> PB
    REST --> EMERG
    REST --> AUDIT

    WS --> CC
    WS --> LSM
    WS --> INV
    WS --> PB
    WS --> EMERG
    WS --> AUDIT
```

---

## 3. Core Subsystems

### A. Compound Risk Engine (`simulation/risk_engine.py`)
Unlike single-sensor alarms that trigger only when a threshold is breached, the **Compound Risk Engine** evaluates multi-factor conditional rules every tick ($0.5\text{s}$ or timeline step). 
* **Multiplicative Risk Compounding**: If a gas sensor reads $40\text{ ppm}$ CO (`WARNING`), risk is moderate ($25\%$). If simultaneously a **Confined Space Entry Permit** is active in that zone AND a **Shift Changeover** is occurring (`Shift B to Shift C`), the risk compounds multiplicatively to $88\%$ (`CRITICAL`), triggering preemptive alerts hours or minutes before explosive thresholds are reached.

### B. 1-Hour Timeline Simulation & Prediction Tree Engine (`timeline_generator.py` & `prediction_tree.py`)
* **Timeline Generator**: Creates a deterministic or dynamic 60-minute simulation timeline representing realistic fluctuations across the 20 zones of the steel plant. Models dangerous gas drift, maintenance overlap, and fatigue buildup.
* **Prediction Tree Engine**: At any point $t$ along the timeline, the engine projects multiple possible forward branches:
  * **Branch A (Nominal/Controlled)**: Gas drift stabilizes; ventilation clears CO/CH4; workers complete tasks safely.
  * **Branch B (Escalating Hazard with Maintenance Overlap)**: Gas concentrations rise at $0.8\text{ ppm/min}$ while hot work is performed near Zone Z1/Z3.
  * **Branch C (Critical Explosion / Entrapment)**: Simultaneous failure of exhaust fans combined with confined space entry leads to an explosive atmosphere within estimated lead time $\Delta t$.

### C. Dual-Model AI Architecture (Groq + Google Gemini)
To achieve ultra-fast analytical reasoning without exhausting API limits or budget, we decouple numerical evaluation from report generation:
1. **Groq API (`GROQ_API_KEY`) — The High-Speed Analytical Brain**:
   * Uses high-throughput models (`moonshotai/kimi-k2-instruct-0905`, `qwen/qwen3-32b`, `llama-3.3-70b-versatile`).
   * Takes raw multi-sensor telemetry, worker coordinates, active permits, and the **Prediction Tree branches**.
   * Computes which branch the plant is currently traversing, assigns confidence scores, calculates exact mishap probabilities, and recommends immediate interventions.
2. **Google Gemini API (`GOOGLE_API_KEY`) — The Generation & Compliance Brain**:
   * Uses Gemini (`gemini-3.5-flash` / `gemini-1.5-flash`).
   * Receives Groq's structured analytical findings and synthesizes human-grade, executive-ready briefings, OISD / DGMS / Factory Act regulatory compliance reports, and incident investigation narratives.

### D. Live Web Simulation Integration (`frontend/src/components/LivePlantMapPage.jsx`)
The live digital twin simulation is not confined to a desktop window. The React web interface embeds a **high-fidelity interactive simulation engine** directly in the browser:
* Serves actual machinery textures (`src/assets/machinery/m01.png` - `m17.png`) and animated worker sprites (`worker_red.png`, `worker_blue.png`, `worker_green.png`, `worker_yellow.png`).
* Dynamically draws real-time gas concentration contours, worker movement vectors, fatigue status bars, and equipment health indicators directly synchronized via WebSocket (`/ws/stream`) at 30 FPS.

---

## 4. Regulatory Compliance Coverage
The platform continuously maps operational data against three major statutory frameworks:
1. **OISD (Oil Industry Safety Directorate / Heavy Industry Standards)**: Checks fire safety equipment, hot work permit separation distances ($>15\text{m}$ from combustible gas zones), and interlock systems.
2. **DGMS (Directorate General of Mines Safety)**: Checks ventilation air velocity, methane/carbon monoxide exposure limits in confined spaces (`Zone Z3, Z19`), and continuous gas monitoring compliance.
3. **Factories Act, 1948 (India)**: Monitors working hours, fatigue levels ($>8\text{ hrs}$ continuous shift flag), mandatory PPE compliance (helmet/vest detection), and emergency evacuation preparedness.
