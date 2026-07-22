# 🛡️ SAFENEX
### *The Next Generation of Industrial Safety.*

[![AI Intelligence](https://img.shields.io/badge/AI%20Intelligence-Groq%20%2B%20Gemini-00d2ff?style=for-the-badge&logo=google)](https://github.com/Debajeet-1411/SAFENEX-Predictive-Safety-Intelligence-for-the-Modern-Industrial-World)
[![FastAPI Backend](https://img.shields.io/badge/Backend-FastAPI%20%2B%20WebSockets-009688?style=for-the-badge&logo=fastapi)](#)
[![React Frontend](https://img.shields.io/badge/Frontend-Vite%20%2B%20React%2018-61DAFB?style=for-the-badge&logo=react)](#)
[![Real-Time Telemetry](https://img.shields.io/badge/Telemetry-Sub--Second%20SCADA-ff3e3e?style=for-the-badge)](#)
[![License](https://img.shields.io/badge/License-MIT-purple?style=for-the-badge)](LICENSE)

---

## 🚨 The Problem: Data Present, But Unacted Upon
In high-risk heavy industries (steel manufacturing, chemical processing, refineries, and mining), traditional safety systems—such as standalone gas detectors, static Permit-to-Work (PTW) logs, and SCADA alarms—often operate in silos. 

Fatal industrial accidents frequently occur **not because sensors failed to detect hazardous conditions, but because no unifying intelligence layer connected those readings to operational decisions in time.** When toxic compound drift ($CO$, $H_2S$, $CH_4$) collides with active hot-work permits or fatigued workers in confined spaces, static alarms fail to predict the cascading trajectory before catastrophic failure.

---

## ⚡ The Solution: SAFENEX Predictive Safety Intelligence
**SAFENEX** is an AI-powered, autonomous predictive safety intelligence platform that transforms passive industrial telemetry into active, zero-harm operational foresight. By combining real-time **Geospatial Digital Twins (2D/3D)**, sub-second **SCADA/WebSocket telemetry**, and a **Dual-Model AI Engine (Groq + Google Gemini)**, SAFENEX bridges the gap between raw sensor data and preventative intervention.

```
+-----------------------------------------------------------------------------------+
|                           SAFENEX PREDICTIVE INTELLIGENCE                          |
+-----------------------------------------------------------------------------------+
|  [SCADA & Gas Sensors] ----+                                                      |
|  [CCTV Worker Sprites] ----+---> [FastAPI WebSocket Streamer]                     |
|  [Permit-to-Work Logs] ----+             |                                        |
|                                          v                                        |
|                            [Groq LPU Sub-Second Scrubber]                         |
|                            [Google Gemini Deep Investigation]                     |
|                                          |                                        |
|                   +----------------------+----------------------+                 |
|                   v                                             v                 |
|     [2D/3D Geospatial Digital Twin]              [Autonomous Risk Interventions]  |
|     • 20 Live Plant Sections (Z1-Z20)            • 1-Click SCADA Damper Cutoff     |
|     • Isometric Thermal Towers                   • Automated PTW Interlock Lock   |
|     • Live Compound Drift Matrix                 • ERT SCBA Team Dispatch SLA     |
+-----------------------------------------------------------------------------------+
```

---

## 🌟 Key Features & Core Modules

### 1. 🌐 Live 2D/3D Geospatial Digital Twin & Heatmap
- **Real-Time 2D Pixel Simulation**: Interactive visual simulation (`/simulation/industrial_facility_pixel_map.html`) mapping active machinery, worker coordinates (`W1`–`W30`), and real-time hazard zones (`Z1`–`Z20`).
- **3D Isometric Thermal Towers**: Dynamic 3D representation where each plant section rises in height and glows (Emerald/Amber/Rose) based on real-time compound concentration severity ($CO + H_2S + CO_2$).
- **3D Factory Texture Overlay**: Overlays live zone cards, worker PPE status, and machinery assets (`M01`–`M16`) directly onto true industrial diffuse maps.

### 2. 📊 Comprehensive Live Sensor Telemetry (Sections `Z1` – `Z20`)
Continuous, high-frequency monitoring across all 20 critical facility bays against statutory safety regulations (OISD, DGFASLI, OSHA):
- **$CO_2$ (Carbon Dioxide)**: Dynamic tracking across confined bays (`410.0 ppm` – `1250.0 ppm`).
- **$CO$ (Carbon Monoxide)**: Live drift monitoring against statutory exposure ceilings (`80 ppm`).
- **$H_2S$ (Hydrogen Sulfide)**: Ultra-sensitive toxic gas detection in slag pits and recovery bays (`0.1 ppm` – `24.5 ppm`).
- **$CH_4$ (Methane / LEL)**: Combustible gas monitoring to prevent explosive gas accumulation (`0.05%` – `1.8%`).
- **$O_2$ (Oxygen Level)**: Confined space airway monitoring (`19.2%` – `21.4%`).
- **Thermal & Line Pressure**: Real-time temperature (`°C`) and line pressure (`kPa`) instrumentation per section.

### 3. 🧠 Dual-Model AI Risk Scrubber & Investigation (`AIRiskInvestigationPage.jsx`)
- **Stage 1 — Groq Analytical Brain**: Ultra-fast, sub-second LPU inference that scrubs incoming telemetry every minute, triaging active alerts and assigning instant hazard severity scores.
- **Stage 2 — Google Gemini Report**: Deep multi-agent investigation that cross-references compound drift with active statutory permits, generating executive summaries and actionable engineering directives.

### 4. 🔮 Predictive Trajectory Tree & Lead-Time Analysis
- Evaluates multiple operational branches in real time (`Branch A: Nominal`, `Branch B: Gas Warning Drift`, `Branch C: Critical Compound Breach`).
- Calculates precise **Lead Time to Breach (`Mins to Breach`)** allowing operators to execute preventative SCADA lockouts before statutory limits are violated.

### 5. 📜 Permit Intelligence & Incident RAG (`PermitIntelligencePage.jsx` & `IncidentIntelligencePage.jsx`)
- **PTW Interlock Verification**: Cross-checks active High-Risk Permits (`PTW-8834 Hot Work`, `PTW-8840 Confined Space`) against real-time ambient gas levels.
- **Retrieval-Augmented Generation (RAG)**: Queries historical industrial accident databases and statutory standard clauses (`OISD-105 Clause 4.2.1`) to surface immediate root causes and statutory guidelines during anomalies.

### 6. 🚨 Emergency Response Orchestrator (`EmergencyResponsePage.jsx`)
- **1-Click Autonomous Evacuation**: Instantly triggers plant-wide sirens, closes hazardous gas bleeders, and cuts power to ignition sources.
- **ERT Dispatch & SLA Tracking**: Tracks Emergency Response Teams (`SCBA Gear Ready — 45s Response SLA`) with live muster station accountability.

---

## 🏗️ Technical Architecture

```
INDUSTRAIL_AI/
├── backend/                       # FastAPI & Python AI Intelligence Engine
│   ├── api/routes.py              # REST Endpoints (/api/state, /api/timeline/step)
│   ├── websocket/streamer.py      # Real-time WebSocket multiplexer (/ws/stream)
│   ├── services/runner.py         # Autonomous simulation & background orchestrator
│   ├── schemas/responses.py       # Pydantic data models & telemetry schemas
│   └── main.py                    # FastAPI application entrypoint
├── frontend/                      # Modern Vite + React 18 Glassmorphism Dashboard
│   ├── src/
│   │   ├── components/
│   │   │   ├── CommandCenter.jsx         # Main executive command center & live map preview
│   │   │   ├── LivePlantMapPage.jsx      # Interactive 2D/3D plant view & worker inspection
│   │   │   ├── Heatmap3DPage.jsx         # 3D Thermal Towers & All-Sensor Telemetry Matrix
│   │   │   ├── AIRiskInvestigationPage.jsx # Groq + Gemini Dual-Model Risk Scrubber
│   │   │   ├── PermitIntelligencePage.jsx # PTW interlock monitoring
│   │   │   ├── IncidentIntelligencePage.jsx # RAG historical case analysis
│   │   │   └── EmergencyResponsePage.jsx  # Autonomous emergency console
│   │   ├── App.jsx                       # Navigation & WebSocket state provider
│   │   └── main.jsx                      # React DOM setup
│   ├── public/                    # Static web assets
│   └── vite.config.js             # Vite build & asset serving configuration
├── simulation/                    # Autonomous Industrial Physics Engine
│   ├── agents/                    # Risk, Permit, Prediction, & Response Agents
│   ├── intelligence/              # AI Analyzer, Knowledge Graph, & Timeline Generator
│   └── industrial_facility_pixel_map.html # Interactive 2D HTML5 canvas simulation
└── src/assets/                    # True factory textures, machinery sprites, and tilesets
```

---

## 🚀 Quickstart & Installation

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** & `npm`
- *(Optional)* **Groq API Key** & **Google Gemini API Key** (for live AI scrubbing; fallback simulated intelligence is included automatically).

### 1. Clone the Repository
```bash
git clone https://github.com/Debajeet-1411/SAFENEX-Predictive-Safety-Intelligence-for-the-Modern-Industrial-World.git
cd SAFENEX-Predictive-Safety-Intelligence-for-the-Modern-Industrial-World
```

### 2. Start the Backend (FastAPI + AI Engine)
```bash
# Create a virtual environment (optional)
python -m venv myenv
# On Windows:
myenv\Scripts\activate
# On Linux/Mac:
source myenv/bin/activate

# Install dependencies
pip install fastapi uvicorn pydantic websockets pygame-ce

# Launch the backend server on http://localhost:8000
python -m backend.main
```

### 3. Start the Frontend (Vite + React Dashboard)
Open a new terminal window:
```bash
cd frontend

# Install Node dependencies
npm install

# Launch the development server directly on port 3000
npm run dev -- --port 3000 --strictPort
```

### 4. Access the Platform
Open your browser and navigate to:
👉 **`http://localhost:3000/`**

---

## 💡 How to Use the Dashboard
1. **Command Center**: View real-time shift handoff notes, global KPIs, active alert streams, and preview the 2D Digital Twin alongside the Groq + Gemini executive brief.
2. **Explore 3D Heatmap & Sensors**: Click **`3D Factory Heatmap & Sensors`** in the sidebar to inspect all 20 plant sections (`Z1`–`Z20`), tilt/rotate the 3D Thermal Towers, and view precise $CO$, $H_2S$, $CH_4$, and $O_2$ concentrations.
3. **Scrub the Timeline**: In **`AI Risk Investigation`**, use the interactive time scrubber (`+1 Min`, `+5 Min`, `Reset`) to fast-forward through the shift and observe how SAFENEX predicts compound drift lead times before breaches happen.
4. **Inspect Permits**: Check **`Permit Intelligence`** to verify whether active Hot Work (`PTW-8834`) or Confined Space (`PTW-8840`) permits are interlocked with gas threshold sensors.
5. **Trigger Emergency Console**: In an urgent simulation scenario, click **`Emergency Console`** to initiate automated damper lockouts, sounding sirens, and dispatching SCBA rescue squads.

---

## 🛡️ Statutory & Safety Standards Compliance
SAFENEX logic and predictive thresholds align with Indian and Global industrial safety mandates:
- **OISD (Oil Industry Safety Directorate)** — Standards 105, 116, & 117 (Permit-to-Work, Fire Protection, and Gas Monitoring).
- **DGFASLI** — Directorate General of Factory Advice Service and Labour Institutes safety guidelines.
- **OSHA 1910.146** — Permit-required confined spaces and atmospheric testing requirements.

---

## 👥 Contributors & Team
Developed for **Industrial AI / Worker Safety & Geospatial Analytics Intelligence**.
- **Debajeet** & Team — *Architecting Zero-Harm Industrial Operations.*

---

## 📝 License
This project is licensed under the **MIT License**. See the [LICENSE](LICENSE) file for details.
