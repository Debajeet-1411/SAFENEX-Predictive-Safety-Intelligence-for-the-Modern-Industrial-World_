import sys
import os
import asyncio
import logging

# Inject simulation folder into sys.path to resolve legacy imports
SIM_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../simulation"))
if SIM_DIR not in sys.path:
    sys.path.insert(0, SIM_DIR)

from event_bus import EventBus
from state_store import StateStore
from plant import SteelPlant
from events import EventManager
from risk_engine import RiskEngine
from simulation import SimulationController, DigitalTwinPlant
from intelligence.timeline_generator import TimelineGenerator
from intelligence.prediction_tree import PredictionTreeEngine
from intelligence.ai_analyzer import DualModelAIAnalyzer

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

SIMULATION_TICK_SECONDS = 0.5

# Initialize Singletons
event_bus = EventBus()
state_store = StateStore(event_bus)

plant = DigitalTwinPlant()
events = EventManager(event_bus=event_bus)
risk_engine = RiskEngine(plant, events, event_bus=event_bus)
sim_controller = SimulationController(risk_engine, event_bus=event_bus, headless=True)

# Initialize Intelligence Singletons
timeline_gen = TimelineGenerator()
prediction_tree = PredictionTreeEngine()
ai_analyzer = DualModelAIAnalyzer()

_is_running = False

async def run_simulation_loop():
    """Background asynchronous loop that ticks the synchronous simulation engine."""
    global _is_running
    _is_running = True
    logger.info(f"Simulation loop started with tick interval {SIMULATION_TICK_SECONDS}s.")
    
    # Run initial intelligence evaluation
    timeline_state = timeline_gen.get_state_at(timeline_gen.current_minute)
    tree_state = prediction_tree.evaluate_branches(timeline_state)
    ai_state = await ai_analyzer.analyze_and_report(timeline_state, tree_state)
    state_store.update_intelligence_snapshot(timeline_state, tree_state, ai_state)
    
    tick_count = 0
    while _is_running:
        try:
            tick_count += 1
            # Advance timeline by 0.1 minute per tick (1 hour = 600 ticks = 5 mins real time at 0.5s)
            timeline_state = timeline_gen.step(dt_minutes=0.1)
            tree_state = prediction_tree.evaluate_branches(timeline_state)
            
            # Update AI evaluation every 30 ticks (15 seconds) or at critical milestones
            if tick_count % 30 == 0:
                ai_state = await ai_analyzer.analyze_and_report(timeline_state, tree_state)
            
            state_store.update_intelligence_snapshot(timeline_state, tree_state, ai_state)
            
            # Publish timeline and AI updates to EventBus for websocket streaming
            if hasattr(event_bus, 'publish'):
                event_bus.publish("timeline_update", {"timeline_state": timeline_state, "prediction_tree": tree_state})
                if tick_count % 30 == 0:
                    event_bus.publish("ai_analysis_update", ai_state)

            # Dummy status since we are running headless without the Pygame RiskAgent loop
            dummy_status = {"is_emergency": False, "emergency_zone": None}
            
            # Tick Risk Engine (ticks sensors & permit events)
            risk_engine.tick(scenario="vizag_replay")
            
            # Tick Simulation (ticks workers & logistics)
            sim_controller.update(1.0, dummy_status)
            
        except Exception as e:
            logger.exception(f"Error during simulation tick: {e}")
            
        # Yield control back to FastAPI event loop
        await asyncio.sleep(SIMULATION_TICK_SECONDS)

def stop_simulation():
    """Gracefully flag the simulation loop to stop."""
    global _is_running
    _is_running = False
    logger.info("Simulation loop stop requested.")

